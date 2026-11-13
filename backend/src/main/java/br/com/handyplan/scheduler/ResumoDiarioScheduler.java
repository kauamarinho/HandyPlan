package br.com.handyplan.scheduler;

import br.com.handyplan.domain.Integracao;
import br.com.handyplan.domain.TipoIntegracao;
import br.com.handyplan.integration.email.EnviadorEmail;
import br.com.handyplan.integration.telegram.TelegramClient;
import br.com.handyplan.repository.IntegracaoRepository;
import br.com.handyplan.service.TarefaService;
import br.com.handyplan.service.integracoes.MensagensHandy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;

/**
 * Toda manhã (7h, no fuso configurado) manda o resumo do dia a quem ligou o e-mail ou o Telegram.
 * Um envio que falha não impede os outros.
 */
@Component
public class ResumoDiarioScheduler {

    private static final Logger log = LoggerFactory.getLogger(ResumoDiarioScheduler.class);

    private final IntegracaoRepository integracoes;
    private final TarefaService tarefas;
    private final EnviadorEmail email;
    private final TelegramClient telegram;

    public ResumoDiarioScheduler(IntegracaoRepository integracoes, TarefaService tarefas, EnviadorEmail email, TelegramClient telegram) {
        this.integracoes = integracoes;
        this.tarefas = tarefas;
        this.email = email;
        this.telegram = telegram;
    }

    @Scheduled(cron = "${handyplan.integracoes.resumo.cron:0 0 7 * * *}", zone = "${handyplan.integracoes.resumo.fuso:America/Sao_Paulo}")
    public void enviar() {
        if (email.disponivel()) {
            for (Integracao i : integracoes.findByTipoAndAtivoTrue(TipoIntegracao.EMAIL)) {
                if (!i.conectado()) continue;
                tentar(i, () -> {
                    LocalDate dia = LocalDate.now(ZoneId.of(i.getUsuario().getFusoHorario()));
                    email.enviar(i.getDestino(), MensagensHandy.assuntoResumo(dia),
                            MensagensHandy.emailResumo(i.getUsuario().getNome(), dia, tarefas.hoje(i.getUsuario().getId())));
                });
            }
        }
        if (telegram.disponivel()) {
            for (Integracao i : integracoes.findByTipoAndAtivoTrue(TipoIntegracao.TELEGRAM)) {
                if (!i.conectado()) continue;
                tentar(i, () -> telegram.enviarComCapa(i.getChatId(),
                        MensagensHandy.telegramResumo(LocalDate.now(ZoneId.of(i.getUsuario().getFusoHorario())), tarefas.hoje(i.getUsuario().getId()))));
            }
        }
    }

    private static void tentar(Integracao i, Runnable envio) {
        try {
            envio.run();
        } catch (RuntimeException e) {
            log.warn("Resumo diário: falha no {} do usuário {} ({})", i.getTipo(), i.getUsuario().getId(), TelegramClient.semToken(e.getMessage()));
        }
    }
}
