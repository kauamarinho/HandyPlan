package br.com.handyplan;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "handyplan.agente.chave=")
class AgenteSemChaveTest extends TesteIntegracao {

    @Test
    void semChaveRespondeInstrucaoEm503() throws Exception {
        mvc.perform(post("/api/agente/mensagem").contentType(MediaType.APPLICATION_JSON).content("{\"conteudo\":\"Oi\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("ANTHROPIC_API_KEY")));
    }
}
