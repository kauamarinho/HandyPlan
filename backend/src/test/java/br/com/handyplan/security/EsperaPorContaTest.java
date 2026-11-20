package br.com.handyplan.security;

import br.com.handyplan.exception.MuitasTentativasException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EsperaPorContaTest {

    private static class RelogioMutavel extends Clock {
        private Instant agora = Instant.parse("2026-01-01T00:00:00Z");

        void avancar(Duration d) {
            agora = agora.plus(d);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return agora;
        }
    }

    private final RelogioMutavel relogio = new RelogioMutavel();
    private final EsperaPorConta espera = new EsperaPorConta(true, relogio);

    private void reservar(int vezes) {
        for (int i = 0; i < vezes; i++) espera.reservarTentativa("a@x.com");
    }

    private long segundosDeEspera() {
        try {
            espera.reservarTentativa("a@x.com");
            return 0;
        } catch (MuitasTentativasException e) {
            return e.getSegundosAteLiberar();
        }
    }

    @Test
    void depoisDeCincoTentativasAProximaPrecisaEsperarUmSegundo() {
        reservar(5);
        assertThatThrownBy(() -> espera.reservarTentativa("a@x.com"))
                .isInstanceOfSatisfying(MuitasTentativasException.class, e ->
                        assertThat(e.getMessage()).isEqualTo("Muitas tentativas nesta conta. Espere 1 segundo e tente de novo."));
        relogio.avancar(Duration.ofSeconds(1));
        assertThat(segundosDeEspera()).isZero();
    }

    @Test
    void tentativaBloqueadaNaoAumentaAEspera() {
        reservar(5);
        for (int i = 0; i < 20; i++) assertThat(segundosDeEspera()).isEqualTo(1);
        relogio.avancar(Duration.ofSeconds(1));
        assertThat(segundosDeEspera()).isZero();
        assertThat(segundosDeEspera()).isEqualTo(2);
    }

    @Test
    void aEsperaDobraAteOTeto() {
        reservar(5);
        relogio.avancar(Duration.ofSeconds(1));
        reservar(1);
        assertThat(segundosDeEspera()).isEqualTo(2);
        relogio.avancar(Duration.ofSeconds(2));
        reservar(1);
        assertThat(segundosDeEspera()).isEqualTo(4);
        for (int i = 0; i < 30; i++) {
            relogio.avancar(Duration.ofMinutes(15));
            reservar(1);
        }
        assertThat(segundosDeEspera()).isEqualTo(15 * 60);
        assertThatThrownBy(() -> espera.reservarTentativa("a@x.com"))
                .isInstanceOfSatisfying(MuitasTentativasException.class, e ->
                        assertThat(e.getMessage()).contains("15 minutos"));
    }

    @Test
    void acertoZeraEContasSaoIndependentes() {
        reservar(5);
        espera.registrarAcerto("a@x.com");
        assertThatCode(() -> reservar(4)).doesNotThrowAnyException();
        assertThatCode(() -> espera.reservarTentativa("outra@x.com")).doesNotThrowAnyException();
    }

    @Test
    void desligadaNaoBloqueia() {
        EsperaPorConta desligada = new EsperaPorConta(false, relogio);
        for (int i = 0; i < 10; i++) desligada.reservarTentativa("a@x.com");
        assertThatCode(() -> desligada.reservarTentativa("a@x.com")).doesNotThrowAnyException();
    }
}
