package br.com.handyplan.service;

import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.AuthResponse;
import br.com.handyplan.dto.LoginRequest;
import br.com.handyplan.dto.RegistroRequest;
import br.com.handyplan.dto.UsuarioResponse;
import br.com.handyplan.exception.ConflitoException;
import br.com.handyplan.exception.NaoAutenticadoException;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder encoder, JwtService jwt) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public AuthResponse registrar(RegistroRequest req) {
        String email = normalizar(req.email());
        if (usuarios.existsByEmail(email)) {
            throw new ConflitoException("E-mail já cadastrado");
        }
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setSenhaHash(encoder.encode(req.senha()));
        try {
            u = usuarios.saveAndFlush(u);
        } catch (DataIntegrityViolationException e) { // corrida entre dois registros iguais
            throw new ConflitoException("E-mail já cadastrado");
        }
        return new AuthResponse(jwt.gerar(u), UsuarioResponse.de(u));
    }

    public AuthResponse login(LoginRequest req) {
        Usuario u = usuarios.findByEmail(normalizar(req.email()))
                .filter(x -> encoder.matches(req.senha(), x.getSenhaHash()))
                .orElseThrow(() -> new NaoAutenticadoException("E-mail ou senha inválidos"));
        return new AuthResponse(jwt.gerar(u), UsuarioResponse.de(u));
    }

    private static String normalizar(String email) {
        return email.trim().toLowerCase();
    }
}
