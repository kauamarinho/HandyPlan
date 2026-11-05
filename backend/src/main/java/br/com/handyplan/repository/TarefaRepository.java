package br.com.handyplan.repository;

import br.com.handyplan.domain.Tarefa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface TarefaRepository extends JpaRepository<Tarefa, Long> {
    Optional<Tarefa> findByIdAndUsuarioId(Long id, Long usuarioId);

    /** Tarefas únicas cujo início cai em [de, ate). */
    List<Tarefa> findByUsuarioIdAndRecorrenciaIsNullAndInicioGreaterThanEqualAndInicioLessThan(
            Long usuarioId, OffsetDateTime de, OffsetDateTime ate);

    /** Tarefas recorrentes que já começaram antes de {@code ate}. */
    List<Tarefa> findByUsuarioIdAndRecorrenciaIsNotNullAndInicioLessThan(Long usuarioId, OffsetDateTime ate);
}
