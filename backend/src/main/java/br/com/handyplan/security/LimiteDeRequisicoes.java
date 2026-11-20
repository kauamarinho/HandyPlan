package br.com.handyplan.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

/**
 * Limita cadastros e criação de visitantes (por IP), mensagens ao Handy e gravações em /api/dados (por usuário),
 * contra contas em massa, gasto da chave da Claude API e enchimento do banco.
 * O login não tem limite por IP: a espera progressiva por e-mail e IP fica em {@link EsperaPorConta}.
 * Os contadores ficam em memória: valem para uma instância só. Com mais de uma, trocar por um armazenamento
 * compartilhado (ex.: Redis), senão cada instância conta à parte.
 */
public class LimiteDeRequisicoes extends OncePerRequestFilter {

    /**
     * Uma regra: até {@code maximo} requisições com um dos {@code metodos} em {@code caminhos} por {@code janela}, por chave.
     * Um caminho terminado em {@code /**} vale para tudo abaixo dele.
     */
    public record Regra(String nome, List<String> caminhos, Set<String> metodos, int maximo, Duration janela,
                        boolean porUsuario, boolean global) {
        /** Regra de POST por IP ({@code porUsuario} falso) ou por usuário logado. */
        public Regra(String nome, List<String> caminhos, int maximo, Duration janela, boolean porUsuario) {
            this(nome, caminhos, Set.of("POST"), maximo, janela, porUsuario, false);
        }

        /** Um teto único de POST para o servidor inteiro, qualquer que seja o IP ou o usuário. */
        public static Regra global(String nome, List<String> caminhos, int maximo, Duration janela) {
            return new Regra(nome, caminhos, Set.of("POST"), maximo, janela, false, true);
        }

        public static Regra porUsuario(String nome, List<String> caminhos, Set<String> metodos, int maximo, Duration janela) {
            return new Regra(nome, caminhos, metodos, maximo, janela, true, false);
        }

        boolean vale(String metodo, String caminho) {
            if (!metodos.contains(metodo)) return false;
            return caminhos.stream().anyMatch(c -> c.endsWith("/**")
                    ? caminho.startsWith(c.substring(0, c.length() - 2)) : c.equals(caminho));
        }
    }

    public static final List<Regra> PADRAO = List.of(
            new Regra("cadastro", List.of("/api/auth/cadastro"), 20, Duration.ofMinutes(15), false),
            new Regra("visitante", List.of("/api/auth/visitante"), 30, Duration.ofMinutes(15), false),
            new Regra("agente", List.of("/api/agente/mensagem"), 30, Duration.ofHours(1), true),
            // Visitantes são grátis de criar: sem estes dois, um script com vários visitantes multiplicaria o gasto da Claude API
            new Regra("agente-ip", List.of("/api/agente/mensagem"), 60, Duration.ofHours(1), false),
            Regra.global("agente-dia", List.of("/api/agente/mensagem"), 2000, Duration.ofDays(1)),
            // Testes dos plugins mandam e-mail e mensagens para fora: sem limite, virariam disparador de spam
            new Regra("plugins", List.of("/api/integracoes/email/teste", "/api/integracoes/telegram/teste", "/api/integracoes/google/teste"),
                    10, Duration.ofHours(1), true),
            Regra.porUsuario("dados", List.of("/api/dados/**"), Set.of("PUT", "DELETE"), 120, Duration.ofMinutes(1)),
            Regra.porUsuario("dados-leitura", List.of("/api/dados"), Set.of("GET"), 30, Duration.ofMinutes(1)));

    private static final int LIMPAR_ACIMA_DE = 10_000;

    private record Janela(long inicio, int contagem) {
    }

    private final List<Regra> regras;
    private final LongSupplier relogio;
    private final Map<String, Janela> janelas = new ConcurrentHashMap<>();

    public LimiteDeRequisicoes(List<Regra> regras, LongSupplier relogioEmMillis) {
        this.regras = regras;
        this.relogio = relogioEmMillis;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadeia)
            throws ServletException, IOException {
        String caminho = req.getRequestURI().substring(req.getContextPath().length());
        for (Regra r : regras) {
            if (!r.vale(req.getMethod(), caminho)) continue;
            long espera = registrar(r.nome() + ":" + chave(req, r), r);
            if (espera > 0) {
                res.setHeader("Retry-After", String.valueOf(Math.max(1, espera / 1000)));
                SecurityConfig.escreverErro(res, HttpStatus.TOO_MANY_REQUESTS,
                        "Muitas tentativas seguidas. Espere um pouco e tente de novo");
                return;
            }
        }
        cadeia.doFilter(req, res);
    }

    /** Conta a requisição; devolve 0 se está dentro do limite ou os milissegundos até a janela reabrir. */
    long registrar(String chave, Regra r) {
        long agora = relogio.getAsLong();
        long duracao = r.janela().toMillis();
        if (janelas.size() > LIMPAR_ACIMA_DE) {
            janelas.values().removeIf(j -> agora - j.inicio() >= duracao);
        }
        Janela j = janelas.compute(chave, (k, atual) -> atual == null || agora - atual.inicio() >= duracao
                ? new Janela(agora, 1)
                : new Janela(atual.inicio(), atual.contagem() + 1));
        return j.contagem() > r.maximo() ? j.inicio() + duracao - agora : 0;
    }

    private static String chave(HttpServletRequest req, Regra r) {
        if (r.global()) return "global";
        if (r.porUsuario()) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof UsuarioAutenticado u) {
                return "u" + u.getId();
            }
        }
        return req.getRemoteAddr();
    }
}
