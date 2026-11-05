package br.com.handyplan.controller;

import br.com.handyplan.exception.NaoImplementadoException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TrajetoController {

    /** TODO (Etapa 2): devolver duração do trajeto e saidaSugerida via TrajetoService. */
    @GetMapping("/api/tarefas/{id}/trajeto")
    public void trajeto(@PathVariable Long id) {
        throw new NaoImplementadoException("Cálculo de trajeto ainda não implementado (Etapa 2)");
    }
}
