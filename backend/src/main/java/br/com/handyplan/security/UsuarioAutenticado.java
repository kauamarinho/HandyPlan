package br.com.handyplan.security;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

/** Principal guardado na sessão: carrega o id para os serviços não precisarem buscar o usuário pelo e-mail. */
public class UsuarioAutenticado extends User {

    private final Long id;

    public UsuarioAutenticado(Long id, String email, String senhaHash) {
        super(email, senhaHash == null ? "" : senhaHash, AuthorityUtils.createAuthorityList("ROLE_USUARIO"));
        this.id = id;
    }

    public Long getId() {
        return id;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof UsuarioAutenticado outro && id.equals(outro.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }
}
