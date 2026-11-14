package br.com.handyplan.security;

import br.com.handyplan.service.TokenAcessoService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.List;

/**
 * Autentica "Authorization: Bearer hp_..." (tokens de acesso pessoais, ex.: o plugin do Obsidian).
 * O token vale só para as tarefas e para /api/me: login, plugins, Handy e a gestão de tokens ficam só com a sessão.
 * Sem cookie não há sessão nem CSRF a considerar; nada fica guardado entre uma requisição e outra.
 * Token inválido (revogado ou inventado) conta contra um limite por IP, contra tentativa de adivinhar. O IP é o mesmo do
 * limite de login: atrás de proxy, vem do X-Forwarded-For (server.forward-headers-strategy=native, só de proxies da rede
 * interna), então cada cliente conta à parte e quem forja o cabeçalho de fora não escolhe o próprio IP.
 */
public class TokenDeAcessoFilter extends OncePerRequestFilter {

    static final String CABECALHO = "Authorization";
    static final String ESQUEMA = "Bearer ";

    private static final LimiteDeRequisicoes.Regra FALHAS = new LimiteDeRequisicoes.Regra("token", List.of(), 30, Duration.ofMinutes(15), false);

    private final TokenAcessoService tokens;
    private final LimiteDeRequisicoes limite;

    public TokenDeAcessoFilter(TokenAcessoService tokens, LimiteDeRequisicoes limite) {
        this.tokens = tokens;
        this.limite = limite;
    }

    /** A requisição traz um token de acesso (o CSRF não se aplica a ela: não depende de cookie). */
    public static boolean temToken(HttpServletRequest req) {
        String h = req.getHeader(CABECALHO);
        return h != null && h.startsWith(ESQUEMA + TokenAcessoService.PREFIXO);
    }

    static boolean permitido(String caminho) {
        return caminho.equals("/api/me") || caminho.equals("/api/tarefas") || caminho.startsWith("/api/tarefas/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadeia)
            throws ServletException, IOException {
        if (!temToken(req)) {
            cadeia.doFilter(req, res);
            return;
        }
        String caminho = req.getRequestURI().substring(req.getContextPath().length());
        if (!permitido(caminho)) {
            SecurityConfig.escreverErro(res, HttpStatus.FORBIDDEN, "Este token só acessa as tarefas");
            return;
        }
        var usuario = tokens.autenticar(req.getHeader(CABECALHO).substring(ESQUEMA.length()).trim());
        if (usuario.isEmpty()) {
            if (limite.registrar("token:" + req.getRemoteAddr(), FALHAS) > 0) {
                SecurityConfig.escreverErro(res, HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas seguidas. Espere um pouco e tente de novo");
            } else {
                SecurityConfig.escreverErro(res, HttpStatus.UNAUTHORIZED, "Token inválido ou revogado");
            }
            return;
        }
        var principal = usuario.get();
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
        SecurityContextHolder.setContext(ctx);
        try {
            cadeia.doFilter(req, res);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
