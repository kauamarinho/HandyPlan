package br.com.handyplan;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthTest extends TesteIntegracao {

    @Autowired
    private JdbcTemplate jdbc;

    private static String emailNovo() {
        return "pessoa-" + UUID.randomUUID() + "@exemplo.com";
    }

    private MvcResult cadastrar(String email, String senha) throws Exception {
        return anonimo.perform(post("/api/auth/cadastro").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Ana\",\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}"))
                .andReturn();
    }

    @Test
    void apiExigeLogin() throws Exception {
        anonimo.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
        anonimo.perform(get("/api/tarefas/hoje")).andExpect(status().isUnauthorized());
    }

    @Test
    void frontContinuaPublico() throws Exception {
        anonimo.perform(get("/")).andExpect(status().isOk());
    }

    @Test
    void cadastroLogaESessaoDaAcessoAApi() throws Exception {
        String email = emailNovo();
        MvcResult r = cadastrar(email, "senha-forte-1");
        assertThat(r.getResponse().getStatus()).isEqualTo(201);
        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);

        anonimo.perform(get("/api/me").session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.visitante").value(false));
        assertThat(usuarios.findByEmail(email).orElseThrow().getSenhaHash()).startsWith("{bcrypt}");
    }

    @Test
    void entrarComSenhaCertaEErrada() throws Exception {
        String email = emailNovo();
        cadastrar(email, "senha-forte-1");

        anonimo.perform(post("/api/auth/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email.toUpperCase() + "\",\"senha\":\"senha-forte-1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
        anonimo.perform(post("/api/auth/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"senha\":\"errada-123\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Senha incorreta"))
                .andExpect(jsonPath("$.campos.senha").value("Senha incorreta"));
        anonimo.perform(post("/api/auth/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ninguem@exemplo.com\",\"senha\":\"qualquer-1\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Não existe conta com esse e-mail"))
                .andExpect(jsonPath("$.campos.email").value("Não existe conta com esse e-mail"));
    }

    @Test
    void emailRepetidoESenhaCurta() throws Exception {
        String email = emailNovo();
        cadastrar(email, "senha-forte-1");
        assertThat(cadastrar(email, "outra-senha-1").getResponse().getStatus()).isEqualTo(409);
        assertThat(cadastrar(emailNovo(), "curta").getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void visitanteEntraSemSenhaENaoVeTarefasDosOutros() throws Exception {
        mvc.perform(post("/api/tarefas").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"Do usuário de teste\",\"inicio\":\"2026-11-10T14:00:00-03:00\",\"duracaoMin\":30}"))
                .andExpect(status().isCreated());

        MvcResult r = anonimo.perform(post("/api/auth/visitante").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.visitante").value(true))
                .andExpect(jsonPath("$.chave").isNotEmpty())
                .andReturn();
        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);

        anonimo.perform(get("/api/tarefas").param("de", "2026-11-01").param("ate", "2026-11-30").session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void visitantesVencidosSaoApagadosAoCriarOutro() throws Exception {
        anonimo.perform(post("/api/auth/visitante").with(csrf())).andExpect(status().isOk());
        var antigo = usuarios.findAll().stream().filter(u -> u.isVisitante()).findFirst().orElseThrow();
        // criado_em não é atualizável pelo JPA: envelhece direto no banco
        jdbc.update("UPDATE usuarios SET criado_em = ?, ultimo_acesso = ? WHERE id = ?",
                OffsetDateTime.now().minusDays(40), OffsetDateTime.now().minusDays(40), antigo.getId());

        anonimo.perform(post("/api/auth/visitante").with(csrf())).andExpect(status().isOk());
        assertThat(usuarios.existsById(antigo.getId())).isFalse();
    }

    @Test
    void navegadorVoltaAoMesmoVisitanteComAChave() throws Exception {
        MvcResult r = anonimo.perform(post("/api/auth/visitante").with(csrf())).andReturn();
        String corpo = r.getResponse().getContentAsString();
        String email = com.jayway.jsonpath.JsonPath.read(corpo, "$.usuario.email");
        String chave = com.jayway.jsonpath.JsonPath.read(corpo, "$.chave");
        Integer id = com.jayway.jsonpath.JsonPath.read(corpo, "$.usuario.id");

        anonimo.perform(post("/api/auth/visitante").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"chave\":\"" + chave + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.id").value(id))
                .andExpect(jsonPath("$.chave").doesNotExist());

        // chave errada: vira um visitante novo, nunca o de outra pessoa
        anonimo.perform(post("/api/auth/visitante").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"chave\":\"errada\"}"))
                .andExpect(jsonPath("$.usuario.id").value(org.hamcrest.Matchers.not(id)));
    }

    @Test
    void criarContaComoVisitanteMantemOsDados() throws Exception {
        MvcResult r = anonimo.perform(post("/api/auth/visitante").with(csrf())).andReturn();
        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);
        Integer id = com.jayway.jsonpath.JsonPath.read(r.getResponse().getContentAsString(), "$.usuario.id");
        anonimo.perform(post("/api/tarefas").with(csrf()).session(sessao).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titulo\":\"Feita como visitante\",\"inicio\":\"2026-11-10T14:00:00-03:00\",\"duracaoMin\":30}"))
                .andExpect(status().isCreated());

        String email = emailNovo();
        MvcResult c = anonimo.perform(post("/api/auth/cadastro").with(csrf()).session(sessao).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Bia\",\"email\":\"" + email + "\",\"senha\":\"senha-forte-1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.visitante").value(false))
                .andReturn();
        MockHttpSession nova = (MockHttpSession) c.getRequest().getSession(false);
        anonimo.perform(get("/api/tarefas").param("de", "2026-11-01").param("ate", "2026-11-30").session(nova))
                .andExpect(jsonPath("$[0].titulo").value("Feita como visitante"));
    }

    @Test
    void semTokenCsrfOPostEhRecusado() throws Exception {
        anonimo.perform(post("/api/auth/visitante")).andExpect(status().isForbidden());
    }

    @Test
    void sairEncerraASessao() throws Exception {
        MvcResult r = anonimo.perform(post("/api/auth/visitante").with(csrf())).andReturn();
        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);
        anonimo.perform(post("/api/auth/sair").with(csrf()).session(sessao)).andExpect(status().isNoContent());
        anonimo.perform(get("/api/me").session(sessao)).andExpect(status().isUnauthorized());
    }

    @Test
    void loginLembradoSobreviveASessaoPerdida() throws Exception {
        String email = emailNovo();
        MvcResult r = cadastrar(email, "senha-forte-1");
        jakarta.servlet.http.Cookie lembrado = r.getResponse().getCookie("remember-me");
        assertThat(lembrado).isNotNull();
        assertThat(lembrado.isHttpOnly()).isTrue();

        // Sem a sessão (servidor reiniciou), só o cookie já refaz o login
        anonimo.perform(get("/api/me").cookie(lembrado))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
        anonimo.perform(get("/api/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void visitanteNaoGeraCookieDeLoginLembrado() throws Exception {
        MvcResult r = anonimo.perform(post("/api/auth/visitante").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk()).andReturn();
        assertThat(r.getResponse().getCookie("remember-me")).isNull();
    }
}
