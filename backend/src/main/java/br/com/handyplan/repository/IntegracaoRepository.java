package br.com.handyplan.repository;

import br.com.handyplan.domain.Integracao;
import br.com.handyplan.domain.TipoIntegracao;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface IntegracaoRepository extends JpaRepository<Integracao, Long> {
    List<Integracao> findByUsuarioId(Long usuarioId);

    Optional<Integracao> findByUsuarioIdAndTipo(Long usuarioId, TipoIntegracao tipo);

    @EntityGraph(attributePaths = "usuario")
    Optional<Integracao> findByCodigoVinculo(String codigo);

    @EntityGraph(attributePaths = "usuario")
    Optional<Integracao> findByTipoAndChatId(TipoIntegracao tipo, Long chatId);

    /** Ativas e com o que precisam para receber (o filtro de "conectado" é feito em Java). */
    @EntityGraph(attributePaths = "usuario")
    List<Integracao> findByTipoAndAtivoTrue(TipoIntegracao tipo);
}
