package br.com.handyplan.service;

import br.com.handyplan.integration.rotas.RotasClient;
import org.springframework.stereotype.Service;

@Service
public class TrajetoService {

    private final RotasClient rotasClient;

    public TrajetoService(RotasClient rotasClient) {
        this.rotasClient = rotasClient;
    }

    /**
     * Calcula (ou recalcula) o trajeto de uma tarefa do usuário.
     * TODO (Etapa 2): buscar a tarefa do usuário, chamar rotasClient.calcularDuracao com as coordenadas
     *  dos locais, salvar CalculoTrajeto com saidaSugerida = inicio - duracaoTrajeto - folgaMin
     *  e devolver o resultado.
     */
    public void calcularTrajeto(Long usuarioId, Long tarefaId) {
        // TODO Etapa 2
    }
}
