package br.com.handyplan.repository;

import br.com.handyplan.domain.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmail(String email);

    boolean existsByEmail(String email);

    /** Apaga visitantes sem acesso desde {@code limite}; tarefas, locais e mensagens caem junto (ON DELETE CASCADE). */
    @Modifying
    @Query(value = "DELETE FROM usuarios WHERE visitante = TRUE AND COALESCE(ultimo_acesso, criado_em) < :limite", nativeQuery = true)
    int apagarVisitantesSemAcessoDesde(@Param("limite") OffsetDateTime limite);
}
