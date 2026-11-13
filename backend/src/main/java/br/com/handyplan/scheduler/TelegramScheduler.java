package br.com.handyplan.scheduler;

import br.com.handyplan.integration.telegram.TelegramClient;
import br.com.handyplan.service.integracoes.ConversaTelegram;
import br.com.handyplan.service.integracoes.MensagensHandy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Recebe as mensagens do bot por long polling (getUpdates): funciona em localhost, sem URL pública nem webhook.
 * Só existe com TELEGRAM_BOT_TOKEN configurado. Com mais de uma instância, só uma deve rodar o polling.
 */
@Component
@ConditionalOnExpression("!'${handyplan.integracoes.telegram.token:}'.isBlank()")
public class TelegramScheduler {

    private static final Logger log = LoggerFactory.getLogger(TelegramScheduler.class);

    private final TelegramClient telegram;
    private final ConversaTelegram conversa;
    private long proxima = 0;

    public TelegramScheduler(TelegramClient telegram, ConversaTelegram conversa) {
        this.telegram = telegram;
        this.conversa = conversa;
    }

    /** Ao subir: descrição e menu de comandos do bot (idempotente; uma falha aqui não impede o resto). */
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void configurarPerfil() {
        try {
            telegram.configurarPerfil();
        } catch (RuntimeException e) {
            log.warn("Telegram: não foi possível configurar o perfil do bot ({})", TelegramClient.semToken(e.getMessage()));
        }
    }

    @Scheduled(fixedDelay = 1000)
    public void receber() {
        try {
            for (TelegramClient.Mensagem m : telegram.receber(proxima)) {
                // Avança antes de processar: uma mensagem que dá erro não volta para sempre
                proxima = m.updateId() + 1;
                try {
                    conversa.responder(m.chatId(), m.texto()).ifPresent(r -> {
                        // O resumo do dia (/hoje) vai com a capa azul do Handy; as outras respostas, em texto
                        if (MensagensHandy.ehResumo(r)) telegram.enviarComCapa(m.chatId(), r);
                        else telegram.enviar(m.chatId(), r);
                    });
                } catch (RuntimeException e) {
                    log.warn("Telegram: falha ao responder a uma mensagem ({})", TelegramClient.semToken(e.getMessage()));
                }
            }
        } catch (RuntimeException e) {
            log.warn("Telegram: falha ao buscar mensagens ({})", TelegramClient.semToken(e.getMessage()));
        }
    }
}
