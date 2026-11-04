package br.com.handyplan;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TarefaControllerTest extends TesteIntegracao {

    private static final ZoneId SP = ZoneId.of("America/Sao_Paulo");

    private static String tarefaJson(String titulo, String inicio, String recorrencia, Long origem, Long destino) {
        return "{\"titulo\":\"" + titulo + "\",\"inicio\":\"" + inicio + "\",\"duracaoMin\":60"
                + (recorrencia != null ? ",\"recorrencia\":\"" + recorrencia + "\"" : "")
                + (origem != null ? ",\"localOrigemId\":" + origem : "")
                + (destino != null ? ",\"localDestinoId\":" + destino : "")
                + (origem != null ? ",\"modoTransporte\":\"CARRO\"" : "") + "}";
    }

    private int criar(String token, String corpo) throws Exception {
        String resp = mvc.perform(post("/api/tarefas").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(resp, "$.id");
    }

    private int criarLocal(String token, String apelido) throws Exception {
        String resp = mvc.perform(post("/api/locais").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apelido\":\"" + apelido + "\",\"endereco\":\"Rua A, 1\",\"latitude\":-23.55,\"longitude\":-46.63}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(resp, "$.id");
    }

    @Test
    void criaTarefaComValoresPadrao() throws Exception {
        String token = novoUsuarioToken();
        mvc.perform(post("/api/tarefas").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(tarefaJson("Dentista", "2026-11-10T14:00:00-03:00", null, null, null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.titulo").value("Dentista"))
                .andExpect(jsonPath("$.folgaMin").value(10))
                .andExpect(jsonPath("$.status").value("PENDENTE"))
                .andExpect(jsonPath("$.recorrencia").doesNotExist());
    }

    @Test
    void validaCamposDaTarefa() throws Exception {
        String token = novoUsuarioToken();
        mvc.perform(post("/api/tarefas").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"\",\"duracaoMin\":0,\"recorrencia\":\"XYZ\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Dados inválidos"))
                .andExpect(jsonPath("$.campos.titulo").exists())
                .andExpect(jsonPath("$.campos.inicio").exists())
                .andExpect(jsonPath("$.campos.duracaoMin").exists())
                .andExpect(jsonPath("$.campos.recorrencia").exists());
    }

    @Test
    void listaPorIntervaloExpandindoRecorrencia() throws Exception {
        String token = novoUsuarioToken();
        // 02/11/2026 é segunda-feira
        criar(token, tarefaJson("Academia", "2026-11-02T07:00:00-03:00", "SEG,QUA", null, null));
        criar(token, tarefaJson("Reunião", "2026-11-04T15:00:00-03:00", null, null, null));
        criar(token, tarefaJson("Fora do intervalo", "2026-12-20T15:00:00-03:00", null, null, null));

        // semana 02..08/11: Academia seg e qua + Reunião qua
        mvc.perform(get("/api/tarefas").param("de", "2026-11-02").param("ate", "2026-11-08")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].titulo").value("Academia"))
                .andExpect(jsonPath("$[1].titulo").value("Academia"))
                .andExpect(jsonPath("$[2].titulo").value("Reunião"));

        // semana anterior ao início da recorrência: nada
        mvc.perform(get("/api/tarefas").param("de", "2026-10-26").param("ate", "2026-11-01")
                        .header("Authorization", bearer(token)))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void intervaloInvalidoDevolve400() throws Exception {
        String token = novoUsuarioToken();
        mvc.perform(get("/api/tarefas").param("de", "2026-11-08").param("ate", "2026-11-02")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        mvc.perform(get("/api/tarefas").param("de", "ontem").param("ate", "2026-11-02")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/tarefas").header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void hojeDevolveSoTarefasDeHojeOrdenadas() throws Exception {
        String token = novoUsuarioToken();
        LocalDate hoje = LocalDate.now(SP);
        OffsetDateTime tarde = hoje.atTime(15, 0).atZone(SP).toOffsetDateTime();
        OffsetDateTime manha = hoje.atTime(9, 0).atZone(SP).toOffsetDateTime();
        OffsetDateTime amanha = hoje.plusDays(1).atTime(9, 0).atZone(SP).toOffsetDateTime();
        criar(token, tarefaJson("Tarde", tarde.toString(), null, null, null));
        criar(token, tarefaJson("Manhã", manha.toString(), null, null, null));
        criar(token, tarefaJson("Amanhã", amanha.toString(), null, null, null));

        mvc.perform(get("/api/tarefas/hoje").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].titulo").value("Manhã"))
                .andExpect(jsonPath("$[1].titulo").value("Tarde"));
    }

    @Test
    void atualizaAlteraStatusEExclui() throws Exception {
        String token = novoUsuarioToken();
        int id = criar(token, tarefaJson("Original", "2026-11-10T14:00:00-03:00", null, null, null));

        mvc.perform(put("/api/tarefas/" + id).header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(tarefaJson("Alterada", "2026-11-11T10:00:00-03:00", "TER", null, null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Alterada"))
                .andExpect(jsonPath("$.recorrencia").value("TER"));

        mvc.perform(patch("/api/tarefas/" + id + "/status").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONCLUIDA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDA"));

        mvc.perform(patch("/api/tarefas/" + id + "/status").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INVALIDO\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(delete("/api/tarefas/" + id).header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/tarefas/" + id).header("Authorization", bearer(token)))
                .andExpect(status().isNotFound());
    }

    @Test
    void usuarioNaoEnxergaNemAlteraTarefasDeOutro() throws Exception {
        String tokenA = novoUsuarioToken();
        String tokenB = novoUsuarioToken();
        int idA = criar(tokenA, tarefaJson("Da Ana", "2026-11-10T14:00:00-03:00", null, null, null));

        // B não vê a tarefa de A na listagem
        mvc.perform(get("/api/tarefas").param("de", "2026-11-10").param("ate", "2026-11-10")
                        .header("Authorization", bearer(tokenB)))
                .andExpect(jsonPath("$", hasSize(0)));
        // e A vê
        mvc.perform(get("/api/tarefas").param("de", "2026-11-10").param("ate", "2026-11-10")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(jsonPath("$", hasSize(1)));

        // B não consegue editar, mudar status nem excluir
        mvc.perform(put("/api/tarefas/" + idA).header("Authorization", bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(tarefaJson("Invasão", "2026-11-10T14:00:00-03:00", null, null, null)))
                .andExpect(status().isNotFound());
        mvc.perform(patch("/api/tarefas/" + idA + "/status").header("Authorization", bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CANCELADA\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/tarefas/" + idA).header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        // a tarefa de A segue intacta
        mvc.perform(get("/api/tarefas").param("de", "2026-11-10").param("ate", "2026-11-10")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(jsonPath("$[0].titulo").value("Da Ana"))
                .andExpect(jsonPath("$[0].status").value("PENDENTE"));
    }

    @Test
    void naoPermiteUsarLocalDeOutroUsuario() throws Exception {
        String tokenA = novoUsuarioToken();
        String tokenB = novoUsuarioToken();
        int localA = criarLocal(tokenA, "Casa da Ana");

        mvc.perform(post("/api/tarefas").header("Authorization", bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(tarefaJson("Truque", "2026-11-10T14:00:00-03:00", null, (long) localA, null)))
                .andExpect(status().isNotFound());

        // B também não mexe nos locais de A
        mvc.perform(delete("/api/locais/" + localA).header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/locais").header("Authorization", bearer(tokenB)))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void tarefaComLocaisEExclusaoDoLocalMantemATarefa() throws Exception {
        String token = novoUsuarioToken();
        int casa = criarLocal(token, "Casa");
        int trabalho = criarLocal(token, "Trabalho");
        int id = criar(token, tarefaJson("Ir ao trabalho", "2026-11-10T08:00:00-03:00", null, (long) casa, (long) trabalho));

        mvc.perform(get("/api/tarefas").param("de", "2026-11-10").param("ate", "2026-11-10")
                        .header("Authorization", bearer(token)))
                .andExpect(jsonPath("$[0].localOrigem.apelido").value("Casa"))
                .andExpect(jsonPath("$[0].localDestino.apelido").value("Trabalho"))
                .andExpect(jsonPath("$[0].modoTransporte").value("CARRO"));

        mvc.perform(delete("/api/locais/" + casa).header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/tarefas").param("de", "2026-11-10").param("ate", "2026-11-10")
                        .header("Authorization", bearer(token)))
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].localOrigem").doesNotExist());
    }

    @Test
    void endpointsFuturosRespondem501() throws Exception {
        String token = novoUsuarioToken();
        mvc.perform(get("/api/tarefas/1/trajeto").header("Authorization", bearer(token)))
                .andExpect(status().isNotImplemented())
                .andExpect(jsonPath("$.status").value(501));
    }
}
