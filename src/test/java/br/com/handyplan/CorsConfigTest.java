package br.com.handyplan;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CORS_ORIGENS com espaços após a vírgula e itens vazios. */
@TestPropertySource(properties = "handyplan.cors.origens=http://a.com, http://b.com ,, ")
class CorsConfigTest extends TesteIntegracao {

    private void preflight(String origem, String metodo, String cabecalhos) throws Exception {
        mvc.perform(options("/api/tarefas")
                        .header("Origin", origem)
                        .header("Access-Control-Request-Method", metodo)
                        .header("Access-Control-Request-Headers", cabecalhos))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", origem));
    }

    @Test
    void liberaCadaOrigemMesmoComEspacosNaConfiguracao() throws Exception {
        preflight("http://a.com", "GET", "Content-Type");
        preflight("http://b.com", "PATCH", "Content-Type");
    }

    @Test
    void naoLiberaOrigemNaoListada() throws Exception {
        mvc.perform(options("/api/tarefas")
                        .header("Origin", "http://c.com")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    @Test
    void naoLiberaCabecalhoForaDaLista() throws Exception {
        mvc.perform(options("/api/tarefas")
                        .header("Origin", "http://a.com")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "X-Qualquer"))
                .andExpect(status().isForbidden());
    }
}
