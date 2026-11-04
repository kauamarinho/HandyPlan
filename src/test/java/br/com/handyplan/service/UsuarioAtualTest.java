package br.com.handyplan.service;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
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
        verify(usuarios, never()).save(any());
    }

    @Test
    void criaOUsuarioPadraoQuandoATabelaEstaVazia() {
        when(usuarios.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());
        when(usuarios.save(any(Usuario.class))).thenAnswer(i -> {
            Usuario u = i.getArgument(0);
            u.setId(1L);
            return u;
        });

        assertThat(atual.id()).isEqualTo(1L);
        ArgumentCaptor<Usuario> salvo = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarios).save(salvo.capture());
        assertThat(salvo.getValue().getEmail()).isEqualTo(UsuarioAtual.EMAIL_PADRAO);
    }
}
