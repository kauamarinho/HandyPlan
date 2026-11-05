package br.com.handyplan.controller;

import br.com.handyplan.dto.UsuarioResponse;
import br.com.handyplan.exception.NaoEncontradoException;
import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.service.UsuarioAtual;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MeController {

    private final UsuarioRepository usuarios;
    private final UsuarioAtual atual;

    public MeController(UsuarioRepository usuarios, UsuarioAtual atual) {
        this.usuarios = usuarios;
        this.atual = atual;
    }

    @GetMapping("/api/me")
    public UsuarioResponse me() {
        return usuarios.findById(atual.id())
                .map(UsuarioResponse::de)
                .orElseThrow(() -> new NaoEncontradoException("Usuário não encontrado"));
    }
}
