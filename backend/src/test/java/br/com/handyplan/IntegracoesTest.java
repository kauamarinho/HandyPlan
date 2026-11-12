package br.com.handyplan;

import br.com.handyplan.domain.Integracao;
import br.com.handyplan.domain.TipoIntegracao;
import br.com.handyplan.repository.IntegracaoRepository;
import br.com.handyplan.repository.TarefaRepository;
import br.com.handyplan.service.integracoes.ConversaTelegram;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class IntegracoesTest extends TesteIntegracao {

    @Autowired
    private IntegracaoRepository integracoes;
    @Autowired
    private TarefaRepository tarefas;
    @Autowired
    private ConversaTelegram conversa;

    @BeforeEach
    void limpar() {
        integracoes.deleteAll();
    }

    @Test
    void semCredenciaisNoServidorCadaPluginDizOQueFalta() throws Exception {
        mvc.perform(get("/api/integracoes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                // Ordem fixa: google, telegram, email
                .andExpect(jsonPath("$[1].tipo").value("telegram"))
                .andExpect(jsonPath("$[1].disponivel").value(false))
                .andExpect(jsonPath("$[1].falta").value(containsString("TELEGRAM_BOT_TOKEN")))
                .andExpect(jsonPath("$[0].falta").value(containsString("GOOGLE_CLIENT_ID")));
        mvc.perform(post("/api/integracoes/telegram/vinculo")).andExpect(status().isServiceUnavailable());
    }

    @Test
    void ativaOEmailComDestinoEValidaOEndereco() throws Exception {
        mvc.perform(put("/api/integracoes/email").contentType(MediaType.APPLICATION_JSON).content("{\"ativo\":true,\"destino\":\"Ana@Exemplo.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(true))
                .andExpect(jsonPath("$.conectado").value(true))
                .andExpect(jsonPath("$.destino").value("ana@exemplo.com"));
        mvc.perform(put("/api/integracoes/email").contentType(MediaType.APPLICATION_JSON).content("{\"ativo\":true,\"destino\":\"nao-e-email\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/integracoes/fax").contentType(MediaType.APPLICATION_JSON).content("{\"ativo\":true}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void naoTestaPluginSemConexao() throws Exception {
        mvc.perform(post("/api/integracoes/telegram/teste")).andExpect(status().isBadRequest());
    }

    @Test
    void telegramVinculaPeloCodigoEAnotaATarefaMandadaPorMensagem() {
        Integracao i = new Integracao();
        i.setUsuario(usuarioTeste);
        i.setTipo(TipoIntegracao.TELEGRAM);
        i.setCodigoVinculo("codigo-de-teste");
        integracoes.save(i);

        // Conversa desconhecida: só explica como conectar
        assertThat(conversa.responder(555L, "oi")).get().asString().contains("Conectar no Telegram");

        assertThat(conversa.responder(555L, "/start codigo-de-teste")).get().asString().contains("conectado");
        Integracao vinculada = integracoes.findByTipoAndChatId(TipoIntegracao.TELEGRAM, 555L).orElseThrow();
        assertThat(vinculada.isAtivo()).isTrue();
        assertThat(vinculada.getCodigoVinculo()).isNull();
        // O código é de uso único
        assertThat(conversa.responder(777L, "/start codigo-de-teste")).get().asString().contains("link expirado");

        long antes = tarefas.count();
        assertThat(conversa.responder(555L, "marca dentista amanhã às 15h")).get().asString().contains("anotado").contains("Dentista");
        assertThat(tarefas.count()).isEqualTo(antes + 1);

        assertThat(conversa.responder(555L, "/hoje")).get().asString().contains("resumo do dia");
        assertThat(conversa.responder(555L, "/sair")).get().asString().contains("Desconectei");
        assertThat(integracoes.findByTipoAndChatId(TipoIntegracao.TELEGRAM, 555L)).isEmpty();
    }
}
