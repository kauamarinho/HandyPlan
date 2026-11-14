package br.com.handyplan;

import br.com.handyplan.repository.TokenAcessoRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TokenAcessoTest extends TesteIntegracao {

    private static final String TAREFA = "{\"titulo\":\"Pelo Obsidian\",\"inicio\":\"2030-01-02T10:00:00-03:00\",\"duracaoMin\":30}";

    @Autowired
    private TokenAcessoRepository tokens;
    @BeforeEach
    void limpar() {
        tokens.deleteAll();
    }

    private String criarToken(String nome) throws Exception {
        String corpo = mvc.perform(post("/api/tokens").contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"" + nome + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(corpo, "$.token");
    }

    @Test
    void criaTokenQueApareceUmaVezEFicaGuardadoSoComoHash() throws Exception {
        String token = criarToken("Obsidian");
        assertThat(token).startsWith("hp_").hasSizeGreaterThan(40);

        // A lista mostra nome e começo do token, nunca o token inteiro nem o hash
        String lista = mvc.perform(get("/api/tokens"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nome").value("Obsidian"))
                .andExpect(jsonPath("$[0].token").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        assertThat(lista).doesNotContain(token).doesNotContain("hash");
        assertThat(tokens.findAll().get(0).getHash()).isNotEqualTo(token).hasSize(64);
    }

    @Test
    void tokenLeECriaTarefasSemSessaoENemCsrf() throws Exception {
        String token = criarToken("Obsidian");

        anonimo.perform(post("/api/tarefas").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(TAREFA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.titulo").value("Pelo Obsidian"));
        anonimo.perform(get("/api/tarefas/hoje").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        anonimo.perform(get("/api/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL_TESTE));
    }

    @Test
    void tokenMarcaTarefaComoConcluida() throws Exception {
        String token = criarToken("Obsidian");
        String criada = anonimo.perform(post("/api/tarefas").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(TAREFA))
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(criada, "$.id")).longValue();

        anonimo.perform(patch("/api/tarefas/" + id + "/status").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONCLUIDA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDA"));
    }

    @Test
    void tokenSoAcessaTarefas() throws Exception {
        String token = criarToken("Obsidian");
        for (String caminho : new String[]{"/api/tokens", "/api/integracoes", "/api/agente/mensagens", "/api/locais"}) {
            anonimo.perform(get(caminho).header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
        }
        // Um token não cria outro token
        anonimo.perform(post("/api/tokens").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void tokenInvalidoOuRevogadoEhRecusado() throws Exception {
        anonimo.perform(get("/api/tarefas/hoje").header("Authorization", "Bearer hp_inventado"))
                .andExpect(status().isUnauthorized());

        String token = criarToken("Obsidian");
        long id = tokens.findAll().get(0).getId();
        mvc.perform(delete("/api/tokens/" + id)).andExpect(status().isNoContent());
        anonimo.perform(get("/api/tarefas/hoje").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void semTokenNemSessaoContinuaSendo401() throws Exception {
        anonimo.perform(get("/api/tarefas/hoje")).andExpect(status().isUnauthorized());
    }

    @Test
    void visitanteNaoCriaToken() throws Exception {
        usuarioTeste.setVisitante(true);
        usuarios.saveAndFlush(usuarioTeste);
        try {
            mvc.perform(post("/api/tokens").contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"x\"}"))
                    .andExpect(status().isBadRequest());
        } finally {
            usuarioTeste.setVisitante(false);
            usuarios.saveAndFlush(usuarioTeste);
        }
    }

    @Test
    void temLimiteDeTokensPorUsuario() throws Exception {
        for (int i = 0; i < 10; i++) criarToken("t" + i);
        mvc.perform(post("/api/tokens").contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"demais\"}"))
                .andExpect(status().isBadRequest());
    }
}
