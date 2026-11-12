package br.com.handyplan.service.integracoes;

import br.com.handyplan.domain.Integracao;
import br.com.handyplan.domain.TipoIntegracao;
import br.com.handyplan.integration.google.GoogleAgendaClient;
import br.com.handyplan.repository.IntegracaoRepository;
import br.com.handyplan.repository.TarefaRepository;
import br.com.handyplan.service.TarefaCriada;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.ZoneId;

/**
 * Cada tarefa nova (do app, do Handy ou do Telegram) vira um evento azul no Google Agenda de quem ligou o plugin.
 * Roda depois do commit e em segundo plano: criar a tarefa nunca espera o Google nem falha por causa dele.
 * Limite atual: só a criação é enviada; editar ou excluir a tarefa no Handy não muda o evento.
 */
@Component
public class GoogleAgendaSync {

    private static final Logger log = LoggerFactory.getLogger(GoogleAgendaSync.class);

    private final IntegracaoRepository integracoes;
    private final TarefaRepository tarefas;
    private final GoogleAgendaClient google;

    public GoogleAgendaSync(IntegracaoRepository integracoes, TarefaRepository tarefas, GoogleAgendaClient google) {
        this.integracoes = integracoes;
        this.tarefas = tarefas;
        this.google = google;
    }

    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void aoCriar(TarefaCriada evento) {
        if (!google.disponivel()) return;
        Integracao i = integracoes.findByUsuarioIdAndTipo(evento.usuarioId(), TipoIntegracao.GOOGLE)
                .filter(x -> x.isAtivo() && x.conectado()).orElse(null);
        if (i == null) return;
        tarefas.findById(evento.tarefaId()).ifPresent(t -> {
            try {
                google.criarEvento(i.getGoogleRefreshToken(), t.getTitulo(), t.getDescricao(), t.getInicio(), t.getDuracaoMin(),
                        t.getRecorrencia(), ZoneId.of(t.getUsuario().getFusoHorario()));
            } catch (RuntimeException e) {
                log.warn("Google Agenda: falha ao criar o evento da tarefa {} ({})", t.getId(), e.getMessage());
            }
        });
    }
}
