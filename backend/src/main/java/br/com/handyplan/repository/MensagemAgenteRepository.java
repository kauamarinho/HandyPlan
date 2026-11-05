package br.com.handyplan.repository;

import br.com.handyplan.domain.MensagemAgente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MensagemAgenteRepository extends JpaRepository<MensagemAgente, Long> {

    List<MensagemAgente> findTop40ByUsuarioIdOrderByIdDesc(Long usuarioId);

    void deleteByUsuarioId(Long usuarioId);
}
