package br.com.handyplan.repository;

import br.com.handyplan.domain.DadoUsuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DadoUsuarioRepository extends JpaRepository<DadoUsuario, Long> {
    List<DadoUsuario> findByUsuarioId(Long usuarioId);

    long countByUsuarioId(Long usuarioId);

    Optional<DadoUsuario> findByUsuarioIdAndChave(Long usuarioId, String chave);

    @Query("SELECT COALESCE(SUM(LENGTH(d.valor)), 0) FROM DadoUsuario d WHERE d.usuario.id = :usuarioId AND d.chave <> :chave")
    long somaDosCaracteresExceto(@Param("usuarioId") Long usuarioId, @Param("chave") String chave);

    @Query("SELECT COALESCE(SUM(LENGTH(d.valor)), 0) FROM DadoUsuario d WHERE d.usuario.visitante = TRUE")
    long somaDosCaracteresDeVisitantes();

    @Modifying
    @Query("DELETE FROM DadoUsuario d WHERE d.usuario.id = :usuarioId AND d.chave = :chave")
    void apagar(@Param("usuarioId") Long usuarioId, @Param("chave") String chave);
}
