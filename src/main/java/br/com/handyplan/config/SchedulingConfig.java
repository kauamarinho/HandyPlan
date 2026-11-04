package br.com.handyplan.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Só habilita agendamento quando handyplan.alertas.scheduler.ativo=true. */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "handyplan.alertas.scheduler.ativo", havingValue = "true")
public class SchedulingConfig {
}
