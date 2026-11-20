package br.com.handyplan;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "handyplan.limites.ativo=true")
class LimiteDeRequisicoesTest extends TesteIntegracao {

    @Test
    void entrarNaoTemLimiteDeTentativas() throws Exception {
        for (int i = 0; i < 25; i++) {
            entrar("ninguem" + i + "@exemplo.com").andExpect(status().isUnauthorized());
        }
    }

    @Test
    void cadastroBloqueiaDepoisDeVinteTentativas() throws Exception {
        for (int i = 0; i < 20; i++) {
            cadastrar().andExpect(status().isBadRequest());
        }
        cadastrar().andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.status").value(429));
    }

    @Test
    void gravacoesEmDadosBloqueiamDepoisDe120PorMinuto() throws Exception {
        for (int i = 0; i < 120; i++) {
            mvc.perform(put("/api/dados/handyplan-limite").contentType(MediaType.APPLICATION_JSON).content("{\"valor\":\"v\"}"))
                    .andExpect(status().isNoContent());
        }
        mvc.perform(put("/api/dados/handyplan-limite").contentType(MediaType.APPLICATION_JSON).content("{\"valor\":\"v\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
        mvc.perform(delete("/api/dados/handyplan-limite"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void leiturasDeDadosBloqueiamDepoisDe30PorMinuto() throws Exception {
        for (int i = 0; i < 30; i++) {
            mvc.perform(get("/api/dados")).andExpect(status().isOk());
        }
        mvc.perform(get("/api/dados"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    private org.springframework.test.web.servlet.ResultActions cadastrar() throws Exception {
        return anonimo.perform(post("/api/auth/cadastro").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nome\":\"Ana\",\"email\":\"ana@exemplo.com\",\"senha\":\"curta\"}"));
    }

    private org.springframework.test.web.servlet.ResultActions entrar(String email) throws Exception {
        return anonimo.perform(post("/api/auth/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"senha\":\"errada-123\"}"));
    }
}
