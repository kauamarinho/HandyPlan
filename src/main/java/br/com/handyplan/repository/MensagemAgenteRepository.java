package br.com.handyplan.repository;

import br.com.handyplan.domain.MensagemAgente;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MensagemAgenteRepository extends JpaRepository<MensagemAgente, Long> {
}
