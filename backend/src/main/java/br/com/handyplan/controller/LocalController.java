package br.com.handyplan.controller;

import br.com.handyplan.dto.LocalRequest;
import br.com.handyplan.dto.LocalResponse;
import br.com.handyplan.service.LocalService;
import br.com.handyplan.security.UsuarioAtual;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/locais")
public class LocalController {

    private final LocalService service;
    private final UsuarioAtual atual;

    public LocalController(LocalService service, UsuarioAtual atual) {
        this.service = service;
        this.atual = atual;
    }

    @GetMapping
    public List<LocalResponse> listar() {
        return service.listar(atual.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LocalResponse criar(@Valid @RequestBody LocalRequest req) {
        return service.criar(atual.id(), req);
    }

    @PutMapping("/{id}")
    public LocalResponse atualizar(@PathVariable Long id, @Valid @RequestBody LocalRequest req) {
        return service.atualizar(atual.id(), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        service.excluir(atual.id(), id);
    }
}
