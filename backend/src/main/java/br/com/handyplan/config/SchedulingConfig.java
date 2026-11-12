package br.com.handyplan.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Tarefas agendadas (resumo diário, bot do Telegram; os alertas têm a própria chave
 * handyplan.alertas.scheduler.ativo) e tarefas em segundo plano (envio ao Google Agenda).
 */
@Configuration
@EnableScheduling
@EnableAsync
public class SchedulingConfig {
}
