package br.com.handyplan;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import java.time.LocalDate;
import java.time.ZoneId;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Sem chave de IA, o Handy usa o agente local (regras) e continua executando os pedidos na agenda. */
@TestPropertySource(properties = "handyplan.agente.chave=")
class AgenteSemChaveTest extends TesteIntegracao {

    private org.springframework.test.web.servlet.ResultActions falar(String texto) throws Exception {
        return mvc.perform(post("/api/agente/mensagem").contentType(MediaType.APPLICATION_JSON)
                .content("{\"conteudo\":\"" + texto + "\"}"));
    }

    @Test
    void semChaveOAgenteLocalResponde() throws Exception {
        falar("Oi").andExpect(status().isOk())
                .andExpect(jsonPath("$.mensagem.conteudo").value(containsString("Handy")))
                .andExpect(jsonPath("$.agendaAlterada").value(false));
    }

    @Test
    void criaConsultaConcluiERemarcaPorComandos() throws Exception {
        LocalDate amanha = LocalDate.now(ZoneId.of("America/Sao_Paulo")).plusDays(1);

        falar("marca academia amanhã às 7h por 45 minutos").andExpect(status().isOk())
                .andExpect(jsonPath("$.agendaAlterada").value(true))
                .andExpect(jsonPath("$.mensagem.conteudo").value(containsString("Academia")));
        mvc.perform(get("/api/tarefas").param("de", amanha.toString()).param("ate", amanha.toString()))
                .andExpect(jsonPath("$[0].titulo").value("Academia"))
                .andExpect(jsonPath("$[0].duracaoMin").value(45))
                .andExpect(jsonPath("$[0].inicio").value(containsString("T07:00")));

        falar("o que eu tenho amanhã?").andExpect(jsonPath("$.mensagem.conteudo").value(containsString("Academia às 7h")));

        falar("muda a academia para amanhã às 18h30").andExpect(jsonPath("$.agendaAlterada").value(true));
        mvc.perform(get("/api/tarefas").param("de", amanha.toString()).param("ate", amanha.toString()))
                .andExpect(jsonPath("$[0].inicio").value(containsString("T18:30")));

        falar("concluí a academia").andExpect(jsonPath("$.mensagem.conteudo").value(containsString("concluída")));
        mvc.perform(get("/api/tarefas").param("de", amanha.toString()).param("ate", amanha.toString()))
                .andExpect(jsonPath("$[0].status").value("CONCLUIDA"));
    }

    @Test
    void naoEntendidoExplicaOsExemplos() throws Exception {
        falar("qual a capital da França").andExpect(jsonPath("$.mensagem.conteudo").value(containsString("por exemplo")));
    }
}
