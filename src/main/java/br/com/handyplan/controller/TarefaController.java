package br.com.handyplan.controller;

import br.com.handyplan.config.SecurityConfig;
import br.com.handyplan.dto.StatusRequest;
import br.com.handyplan.dto.TarefaRequest;
import br.com.handyplan.dto.TarefaResponse;
import br.com.handyplan.service.TarefaService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/tarefas")
public class TarefaController {

    private final TarefaService service;

    public TarefaController(TarefaService service) {
        this.service = service;
    }

    @GetMapping
    public List<TarefaResponse> listar(@AuthenticationPrincipal Jwt jwt,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate) {
        return service.listar(SecurityConfig.usuarioId(jwt), de, ate);
    }

    @GetMapping("/hoje")
    public List<TarefaResponse> hoje(@AuthenticationPrincipal Jwt jwt) {
        return service.hoje(SecurityConfig.usuarioId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TarefaResponse criar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody TarefaRequest req) {
        return service.criar(SecurityConfig.usuarioId(jwt), req);
    }

    @PutMapping("/{id}")
    public TarefaResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                    @Valid @RequestBody TarefaRequest req) {
        return service.atualizar(SecurityConfig.usuarioId(jwt), id, req);
    }

    @PatchMapping("/{id}/status")
    public TarefaResponse alterarStatus(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                        @Valid @RequestBody StatusRequest req) {
        return service.alterarStatus(SecurityConfig.usuarioId(jwt), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.excluir(SecurityConfig.usuarioId(jwt), id);
    }
}
