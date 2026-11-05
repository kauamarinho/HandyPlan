package br.com.handyplan;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.repository.LocalRepository;
import br.com.handyplan.repository.TarefaRepository;
import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/**
 * Base dos testes: sobe a aplicação com H2 e limpa tarefas e locais antes de cada teste.
 * {@link #mvc} já faz cada requisição logado como o usuário de teste e com token CSRF;
 * {@link #anonimo} passa pela segurança sem login.
 */
@SpringBootTest
@ActiveProfiles("test")
public abstract class TesteIntegracao {

    protected static final String EMAIL_TESTE = "teste@handyplan.local";

    @Autowired
    private WebApplicationContext contexto;
    @Autowired
    private TarefaRepository tarefas;
    @Autowired
    private LocalRepository locais;
    @Autowired
    protected UsuarioRepository usuarios;

    protected MockMvc mvc;
    protected MockMvc anonimo;
    protected Usuario usuarioTeste;

    @BeforeEach
    void prepararBase() {
        tarefas.deleteAll();
        locais.deleteAll();
        usuarioTeste = usuarios.findByEmail(EMAIL_TESTE).orElseGet(() -> {
            Usuario u = new Usuario();
            u.setNome("Teste");
            u.setEmail(EMAIL_TESTE);
            return usuarios.saveAndFlush(u);
        });
        mvc = MockMvcBuilders.webAppContextSetup(contexto)
                .apply(springSecurity())
                .defaultRequest(get("/").with(user(AuthService.principal(usuarioTeste))).with(csrf()))
                .build();
        anonimo = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
    }
}
