package br.com.handyplan;

import br.com.handyplan.domain.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "handyplan.limites.ativo=true")
class EsperaNoLoginTest extends TesteIntegracao {

    @Autowired
    private PasswordEncoder senhas;

    private ResultActions entrar(String email, String senha) throws Exception {
        return anonimo.perform(post("/api/auth/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}"));
    }

    private ResultActions entrarDe(String ip, String email, String senha) throws Exception {
        return anonimo.perform(post("/api/auth/entrar").with(csrf()).with(req -> {
            req.setRemoteAddr(ip);
            return req;
        }).contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}"));
    }

    private String contaNova() {
        Usuario u = new Usuario();
        u.setNome("Ana");
        u.setEmail("espera-" + UUID.randomUUID() + "@exemplo.com");
        u.setSenhaHash(senhas.encode("senha-certa-1"));
        return usuarios.saveAndFlush(u).getEmail();
    }

    @Test
    void depoisDeCincoSenhasErradasATentativaSeguinteVira429ComRetryAfter() throws Exception {
        String email = contaNova();
        for (int i = 0; i < 5; i++) {
            entrar(email, "errada-123").andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.mensagem").value("Senha incorreta"));
        }
        entrar(email, "senha-certa-1").andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.mensagem").value("Muitas tentativas nesta conta. Espere 1 segundo e tente de novo."));
        entrar(email.toUpperCase(), "senha-certa-1").andExpect(status().isTooManyRequests());
    }

    @Test
    void emailInexistenteTambemEntraNaEspera() throws Exception {
        String email = "ninguem-" + UUID.randomUUID() + "@exemplo.com";
        for (int i = 0; i < 5; i++) {
            entrar(email, "errada-123").andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.mensagem").value("Não existe conta com esse e-mail"));
        }
        entrar(email, "errada-123").andExpect(status().isTooManyRequests());
    }

    @Test
    void senhaCertaZeraAContagem() throws Exception {
        String email = contaNova();
        for (int rodada = 0; rodada < 3; rodada++) {
            for (int i = 0; i < 4; i++) entrar(email, "errada-123").andExpect(status().isUnauthorized());
            entrar(email, "senha-certa-1").andExpect(status().isOk());
        }
    }

    @Test
    void donoEntraDeOutroIpMesmoComAContaSobAtaque() throws Exception {
        String email = contaNova();
        for (int i = 0; i < 5; i++) entrarDe("203.0.113.9", email, "errada-123").andExpect(status().isUnauthorized());
        entrarDe("203.0.113.9", email, "senha-certa-1").andExpect(status().isTooManyRequests());
        entrarDe("198.51.100.7", email, "senha-certa-1").andExpect(status().isOk());
    }

    @Test
    void sessentaSenhasErradasEmParaleloPassamNoMaximoCincoVezes() throws Exception {
        String email = contaNova();
        int total = 60;
        ExecutorService pool = Executors.newFixedThreadPool(total);
        CountDownLatch largada = new CountDownLatch(1);
        List<Future<Integer>> respostas = new ArrayList<>();
        for (int i = 0; i < total; i++) {
            respostas.add(pool.submit(() -> {
                largada.await();
                return entrarDe("203.0.113.9", email, "errada-123").andReturn().getResponse().getStatus();
            }));
        }
        largada.countDown();
        int n401 = 0;
        int n429 = 0;
        for (Future<Integer> f : respostas) {
            int s = f.get();
            if (s == 401) n401++;
            if (s == 429) n429++;
        }
        pool.shutdown();
        assertThat(n401).isEqualTo(5);
        assertThat(n429).isEqualTo(total - 5);
    }
}
