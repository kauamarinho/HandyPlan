package br.com.handyplan.service;

import br.com.handyplan.exception.NaoAutenticadoException;
import br.com.handyplan.security.UsuarioAutenticado;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Id do usuário logado na requisição atual (vem da sessão, via Spring Security). */
@Component
public class UsuarioAtual {

    public Long id() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UsuarioAutenticado u) {
            return u.getId();
        }
        throw new NaoAutenticadoException("Faça login para continuar");
    }
}
