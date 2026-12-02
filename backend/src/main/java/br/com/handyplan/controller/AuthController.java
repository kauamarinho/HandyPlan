package br.com.handyplan.controller;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.CadastroRequest;
import br.com.handyplan.dto.EntrarRequest;
import br.com.handyplan.dto.UsuarioResponse;
import br.com.handyplan.dto.VisitanteRequest;
import br.com.handyplan.dto.VisitanteResponse;
import br.com.handyplan.security.UsuarioAutenticado;
import br.com.handyplan.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.RememberMeServices;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

/** Cadastro, login e entrada como visitante. A saída é o POST /api/auth/sair do Spring Security. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;
    private final SecurityContextRepository contextos;

    private final RememberMeServices lembrarDeMim;

    public AuthController(AuthService auth, SecurityContextRepository contextos, RememberMeServices lembrarDeMim) {
        this.auth = auth;
        this.contextos = contextos;
        this.lembrarDeMim = lembrarDeMim;
    }

    @PostMapping("/cadastro")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse cadastrar(@Valid @RequestBody CadastroRequest req, HttpServletRequest http, HttpServletResponse res) {
        // Quem está como visitante não perde nada: a conta de visitante vira a conta nova
        var atual = SecurityContextHolder.getContext().getAuthentication();
        if (atual != null && atual.getPrincipal() instanceof UsuarioAutenticado u) {
            return logar(auth.converterVisitante(u.getId(), req), http, res);
        }
        return logar(auth.cadastrar(req), http, res);
    }

    @PostMapping("/entrar")
    public UsuarioResponse entrar(@Valid @RequestBody EntrarRequest req, HttpServletRequest http, HttpServletResponse res) {
        return logar(auth.entrar(req, http.getRemoteAddr()), http, res);
    }

    /** Sem corpo (ou com credenciais inválidas) cria um visitante novo; com e-mail e chave, retoma o do navegador. */
    @PostMapping("/visitante")
    public VisitanteResponse visitante(@RequestBody(required = false) VisitanteRequest req, HttpServletRequest http, HttpServletResponse res) {
        AuthService.Visitante v = auth.entrarComoVisitante(req == null ? null : req.email(), req == null ? null : req.chave());
        return new VisitanteResponse(logar(v.usuario(), http, res), v.chave());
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
        // Visitante não tem senha para assinar o cookie: ele já se reconhece pela chave guardada no navegador
        if (!u.isVisitante()) {
            lembrarDeMim.loginSuccess(http, res, ctx.getAuthentication());
        }
        return UsuarioResponse.de(u);
    }
}
