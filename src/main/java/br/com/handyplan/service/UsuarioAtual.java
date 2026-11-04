package br.com.handyplan.service;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;

/**
 * Sem login, todos os dados pertencem a um único usuário. Reaproveita o primeiro usuário existente
 * (menor id), para não "perder" dados de bancos que já tinham usuários; se não houver nenhum, cria o padrão.
 */
@Component
public class UsuarioAtual {

    static final String EMAIL_PADRAO = "usuario@handyplan.local";

    private final UsuarioRepository usuarios;
    /** Cache do id; é revalidado a cada chamada, pois o usuário pode sumir (ex.: banco recriado). */
    private volatile Long id;

    public UsuarioAtual(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    public Long id() {
        Long atual = id;
        if (atual != null && usuarios.existsById(atual)) {
            return atual;
        }
        synchronized (this) {
            if (id == null || !usuarios.existsById(id)) {
                id = usuarios.findFirstByOrderByIdAsc().orElseGet(this::criar).getId();
            }
            return id;
        }
    }

    private Usuario criar() {
        Usuario u = new Usuario();
        u.setNome("Usuário");
        u.setEmail(EMAIL_PADRAO);
        try {
            return usuarios.saveAndFlush(u);
        } catch (DataIntegrityViolationException e) {
            // outra requisição/instância criou o padrão primeiro: usa o que já existe
            return usuarios.findByEmail(EMAIL_PADRAO).orElseThrow(() -> e);
        }
    }
}
