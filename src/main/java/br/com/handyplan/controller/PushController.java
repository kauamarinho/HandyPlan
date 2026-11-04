package br.com.handyplan.controller;

import br.com.handyplan.dto.InscricaoPushRequest;
import br.com.handyplan.exception.NaoImplementadoException;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PushController {

    /** TODO (Etapa 3): salvar InscricaoPush do usuário atual (UsuarioAtual). */
    @PostMapping("/api/push/inscricao")
    public void inscrever(@Valid @RequestBody InscricaoPushRequest req) {
        throw new NaoImplementadoException("Inscrição push ainda não implementada (Etapa 3)");
    }
}
