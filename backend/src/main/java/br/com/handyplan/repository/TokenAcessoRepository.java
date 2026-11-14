package br.com.handyplan.repository;

import br.com.handyplan.domain.TokenAcesso;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface TokenAcessoRepository extends JpaRepository<TokenAcesso, Long> {
    List<TokenAcesso> findByUsuarioIdOrderByCriadoEmDesc(Long usuarioId);

    long countByUsuarioId(Long usuarioId);

    Optional<TokenAcesso> findByIdAndUsuarioId(Long id, Long usuarioId);

    @EntityGraph(attributePaths = "usuario")
    Optional<TokenAcesso> findByHash(String hash);

    @Modifying
    @Query("UPDATE TokenAcesso t SET t.ultimoUso = :agora WHERE t.id = :id")
    void marcarUso(@Param("id") Long id, @Param("agora") OffsetDateTime agora);
}
