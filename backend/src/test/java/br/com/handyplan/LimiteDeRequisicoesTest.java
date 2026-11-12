package br.com.handyplan;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "handyplan.limites.ativo=true")
class LimiteDeRequisicoesTest extends TesteIntegracao {

    @Test
    void loginBloqueiaDepoisDeVinteTentativas() throws Exception {
        for (int i = 0; i < 20; i++) {
            entrar().andExpect(status().isUnauthorized());
        }
        entrar().andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.status").value(429));
    }

    private org.springframework.test.web.servlet.ResultActions entrar() throws Exception {
        return anonimo.perform(post("/api/auth/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"ninguem@exemplo.com\",\"senha\":\"errada-123\"}"));
    }
}
