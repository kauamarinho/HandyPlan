package br.com.handyplan.integration.rotas;

import br.com.handyplan.domain.ModoTransporte;

import java.time.Duration;

/** Calcula o tempo de trajeto entre dois pontos. */
public interface RotasClient {

    Duration calcularDuracao(double origemLat, double origemLng,
                             double destinoLat, double destinoLng, ModoTransporte modo);
}
