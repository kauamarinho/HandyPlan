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

    private int criar(String corpo) throws Exception {
        String resp = mvc.perform(post("/api/tarefas")
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(resp, "$.id");
    }

    private int criarLocal(String apelido) throws Exception {
        String resp = mvc.perform(post("/api/locais")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apelido\":\"" + apelido + "\",\"endereco\":\"Rua A, 1\",\"latitude\":-23.55,\"longitude\":-46.63}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(resp, "$.id");
    }

    @Test
    void criaTarefaComValoresPadrao() throws Exception {
        mvc.perform(post("/api/tarefas")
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
        mvc.perform(post("/api/tarefas")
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
        // 02/11/2026 é segunda-feira
        criar(tarefaJson("Academia", "2026-11-02T07:00:00-03:00", "SEG,QUA", null, null));
        criar(tarefaJson("Reunião", "2026-11-04T15:00:00-03:00", null, null, null));
        criar(tarefaJson("Fora do intervalo", "2026-12-20T15:00:00-03:00", null, null, null));

        // semana 02..08/11: Academia seg e qua + Reunião qua
        mvc.perform(get("/api/tarefas").param("de", "2026-11-02").param("ate", "2026-11-08"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].titulo").value("Academia"))
                .andExpect(jsonPath("$[1].titulo").value("Academia"))
                .andExpect(jsonPath("$[2].titulo").value("Reunião"));

        // semana anterior ao início da recorrência: nada
        mvc.perform(get("/api/tarefas").param("de", "2026-10-26").param("ate", "2026-11-01"))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void intervaloInvalidoDevolve400() throws Exception {
        mvc.perform(get("/api/tarefas").param("de", "2026-11-08").param("ate", "2026-11-02"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        mvc.perform(get("/api/tarefas").param("de", "ontem").param("ate", "2026-11-02"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/tarefas"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void hojeDevolveSoTarefasDeHojeOrdenadas() throws Exception {
        LocalDate hoje = LocalDate.now(SP);
        OffsetDateTime tarde = hoje.atTime(15, 0).atZone(SP).toOffsetDateTime();
        OffsetDateTime manha = hoje.atTime(9, 0).atZone(SP).toOffsetDateTime();
        OffsetDateTime amanha = hoje.plusDays(1).atTime(9, 0).atZone(SP).toOffsetDateTime();
        criar(tarefaJson("Tarde", tarde.toString(), null, null, null));
        criar(tarefaJson("Manhã", manha.toString(), null, null, null));
        criar(tarefaJson("Amanhã", amanha.toString(), null, null, null));

        mvc.perform(get("/api/tarefas/hoje"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].titulo").value("Manhã"))
                .andExpect(jsonPath("$[1].titulo").value("Tarde"));
    }

    @Test
    void atualizaAlteraStatusEExclui() throws Exception {
        int id = criar(tarefaJson("Original", "2026-11-10T14:00:00-03:00", null, null, null));

        mvc.perform(put("/api/tarefas/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(tarefaJson("Alterada", "2026-11-11T10:00:00-03:00", "TER", null, null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Alterada"))
                .andExpect(jsonPath("$.recorrencia").value("TER"));

        mvc.perform(patch("/api/tarefas/" + id + "/status")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONCLUIDA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDA"));

        mvc.perform(patch("/api/tarefas/" + id + "/status")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INVALIDO\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(delete("/api/tarefas/" + id)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/tarefas/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void tarefaComLocaisEExclusaoDoLocalMantemATarefa() throws Exception {
        int casa = criarLocal("Casa");
        int trabalho = criarLocal("Trabalho");
        int id = criar(tarefaJson("Ir ao trabalho", "2026-11-10T08:00:00-03:00", null, (long) casa, (long) trabalho));

        mvc.perform(get("/api/tarefas").param("de", "2026-11-10").param("ate", "2026-11-10"))
                .andExpect(jsonPath("$[0].localOrigem.apelido").value("Casa"))
                .andExpect(jsonPath("$[0].localDestino.apelido").value("Trabalho"))
                .andExpect(jsonPath("$[0].modoTransporte").value("CARRO"));

        mvc.perform(delete("/api/locais/" + casa)).andExpect(status().isNoContent());

        mvc.perform(get("/api/tarefas").param("de", "2026-11-10").param("ate", "2026-11-10"))
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].localOrigem").doesNotExist());
    }

    @Test
    void localInexistenteDevolve404() throws Exception {
        mvc.perform(post("/api/tarefas").contentType(MediaType.APPLICATION_JSON)
                        .content(tarefaJson("X", "2026-11-10T14:00:00-03:00", null, 999999L, null)))
                .andExpect(status().isNotFound());
    }

    @Test
    void meDevolveOUsuarioLogado() throws Exception {
        mvc.perform(get("/api/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL_TESTE))
                .andExpect(jsonPath("$.fusoHorario").value("America/Sao_Paulo"));
    }

    @Test
    void endpointsFuturosRespondem501() throws Exception {
        mvc.perform(get("/api/tarefas/1/trajeto"))
                .andExpect(status().isNotImplemented())
                .andExpect(jsonPath("$.status").value(501));
    }
}
