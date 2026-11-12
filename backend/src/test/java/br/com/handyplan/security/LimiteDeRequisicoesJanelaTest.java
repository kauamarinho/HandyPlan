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
}
