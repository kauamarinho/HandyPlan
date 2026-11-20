package br.com.handyplan.security;

import br.com.handyplan.exception.MuitasTentativasException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class EsperaPorConta {

    static final int ERROS_SEM_ESPERA = 5;
    static final Duration ESPERA_MAXIMA = Duration.ofMinutes(15);
    private static final Duration ESQUECER_APOS = Duration.ofHours(1);
    private static final int LIMPAR_ACIMA_DE = 10_000;
    private static final int EXPOENTE_MAXIMO = 20;

    private record Estado(int erros, long liberaEm, long ultimoErro) {
    }

    private final boolean ativa;
    private final Clock relogio;
    private final Map<String, Estado> contas = new ConcurrentHashMap<>();

    @Autowired
    public EsperaPorConta(@Value("${handyplan.limites.ativo:true}") boolean ativa) {
        this(ativa, Clock.systemUTC());
    }

    public EsperaPorConta(boolean ativa, Clock relogio) {
        this.ativa = ativa;
        this.relogio = relogio;
    }

    public void reservarTentativa(String conta) {
        if (!ativa) return;
        long agora = relogio.millis();
        if (contas.size() > LIMPAR_ACIMA_DE) {
            long limite = ESQUECER_APOS.toMillis();
            contas.values().removeIf(e -> agora - e.ultimoErro() >= limite && agora >= e.liberaEm());
        }
        contas.compute(conta, (k, atual) -> {
            if (atual != null && atual.liberaEm() > agora) {
                long segundos = Math.max(1, (atual.liberaEm() - agora + 999) / 1000);
                throw new MuitasTentativasException(
                        "Muitas tentativas nesta conta. Espere " + descrever(segundos) + " e tente de novo.", segundos);
            }
            int erros = atual == null || agora - atual.ultimoErro() >= ESQUECER_APOS.toMillis() ? 1 : atual.erros() + 1;
            return new Estado(erros, agora + esperaApos(erros), agora);
        });
    }

    public void registrarAcerto(String conta) {
        if (!ativa) return;
        contas.remove(conta);
    }

    private static long esperaApos(int erros) {
        if (erros < ERROS_SEM_ESPERA) return 0;
        int expoente = Math.min(erros - ERROS_SEM_ESPERA, EXPOENTE_MAXIMO);
        return Math.min(1000L << expoente, ESPERA_MAXIMA.toMillis());
    }

    private static String descrever(long segundos) {
        if (segundos < 60) return segundos + (segundos == 1 ? " segundo" : " segundos");
        long minutos = (segundos + 59) / 60;
        return minutos + (minutos == 1 ? " minuto" : " minutos");
    }
}
