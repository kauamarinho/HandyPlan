package br.com.handyplan.controller;

import br.com.handyplan.dto.TokenAcessoRequest;
import br.com.handyplan.dto.TokenAcessoResponse;
import br.com.handyplan.security.UsuarioAtual;
import br.com.handyplan.service.TokenAcessoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Tokens de acesso pessoais. Só pela sessão (navegador): um token não gerencia tokens. */
@RestController
@RequestMapping("/api/tokens")
public class TokenAcessoController {

    private final TokenAcessoService service;
    private final UsuarioAtual atual;

    public TokenAcessoController(TokenAcessoService service, UsuarioAtual atual) {
        this.service = service;
        this.atual = atual;
    }

    @GetMapping
    public List<TokenAcessoResponse> listar() {
        return service.listar(atual.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TokenAcessoResponse criar(@Valid @RequestBody TokenAcessoRequest req) {
        return service.criar(atual.id(), req.nome());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revogar(@PathVariable Long id) {
        service.revogar(atual.id(), id);
    }
}
