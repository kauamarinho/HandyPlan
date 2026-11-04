package br.com.handyplan.repository;

import br.com.handyplan.domain.Local;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LocalRepository extends JpaRepository<Local, Long> {
    List<Local> findByUsuarioIdOrderByApelido(Long usuarioId);

    Optional<Local> findByIdAndUsuarioId(Long id, Long usuarioId);
}
