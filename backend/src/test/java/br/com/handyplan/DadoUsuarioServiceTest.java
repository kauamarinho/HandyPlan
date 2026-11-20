package br.com.handyplan;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.exception.ConflitoException;
import br.com.handyplan.exception.RequisicaoInvalidaException;
import br.com.handyplan.repository.DadoUsuarioRepository;
import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.service.DadoUsuarioService;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DadoUsuarioServiceTest {

    private static final long TETO_GLOBAL = 500_000_000L;

    private final DadoUsuarioRepository dados = mock(DadoUsuarioRepository.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final DadoUsuarioService servico = new DadoUsuarioService(dados, usuarios);

    private Usuario usuario(boolean visitante) {
        Usuario u = new Usuario();
        u.setVisitante(visitante);
        when(usuarios.travarPorId(1L)).thenReturn(Optional.of(u));
        return u;
    }

    @Test
    void gravacaoSimultaneaDaMesmaChaveNovaVira409() {
        usuario(false);
        when(dados.findByUsuarioIdAndChave(1L, "handyplan-a")).thenReturn(Optional.empty());
        when(dados.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("unique"));

        assertThatThrownBy(() -> servico.gravar(1L, "handyplan-a", "v"))
                .isInstanceOf(ConflitoException.class);
    }

    @Test
    void visitanteNaoGravaQuandoOTetoGlobalDeVisitantesEstaCheio() {
        usuario(true);
        when(dados.somaDosCaracteresDeVisitantes()).thenReturn(TETO_GLOBAL - 1);

        assertThatThrownBy(() -> servico.gravar(1L, "handyplan-a", "ab"))
                .isInstanceOf(RequisicaoInvalidaException.class)
                .hasMessageContaining("visitantes");
    }

    @Test
    void visitanteGravaQuandoCabeNoTetoGlobal() {
        usuario(true);
        when(dados.somaDosCaracteresDeVisitantes()).thenReturn(TETO_GLOBAL - 1);

        assertThatCode(() -> servico.gravar(1L, "handyplan-a", "a")).doesNotThrowAnyException();
    }

    @Test
    void contaNaoEntraNoTetoGlobalDeVisitantes() {
        usuario(false);
        when(dados.somaDosCaracteresDeVisitantes()).thenReturn(TETO_GLOBAL);

        assertThatCode(() -> servico.gravar(1L, "handyplan-a", "ab")).doesNotThrowAnyException();
    }
}
