package br.com.handyplan.service;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.stereotype.Component;

/**
 * Sem login, todos os dados pertencem a um único usuário. Reaproveita o primeiro usuário existente
 * (menor id), para não "perder" dados de bancos que já tinham usuários; se não houver nenhum, cria o padrão.
 */
@Component
public class UsuarioAtual {

    static final String EMAIL_PADRAO = "usuario@handyplan.local";

    private final UsuarioRepository usuarios;
    private volatile Long id;

    public UsuarioAtual(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    public Long id() {
        Long atual = id;
        if (atual == null) {
            synchronized (this) {
                if (id == null) {
                    id = usuarios.findFirstByOrderByIdAsc().orElseGet(this::criar).getId();
                }
                atual = id;
            }
        }
        return atual;
    }

    private Usuario criar() {
        Usuario u = new Usuario();
        u.setNome("Usuário");
        u.setEmail(EMAIL_PADRAO);
        return usuarios.save(u);
    }
}
