package br.com.handyplan.controller;

import br.com.handyplan.config.SecurityConfig;
import br.com.handyplan.dto.LocalRequest;
import br.com.handyplan.dto.LocalResponse;
import br.com.handyplan.service.LocalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/locais")
public class LocalController {

    private final LocalService service;

    public LocalController(LocalService service) {
        this.service = service;
    }

    @GetMapping
    public List<LocalResponse> listar(@AuthenticationPrincipal Jwt jwt) {
        return service.listar(SecurityConfig.usuarioId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LocalResponse criar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody LocalRequest req) {
        return service.criar(SecurityConfig.usuarioId(jwt), req);
    }

    @PutMapping("/{id}")
    public LocalResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                   @Valid @RequestBody LocalRequest req) {
        return service.atualizar(SecurityConfig.usuarioId(jwt), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.excluir(SecurityConfig.usuarioId(jwt), id);
    }
}
