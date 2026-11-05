package br.com.handyplan.integration.rotas;

import br.com.handyplan.domain.ModoTransporte;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Implementação falsa: sempre 20 minutos. TODO: trocar por Google Routes API ou OpenRouteService. */
@Component
public class RotasClientFake implements RotasClient {

    @Override
    public Duration calcularDuracao(double origemLat, double origemLng,
                                    double destinoLat, double destinoLng, ModoTransporte modo) {
        return Duration.ofMinutes(20);
    }
}
