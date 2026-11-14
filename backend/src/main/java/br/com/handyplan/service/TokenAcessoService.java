package br.com.handyplan.service;

import br.com.handyplan.domain.TokenAcesso;
import br.com.handyplan.dto.TokenAcessoResponse;
import br.com.handyplan.exception.NaoEncontradoException;
import br.com.handyplan.exception.RequisicaoInvalidaException;
import br.com.handyplan.repository.TokenAcessoRepository;
import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.security.UsuarioAutenticado;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

/**
 * Tokens de acesso pessoais para programas de fora do navegador (o plugin do Obsidian). Valem só para tarefas
 * (ver TokenDeAcessoFilter). O token é aleatório (256 bits), mostrado uma vez e guardado só como hash SHA-256:
 * como não é uma senha escolhida por gente, um hash rápido basta.
 */
@Service
@Transactional
public class TokenAcessoService {

    public static final String PREFIXO = "hp_";
    static final int MAXIMO_POR_USUARIO = 10;
    /** O último uso é gravado no máximo a cada tanto tempo, para não escrever no banco a cada requisição. */
    private static final Duration INTERVALO_DO_USO = Duration.ofMinutes(5);
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final TokenAcessoRepository tokens;
    private final UsuarioRepository usuarios;

    public TokenAcessoService(TokenAcessoRepository tokens, UsuarioRepository usuarios) {
        this.tokens = tokens;
        this.usuarios = usuarios;
    }

    @Transactional(readOnly = true)
    public List<TokenAcessoResponse> listar(Long usuarioId) {
        return tokens.findByUsuarioIdOrderByCriadoEmDesc(usuarioId).stream().map(TokenAcessoResponse::de).toList();
    }

    public TokenAcessoResponse criar(Long usuarioId, String nome) {
        if (usuarios.findById(usuarioId).orElseThrow(() -> new NaoEncontradoException("Usuário não encontrado")).isVisitante()) {
            throw new RequisicaoInvalidaException("Crie uma conta para gerar tokens de acesso");
        }
        if (tokens.countByUsuarioId(usuarioId) >= MAXIMO_POR_USUARIO) {
            throw new RequisicaoInvalidaException("Limite de " + MAXIMO_POR_USUARIO + " tokens. Revogue algum antes de criar outro");
        }
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        String token = PREFIXO + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        TokenAcesso t = new TokenAcesso();
        t.setUsuario(usuarios.getReferenceById(usuarioId));
        t.setNome(nome.trim());
        t.setPrefixo(token.substring(0, 8));
        t.setHash(hash(token));
        return TokenAcessoResponse.criado(tokens.save(t), token);
    }

    public void revogar(Long usuarioId, Long id) {
        tokens.delete(tokens.findByIdAndUsuarioId(id, usuarioId).orElseThrow(() -> new NaoEncontradoException("Token não encontrado")));
    }

    /** O usuário dono do token, ou vazio se o token não existe (revogado ou inventado). */
    public Optional<UsuarioAutenticado> autenticar(String token) {
        if (token == null || !token.startsWith(PREFIXO) || token.length() > 100) return Optional.empty();
        return tokens.findByHash(hash(token)).map(t -> {
            OffsetDateTime agora = OffsetDateTime.now();
            if (t.getUltimoUso() == null || t.getUltimoUso().isBefore(agora.minus(INTERVALO_DO_USO))) {
                tokens.marcarUso(t.getId(), agora);
            }
            return new UsuarioAutenticado(t.getUsuario().getId(), t.getUsuario().getEmail(), null);
        });
    }

    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
