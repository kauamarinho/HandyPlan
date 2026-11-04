package br.com.handyplan.service;

import org.springframework.stereotype.Service;

@Service
public class AlertaService {

    /**
     * Cria os alertas (LEMBRETE e HORA_DE_SAIR) de uma tarefa.
     * TODO (Etapa 3): gerar alertas a partir da tarefa e do último CalculoTrajeto; recriar quando a tarefa mudar.
     */
    public void agendarAlertas(Long tarefaId) {
        // TODO Etapa 3
    }

    /**
     * Envia os alertas PENDENTES com enviarEm <= agora e marca como ENVIADO.
     * TODO (Etapa 3): buscar via AlertaRepository, enviar Web Push para as InscricaoPush do usuário.
     */
    public void enviarPendentes() {
        // TODO Etapa 3
    }
}
