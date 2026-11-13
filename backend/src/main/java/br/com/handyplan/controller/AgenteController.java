package br.com.handyplan.controller;

import br.com.handyplan.dto.MensagemAgenteRequest;
import br.com.handyplan.dto.MensagemAgenteResponse;
import br.com.handyplan.dto.RespostaAgenteResponse;
import br.com.handyplan.security.UsuarioAtual;
import br.com.handyplan.service.agente.AgenteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class AgenteController {

    private final AgenteService agente;
    private final UsuarioAtual atual;

    public AgenteController(AgenteService agente, UsuarioAtual atual) {
        this.agente = agente;
        this.atual = atual;
    }

    @GetMapping("/api/agente/mensagens")
    public List<MensagemAgenteResponse> historico() {
        return agente.historico(atual.id());
    }

    @PostMapping("/api/agente/mensagem")
    public RespostaAgenteResponse mensagem(@Valid @RequestBody MensagemAgenteRequest req) {
        return agente.conversar(atual.id(), req.conteudo());
    }

    @DeleteMapping("/api/agente/mensagens")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void limpar() {
        agente.limpar(atual.id());
    }
}
