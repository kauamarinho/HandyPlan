package br.com.handyplan.controller;

import br.com.handyplan.dto.MensagemAgenteRequest;
import br.com.handyplan.exception.NaoImplementadoException;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AgenteController {

    /** TODO (Etapa 4): enviar a mensagem ao LLM com o contexto da rotina e salvar a conversa. */
    @PostMapping("/api/agente/mensagem")
    public void mensagem(@Valid @RequestBody MensagemAgenteRequest req) {
        throw new NaoImplementadoException("Agente de IA ainda não implementado (Etapa 4)");
    }
}
