package br.com.handyplan.security;

import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.service.TokenAcessoService;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.authentication.RememberMeServices;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;

/**
 * Login por sessão (cookie JSESSIONID). O front é uma SPA: o CSRF usa o cookie XSRF-TOKEN,
 * que o axios devolve no cabeçalho X-XSRF-TOKEN. Toda a /api exige login, menos /api/auth/**.
 * O front estático (index.html, assets) é público: é ele que mostra a tela de login.
 */
@Configuration
public class SecurityConfig {

    /**
     * Só o próprio site pode carregar scripts, fontes, imagens e conexões. Estilos inline são necessários (o React
     * posiciona os widgets por style) e o Google Fonts entrega as fontes do widget Texto (folha de estilos e arquivos); o script inicial do index.html fica em arquivo próprio para não precisar de
     * 'unsafe-inline' em scripts. data: e blob: cobrem as imagens que a pessoa envia e a impressão do formulário.
     */
    static final String POLITICA_DE_CONTEUDO = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            + "img-src 'self' data: blob:; font-src 'self' data: https://fonts.gstatic.com; media-src 'self' data: blob:; connect-src 'self'; "
            + "frame-src 'self' about: blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";

    @Bean
    SecurityFilterChain filtros(HttpSecurity http, SecurityContextRepository contextos, TokenAcessoService tokensDeAcesso,
                                RememberMeServices lembrarDeMim, @Value("${handyplan.limites.ativo:true}") boolean limitesAtivos) throws Exception {
        if (limitesAtivos) {
            // Depois da autorização: quem não está logado recebe 401 antes de gastar o limite de alguém
            http.addFilterAfter(new LimiteDeRequisicoes(LimiteDeRequisicoes.PADRAO, System::currentTimeMillis),
                    AuthorizationFilter.class);
        }
        // Token de acesso pessoal (ex.: plugin do Obsidian): só tarefas, sem sessão. Vem antes da autorização.
        http.addFilterBefore(new TokenDeAcessoFilter(tokensDeAcesso, new LimiteDeRequisicoes(List.of(), System::currentTimeMillis)),
                AuthorizationFilter.class);
        http
                .cors(Customizer.withDefaults())
                // Quem usa token não depende de cookie, então o CSRF (que protege o cookie) não se aplica a essas requisições
                .csrf(c -> c.spa().ignoringRequestMatchers(TokenDeAcessoFilter::temToken))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) ->
                                escreverErro(res, HttpStatus.UNAUTHORIZED, "Faça login para continuar"))
                        .accessDeniedHandler((req, res, ex) ->
                                escreverErro(res, HttpStatus.FORBIDDEN, "Sessão expirada. Recarregue a página e tente de novo")))
                .logout(l -> l
                        .logoutUrl("/api/auth/sair")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                // Só o próprio site pode exibi-lo num iframe (ex.: prévia de celular); outros sites continuam bloqueados.
                .headers(h -> h
                        .frameOptions(f -> f.sameOrigin())
                        .contentSecurityPolicy(c -> c.policyDirectives(POLITICA_DE_CONTEUDO))
                        .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .permissionsPolicyHeader(p -> p.policy("camera=(), geolocation=(), payment=(), usb=(), microphone=(self)")))
                .formLogin(f -> f.disable())
                .httpBasic(b -> b.disable())
                .securityContext(s -> s.securityContextRepository(contextos))
                // Sem sessão (servidor reiniciou ou o cookie da sessão expirou), o cookie "lembrar de mim" refaz o login sozinho
                .rememberMe(r -> r.rememberMeServices(lembrarDeMim));
        return http.build();
    }

    /**
     * Mantém a pessoa logada por 30 dias, mesmo que o servidor reinicie (a sessão fica só na memória). O cookie é assinado
     * com a chave do ambiente e some se a senha mudar. Sem HANDYPLAN_CHAVE_LOGIN nem HANDYPLAN_CHAVE_CIFRA, a chave é sorteada
     * a cada partida: tudo funciona, mas cada reinício derruba os logins.
     */
    @Bean
    RememberMeServices lembrarDeMim(UserDetailsService usuarios,
                                    @Value("${handyplan.seguranca.chave-login:}") String chaveLogin,
                                    @Value("${handyplan.seguranca.chave-cifra:}") String chaveCifra) {
        String chave = !chaveLogin.isBlank() ? chaveLogin : chaveCifra;
        if (chave.isBlank()) {
            byte[] sorteio = new byte[32];
            new SecureRandom().nextBytes(sorteio);
            chave = Base64.getEncoder().encodeToString(sorteio);
            LoggerFactory.getLogger(SecurityConfig.class)
                    .warn("HANDYPLAN_CHAVE_LOGIN não configurada: o login lembrado não sobrevive a um reinício do servidor");
        }
        var servico = new TokenBasedRememberMeServices(chave, usuarios);
        servico.setAlwaysRemember(true);
        servico.setTokenValiditySeconds(30 * 24 * 60 * 60);
        return servico;
    }

    /** Mesmo formato do ApiExceptionHandler: {status, mensagem, campos}. As mensagens são fixas (sem aspas a escapar). */
    static void escreverErro(HttpServletResponse res, HttpStatus status, String mensagem) throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding(StandardCharsets.UTF_8.name());
        res.getWriter().write("{\"status\":" + status.value() + ",\"mensagem\":\"" + mensagem + "\",\"campos\":{}}");
    }

    @Bean
    SecurityContextRepository repositorioDeContexto() {
        return new HttpSessionSecurityContextRepository();
    }

    /** BCrypt com prefixo {bcrypt}, para poder trocar de algoritmo no futuro sem invalidar senhas. */
    @Bean
    PasswordEncoder codificadorDeSenha() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    /** Usado pelo AuthService para conferir a senha; também impede o Boot de criar o usuário "user" padrão. */
    @Bean
    UserDetailsService usuariosPorEmail(UsuarioRepository usuarios) {
        return email -> usuarios.findByEmail(email.trim().toLowerCase())
                .filter(u -> !u.isVisitante() && u.getSenhaHash() != null)
                .map(u -> new UsuarioAutenticado(u.getId(), u.getEmail(), u.getSenhaHash()))
                .orElseThrow(() -> new UsernameNotFoundException(email));
    }
}
