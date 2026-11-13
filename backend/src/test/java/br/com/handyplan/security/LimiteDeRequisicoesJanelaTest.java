package br.com.handyplan.security;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;

class LimiteDeRequisicoesJanelaTest {

    private final AtomicLong agora = new AtomicLong(0);
    private final LimiteDeRequisicoes.Regra regra =
            new LimiteDeRequisicoes.Regra("teste", List.of("/x"), 2, Duration.ofMinutes(1), false);
    private final LimiteDeRequisicoes limite = new LimiteDeRequisicoes(List.of(regra), agora::get);

    @Test
    void bloqueiaAcimaDoMaximoELiberaQuandoAJanelaPassa() {
        assertThat(limite.registrar("a", regra)).isZero();
        assertThat(limite.registrar("a", regra)).isZero();
        assertThat(limite.registrar("a", regra)).isEqualTo(60_000);

        agora.set(59_000);
        assertThat(limite.registrar("a", regra)).isEqualTo(1_000);

        agora.set(60_000);
        assertThat(limite.registrar("a", regra)).isZero();
    }

    @Test
    void chavesDiferentesContamSeparado() {
        limite.registrar("a", regra);
        limite.registrar("a", regra);
        assertThat(limite.registrar("b", regra)).isZero();
    }

    @Test
    void regraGlobalContaOServidorTodoEntreIpsDiferentes() throws Exception {
        var global = LimiteDeRequisicoes.Regra.global("teto", List.of("/api/agente/mensagem"), 2, Duration.ofDays(1));
        var filtro = new LimiteDeRequisicoes(List.of(global), agora::get);
        int[] status = new int[3];
        for (int i = 0; i < 3; i++) {
            var req = new org.springframework.mock.web.MockHttpServletRequest("POST", "/api/agente/mensagem");
            req.setRemoteAddr("10.0.0." + i);
            var res = new org.springframework.mock.web.MockHttpServletResponse();
            filtro.doFilter(req, res, new org.springframework.mock.web.MockFilterChain());
            status[i] = res.getStatus();
        }
        assertThat(status).containsExactly(200, 200, 429);
    }
}
