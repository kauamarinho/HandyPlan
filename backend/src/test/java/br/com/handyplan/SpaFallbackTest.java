package br.com.handyplan;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Front embutido: rotas do React Router devolvem index.html; /api/** segue sendo JSON. */
class SpaFallbackTest extends TesteIntegracao {

    private static final String MARCA = "front-de-teste";

    @Test
    void rotasDoFrontDevolvemIndexHtml() throws Exception {
        for (String rota : new String[]{"/inicio", "/planejamento", "/locais", "/agente", "/locais/12/editar"}) {
            mvc.perform(get(rota))
                    .andExpect(status().isOk())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML))
                    .andExpect(content().string(containsString(MARCA)));
        }
    }

    @Test
    void rotaComPontoNoUltimoSegmentoAindaEhRotaDoFront() throws Exception {
        for (String rota : new String[]{"/locais/1.5", "/agente/foo.bar"}) {
            mvc.perform(get(rota))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString(MARCA)));
        }
    }

    @Test
    void indexRevalidaEAssetsTemCacheLongo() throws Exception {
        mvc.perform(get("/inicio"))
                .andExpect(header().string("Cache-Control", containsString("no-cache")))
                // sem Last-Modified: a data fixa do JAR fazia o navegador receber 304 com um index.html antigo
                .andExpect(header().doesNotExist("Last-Modified"));
        mvc.perform(get("/"))
                .andExpect(header().doesNotExist("Last-Modified"));
        mvc.perform(get("/assets/app.js"))
                .andExpect(header().string("Cache-Control", containsString("immutable")));
    }

    @Test
    void raizEncaminhaParaIndexHtml() throws Exception {
        // o MockMvc não executa o forward; em servidor real o index.html é servido (conferido no teste manual)
        mvc.perform(get("/")).andExpect(forwardedUrl("index.html"));
    }

    @Test
    void arquivoEstaticoExistenteEhServidoTalQual() throws Exception {
        mvc.perform(get("/assets/app.js"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("asset-de-teste")))
                .andExpect(content().string(not(containsString(MARCA))));
    }

    @Test
    void arquivoEstaticoInexistenteDevolve404EmVezDeHtml() throws Exception {
        mvc.perform(get("/assets/nao-existe.js"))
                .andExpect(status().isNotFound())
                .andExpect(content().string(not(containsString(MARCA))));
        mvc.perform(get("/favicon-que-nao-existe.svg")).andExpect(status().isNotFound());
    }

    @Test
    void apiContinuaDevolvendoJson() throws Exception {
        mvc.perform(get("/api/locais"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));
        mvc.perform(get("/api/me"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));
    }

    @Test
    void errosDaApiSaoJsonMesmoParaNavegador() throws Exception {
        mvc.perform(get("/api/nao-existe").accept(MediaType.TEXT_HTML))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void errosDaApiNaoCaemNoFallback() throws Exception {
        // 404: rota inexistente sob /api
        mvc.perform(get("/api/nao-existe"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(content().string(not(containsString(MARCA))));
        mvc.perform(get("/api/tarefas/999999/qualquer"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
        // 404 de negócio: a tarefa não existe
        mvc.perform(get("/api/tarefas/999999")).andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));
        // 400: parâmetros ausentes e corpo inválido
        mvc.perform(get("/api/tarefas"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400));
        mvc.perform(post("/api/tarefas").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Dados inválidos"))
                .andExpect(jsonPath("$.campos.titulo").exists());
    }
}
