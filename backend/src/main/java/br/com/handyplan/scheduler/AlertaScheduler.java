package br.com.handyplan.scheduler;

import br.com.handyplan.service.AlertaService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Dispara alertas pendentes a cada minuto. Desativado por padrão. */
@Component
@ConditionalOnProperty(name = "handyplan.alertas.scheduler.ativo", havingValue = "true")
public class AlertaScheduler {

    private final AlertaService alertaService;

    public AlertaScheduler(AlertaService alertaService) {
        this.alertaService = alertaService;
    }

    @Scheduled(fixedRate = 60000)
    public void processar() {
        alertaService.enviarPendentes();
    }
}
