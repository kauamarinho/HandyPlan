package br.com.handyplan.controller;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.CadastroRequest;
import br.com.handyplan.dto.EntrarRequest;
import br.com.handyplan.dto.UsuarioResponse;
import br.com.handyplan.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

/** Cadastro, login e entrada como visitante. A saída é o POST /api/auth/sair do Spring Security. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;
    private final SecurityContextRepository contextos;

    public AuthController(AuthService auth, SecurityContextRepository contextos) {
        this.auth = auth;
        this.contextos = contextos;
    }

    @PostMapping("/cadastro")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse cadastrar(@Valid @RequestBody CadastroRequest req, HttpServletRequest http, HttpServletResponse res) {
        return logar(auth.cadastrar(req), http, res);
    }

    @PostMapping("/entrar")
    public UsuarioResponse entrar(@Valid @RequestBody EntrarRequest req, HttpServletRequest http, HttpServletResponse res) {
        return logar(auth.entrar(req), http, res);
    }

    @PostMapping("/visitante")
    public UsuarioResponse visitante(HttpServletRequest http, HttpServletResponse res) {
        return logar(auth.criarVisitante(), http, res);
    }

    /** Grava a autenticação na sessão, trocando o id da sessão (evita session fixation). */
    private UsuarioResponse logar(Usuario u, HttpServletRequest http, HttpServletResponse res) {
        if (http.getSession(false) != null) {
            http.changeSessionId();
        }
        var principal = AuthService.principal(u);
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
        SecurityContextHolder.setContext(ctx);
        contextos.saveContext(ctx, http, res);
        return UsuarioResponse.de(u);
    }
}
