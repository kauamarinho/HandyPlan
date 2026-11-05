package br.com.handyplan.service;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.CadastroRequest;
import br.com.handyplan.dto.EntrarRequest;
import br.com.handyplan.exception.ConflitoException;
import br.com.handyplan.exception.NaoAutenticadoException;
import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.security.UsuarioAutenticado;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    /** Contas de visitante duram 24 h; depois são apagadas com tudo o que criaram. */
    static final Duration VALIDADE_VISITANTE = Duration.ofHours(24);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;
    /** Hash de uma senha qualquer: compara mesmo quando o e-mail não existe, para o tempo de resposta não revelar contas. */
    private final String hashFalso;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder senhas) {
        this.usuarios = usuarios;
        this.senhas = senhas;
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

    @Transactional(readOnly = true)
    public Usuario entrar(EntrarRequest req) {
        Usuario u = usuarios.findByEmail(normalizar(req.email()))
                .filter(x -> !x.isVisitante() && x.getSenhaHash() != null)
                .orElse(null);
        boolean confere = senhas.matches(req.senha(), u != null ? u.getSenhaHash() : hashFalso);
        if (u == null || !confere) {
            throw new NaoAutenticadoException("E-mail ou senha incorretos");
        }
        return u;
    }

    /** Cria uma conta temporária, sem senha, e aproveita para limpar visitantes vencidos. */
    @Transactional
    public Usuario criarVisitante() {
        usuarios.apagarVisitantesCriadosAntesDe(OffsetDateTime.now().minus(VALIDADE_VISITANTE));
        Usuario u = new Usuario();
        u.setNome("Visitante");
        u.setEmail("visitante-" + UUID.randomUUID() + "@handyplan.local");
        u.setVisitante(true);
        return usuarios.saveAndFlush(u);
    }

    public static UsuarioAutenticado principal(Usuario u) {
        return new UsuarioAutenticado(u.getId(), u.getEmail(), u.getSenhaHash());
    }

    private static String normalizar(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
