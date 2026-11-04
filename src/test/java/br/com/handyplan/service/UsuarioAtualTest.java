package br.com.handyplan.service;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UsuarioAtualTest {

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final UsuarioAtual atual = new UsuarioAtual(usuarios);

    private static Usuario usuario(Long id, String email) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setEmail(email);
        return u;
    }

    @Test
    void reaproveitaOPrimeiroUsuarioExistenteSemCriarOutro() {
        when(usuarios.findFirstByOrderByIdAsc()).thenReturn(Optional.of(usuario(7L, "antigo@exemplo.com")));

        assertThat(atual.id()).isEqualTo(7L);
        verify(usuarios, never()).saveAndFlush(any());
    }

    @Test
    void criaOUsuarioPadraoQuandoATabelaEstaVazia() {
        when(usuarios.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());
        when(usuarios.saveAndFlush(any(Usuario.class))).thenAnswer(i -> {
            Usuario u = i.getArgument(0);
            u.setId(1L);
            return u;
        });

        assertThat(atual.id()).isEqualTo(1L);
        ArgumentCaptor<Usuario> salvo = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarios).saveAndFlush(salvo.capture());
        assertThat(salvo.getValue().getEmail()).isEqualTo(UsuarioAtual.EMAIL_PADRAO);
    }

    @Test
    void naoPropagaErroQuandoOutraRequisicaoCriouOPadraoPrimeiro() {
        when(usuarios.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());
        when(usuarios.saveAndFlush(any(Usuario.class)))
                .thenThrow(new DataIntegrityViolationException("e-mail duplicado"));
        when(usuarios.findByEmail(UsuarioAtual.EMAIL_PADRAO))
                .thenReturn(Optional.of(usuario(3L, UsuarioAtual.EMAIL_PADRAO)));

        assertThat(atual.id()).isEqualTo(3L);
    }

    @Test
    void propagaOErroSeAViolacaoNaoForDeUsuarioPadraoExistente() {
        when(usuarios.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());
        when(usuarios.saveAndFlush(any(Usuario.class)))
                .thenThrow(new DataIntegrityViolationException("outra violação"));
        when(usuarios.findByEmail(UsuarioAtual.EMAIL_PADRAO)).thenReturn(Optional.empty());

        assertThatThrownBy(atual::id).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rebuscaOUsuarioQuandoOIdEmCacheDeixaDeExistir() {
        when(usuarios.findFirstByOrderByIdAsc())
                .thenReturn(Optional.of(usuario(1L, "a@exemplo.com")), Optional.of(usuario(2L, "b@exemplo.com")));
        when(usuarios.existsById(1L)).thenReturn(true, false);

        assertThat(atual.id()).isEqualTo(1L);   // busca e guarda em cache
        assertThat(atual.id()).isEqualTo(1L);   // cache ainda válido
        assertThat(atual.id()).isEqualTo(2L);   // usuário 1 sumiu: rebusca
    }
}
