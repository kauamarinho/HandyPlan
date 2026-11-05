package br.com.handyplan;

import br.com.handyplan.repository.MensagemAgenteRepository;
import br.com.handyplan.repository.TarefaRepository;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Exercita o laço de ferramentas pelo SDK real contra um servidor local que imita a Messages API. */
class AgenteTest extends TesteIntegracao {

    private static final List<String> PEDIDOS = new CopyOnWriteArrayList<>();
    private static final List<String> RESPOSTAS = new CopyOnWriteArrayList<>();
    private static final HttpServer SERVIDOR = iniciar();

    private static HttpServer iniciar() {
        try {
            HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            s.createContext("/v1/messages", troca -> {
                PEDIDOS.add(new String(troca.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                byte[] corpo = RESPOSTAS.remove(0).getBytes(StandardCharsets.UTF_8);
                troca.getResponseHeaders().add("Content-Type", "application/json");
                troca.sendResponseHeaders(200, corpo.length);
                troca.getResponseBody().write(corpo);
                troca.close();
            });
            s.start();
            return s;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void propriedades(DynamicPropertyRegistry r) {
        r.add("handyplan.agente.chave", () -> "chave-de-teste");
        r.add("handyplan.agente.url-base", () -> "http://127.0.0.1:" + SERVIDOR.getAddress().getPort());
    }

    @AfterAll
    static void parar() {
        SERVIDOR.stop(0);
    }

    @Autowired
    private TarefaRepository tarefas;
    @Autowired
    private MensagemAgenteRepository mensagens;

    @BeforeEach
    void limpar() {
        PEDIDOS.clear();
        RESPOSTAS.clear();
        mensagens.deleteAll();
    }

    private static String mensagem(String stopReason, String conteudo) {
        return """
                {"id":"msg_1","type":"message","role":"assistant","model":"claude-opus-5-5","stop_reason":"%s",
                 "stop_sequence":null,"usage":{"input_tokens":1,"output_tokens":1},"content":[%s]}"""
                .formatted(stopReason, conteudo);
    }

    private static String enviar(String conteudo) {
        return "{\"conteudo\":\"" + conteudo + "\"}";
    }

    @Test
    void executaFerramentaGravaConversaEAvisaQueAAgendaMudou() throws Exception {
        RESPOSTAS.add(mensagem("tool_use", """
                {"type":"tool_use","id":"toolu_1","name":"criar_tarefa","input":{"titulo":"Academia","descricao":null,
                 "inicio":"2030-01-07T18:00","duracao_min":60,"recorrencia":"SEG,QUA"}}"""));
        RESPOSTAS.add(mensagem("end_turn", "{\"type\":\"text\",\"text\":\"Academia criada!\"}"));

        mvc.perform(post("/api/agente/mensagem").contentType(MediaType.APPLICATION_JSON).content(enviar("Crie academia")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensagem.conteudo").value("Academia criada!"))
                .andExpect(jsonPath("$.mensagem.papel").value("AGENTE"))
                .andExpect(jsonPath("$.agendaAlterada").value(true));

        assertThat(tarefas.findAll()).singleElement().satisfies(t -> {
            assertThat(t.getTitulo()).isEqualTo("Academia");
            assertThat(t.getRecorrencia()).isEqualTo("SEG,QUA");
        });
        assertThat(PEDIDOS).hasSize(2);
        assertThat(PEDIDOS.get(0)).contains("claude-opus-5-5").contains("\"strict\":true").contains("[Agora: ");
        assertThat(PEDIDOS.get(1)).contains("\"tool_use_id\":\"toolu_1\"").contains("Criada: id=");

        mvc.perform(get("/api/agente/mensagens"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].conteudo").value("Crie academia"))
                .andExpect(jsonPath("$[1].papel").value("AGENTE"));
    }

    @Test
    void erroDeEntradaDaFerramentaVoltaAoModeloSemCriarTarefa() throws Exception {
        RESPOSTAS.add(mensagem("tool_use", """
                {"type":"tool_use","id":"toolu_2","name":"criar_tarefa","input":{"titulo":"X","descricao":null,
                 "inicio":"amanhã","duracao_min":60,"recorrencia":null}}"""));
        RESPOSTAS.add(mensagem("end_turn", "{\"type\":\"text\",\"text\":\"Não entendi o horário.\"}"));

        mvc.perform(post("/api/agente/mensagem").contentType(MediaType.APPLICATION_JSON).content(enviar("Crie X")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.agendaAlterada").value(false));

        assertThat(tarefas.findAll()).isEmpty();
        assertThat(PEDIDOS.get(1)).contains("\"is_error\":true").contains("Horário inválido");
    }

    @Test
    void recusaDoModeloViraRespostaAmigavel() throws Exception {
        RESPOSTAS.add(mensagem("refusal", ""));

        mvc.perform(post("/api/agente/mensagem").contentType(MediaType.APPLICATION_JSON).content(enviar("Oi")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensagem.conteudo").value(org.hamcrest.Matchers.containsString("Desculpe")));
    }

    @Test
    void mensagemVaziaEhRejeitada() throws Exception {
        mvc.perform(post("/api/agente/mensagem").contentType(MediaType.APPLICATION_JSON).content(enviar("  ")))
                .andExpect(status().isBadRequest());
        assertThat(PEDIDOS).isEmpty();
    }
}
