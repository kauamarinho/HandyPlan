package br.com.handyplan.controller;

import br.com.handyplan.dto.StatusRequest;
import br.com.handyplan.dto.TarefaRequest;
import br.com.handyplan.dto.TarefaResponse;
import br.com.handyplan.service.TarefaService;
import br.com.handyplan.security.UsuarioAtual;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/tarefas")
public class TarefaController {

    private final TarefaService service;
    private final UsuarioAtual atual;

    public TarefaController(TarefaService service, UsuarioAtual atual) {
        this.service = service;
        this.atual = atual;
    }

    @GetMapping
    public List<TarefaResponse> listar(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate) {
        return service.listar(atual.id(), de, ate);
    }

    @GetMapping("/hoje")
    public List<TarefaResponse> hoje() {
        return service.hoje(atual.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TarefaResponse criar(@Valid @RequestBody TarefaRequest req) {
        return service.criar(atual.id(), req);
    }

    @PutMapping("/{id}")
    public TarefaResponse atualizar(@PathVariable Long id, @Valid @RequestBody TarefaRequest req) {
        return service.atualizar(atual.id(), id, req);
    }

    @PatchMapping("/{id}/status")
    public TarefaResponse alterarStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return service.alterarStatus(atual.id(), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        service.excluir(atual.id(), id);
    }
}
