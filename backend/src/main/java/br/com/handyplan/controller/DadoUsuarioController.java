package br.com.handyplan.controller;

import br.com.handyplan.dto.DadoUsuarioRequest;
import br.com.handyplan.security.UsuarioAtual;
import br.com.handyplan.service.DadoUsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/dados")
public class DadoUsuarioController {

    private final DadoUsuarioService service;
    private final UsuarioAtual atual;

    public DadoUsuarioController(DadoUsuarioService service, UsuarioAtual atual) {
        this.service = service;
        this.atual = atual;
    }

    @GetMapping
    public Map<String, String> listar() {
        return service.listar(atual.id());
    }

    @PutMapping("/{chave}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void gravar(@PathVariable String chave, @Valid @RequestBody DadoUsuarioRequest req) {
        service.gravar(atual.id(), chave, req.valor());
    }

    @DeleteMapping("/{chave}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void apagar(@PathVariable String chave) {
        service.apagar(atual.id(), chave);
    }
}
