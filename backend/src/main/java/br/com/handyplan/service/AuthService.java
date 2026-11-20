package br.com.handyplan.service;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.CadastroRequest;
import br.com.handyplan.dto.EntrarRequest;
import br.com.handyplan.exception.ConflitoException;
import br.com.handyplan.exception.NaoAutenticadoException;
import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.security.EsperaPorConta;
import br.com.handyplan.security.UsuarioAutenticado;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    /** Visitantes sem nenhum acesso por 30 dias são apagados com tudo o que criaram. */
    static final Duration VALIDADE_VISITANTE = Duration.ofDays(30);

    /** Visitante e a chave (em texto) que o navegador guarda; a chave só existe na criação. */
    public record Visitante(Usuario usuario, String chave) {
    }

    private static final int TAMANHO_MAX_EMAIL = 180;
    private static final int TAMANHO_MAX_CHAVE = 72;

    private static final java.security.SecureRandom ALEATORIO = new java.security.SecureRandom();

    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;
    private final EsperaPorConta espera;
    /** Hash de uma senha qualquer: compara mesmo quando o e-mail não existe, para o tempo de resposta ser o mesmo nos dois casos. */
    private final String hashFalso;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder senhas, EsperaPorConta espera) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.espera = espera;
        this.hashFalso = senhas.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public Usuario cadastrar(CadastroRequest req) {
        String email = normalizar(req.email());
        if (usuarios.existsByEmail(email)) {
            throw new ConflitoException("Já existe uma conta com esse e-mail");
        }
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setSenhaHash(senhas.encode(req.senha()));
        try {
            return usuarios.saveAndFlush(u);
        } catch (DataIntegrityViolationException e) {
            throw new ConflitoException("Já existe uma conta com esse e-mail");
        }
    }

    /**
     * Visitante que já tem conta vira conta de verdade: mantém o id (e, com ele, tarefas e anotações),
     * ganhando nome, e-mail e senha.
     */
    @Transactional
    public Usuario converterVisitante(Long visitanteId, CadastroRequest req) {
        Usuario u = usuarios.findById(visitanteId).filter(Usuario::isVisitante).orElse(null);
        if (u == null) return cadastrar(req);
        String email = normalizar(req.email());
        if (usuarios.existsByEmail(email)) throw new ConflitoException("Já existe uma conta com esse e-mail");
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setSenhaHash(senhas.encode(req.senha()));
        u.setVisitante(false);
        u.setUltimoAcesso(OffsetDateTime.now());
        try {
            return usuarios.saveAndFlush(u);
        } catch (DataIntegrityViolationException e) {
            // Outro cadastro com o mesmo e-mail chegou entre a checagem e a gravação
            throw new ConflitoException("Já existe uma conta com esse e-mail");
        }
    }

    @Transactional
    public Usuario entrar(EntrarRequest req, String ip) {
        String email = normalizar(req.email());
        String conta = email + "|" + ip;
        espera.reservarTentativa(conta);
        Usuario u = usuarios.findByEmail(email)
                .filter(x -> !x.isVisitante() && x.getSenhaHash() != null)
                .orElse(null);
        boolean confere = senhas.matches(req.senha(), u != null ? u.getSenhaHash() : hashFalso);
        if (u == null) {
            throw new NaoAutenticadoException("Não existe conta com esse e-mail",
                    Map.of("email", "Não existe conta com esse e-mail"));
        }
        if (!confere) {
            throw new NaoAutenticadoException("Senha incorreta", Map.of("senha", "Senha incorreta"));
        }
        espera.registrarAcerto(conta);
        u.setUltimoAcesso(OffsetDateTime.now());
        return u;
    }

    /**
     * Retoma o visitante deste navegador (e-mail + chave guardados) ou, se não houver/não valer, cria um novo.
     * Aproveita para limpar visitantes abandonados.
     */
    @Transactional
    public Visitante entrarComoVisitante(String email, String chave) {
        usuarios.apagarVisitantesSemAcessoDesde(OffsetDateTime.now().minus(VALIDADE_VISITANTE));
        // Credenciais fora do tamanho esperado (chave gerada tem 43 caracteres) nem são consultadas: vira visitante novo
        if (email != null && chave != null && !chave.isBlank()
                && email.length() <= TAMANHO_MAX_EMAIL && chave.length() <= TAMANHO_MAX_CHAVE) {
            Usuario u = usuarios.findByEmail(email.trim().toLowerCase(Locale.ROOT))
                    .filter(Usuario::isVisitante).orElse(null);
            if (u != null && u.getSenhaHash() != null && senhas.matches(chave, u.getSenhaHash())) {
                u.setUltimoAcesso(OffsetDateTime.now());
                return new Visitante(u, null);
            }
        }
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        String nova = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Usuario u = new Usuario();
        u.setNome("Visitante");
        u.setEmail("visitante-" + UUID.randomUUID() + "@handyplan.local");
        u.setVisitante(true);
        u.setSenhaHash(senhas.encode(nova));
        return new Visitante(usuarios.saveAndFlush(u), nova);
    }

    public static UsuarioAutenticado principal(Usuario u) {
        return new UsuarioAutenticado(u.getId(), u.getEmail(), u.getSenhaHash());
    }

    private static String normalizar(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
