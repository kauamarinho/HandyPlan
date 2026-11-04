package br.com.handyplan.repository;

import br.com.handyplan.domain.Alerta;
import br.com.handyplan.domain.StatusAlerta;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.List;

public interface AlertaRepository extends JpaRepository<Alerta, Long> {
    List<Alerta> findByStatusAndEnviarEmLessThanEqual(StatusAlerta status, OffsetDateTime ate);
}
