package br.com.handyplan.controller;

import br.com.handyplan.config.SecurityConfig;
import br.com.handyplan.dto.UsuarioResponse;
import br.com.handyplan.exception.NaoEncontradoException;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MeController {

    private final UsuarioRepository usuarios;

    public MeController(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    @GetMapping("/api/me")
    public UsuarioResponse me(@AuthenticationPrincipal Jwt jwt) {
        return usuarios.findById(SecurityConfig.usuarioId(jwt))
                .map(UsuarioResponse::de)
                .orElseThrow(() -> new NaoEncontradoException("Usuário não encontrado"));
    }
}
