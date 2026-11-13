package br.com.handyplan.service.integracoes;

import br.com.handyplan.domain.Integracao;
import br.com.handyplan.domain.TipoIntegracao;
import br.com.handyplan.repository.IntegracaoRepository;
import br.com.handyplan.service.TarefaService;
import br.com.handyplan.service.agente.AgenteLocal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;

/**
 * O que o bot responde a cada mensagem. "/start CODIGO" vincula a conversa à conta (o código vem do link gerado no app);
 * "/hoje" mostra o dia; "/sair" desvincula; o resto é entendido pelo agente local (o mesmo do chat sem IA),
 * então "dentista quinta às 15h" vira tarefa, e a tarefa segue para o Google Agenda se o plugin estiver ligado.
 */
@Service
@Transactional
public class ConversaTelegram {

    static final String COMO_CONECTAR = "Para usar o Handy aqui, abra <b>Plugins</b> no app (ao lado do seu perfil) e toque em <b>Conectar no Telegram</b>.";

    private final IntegracaoRepository integracoes;
    private final AgenteLocal agente;
    private final TarefaService tarefas;

    public ConversaTelegram(IntegracaoRepository integracoes, AgenteLocal agente, TarefaService tarefas) {
        this.integracoes = integracoes;
        this.agente = agente;
        this.tarefas = tarefas;
    }

    /** A resposta em HTML do Telegram, ou vazio quando não há o que responder (ex.: figurinha). */
    public Optional<String> responder(long chatId, String texto) {
        String t = texto == null ? "" : texto.trim();
        if (t.isEmpty()) return Optional.empty();

        if (t.startsWith("/start")) {
            String codigo = t.substring("/start".length()).trim();
            if (codigo.isEmpty()) return Optional.of(MensagensHandy.telegram("olá!", COMO_CONECTAR));
            return Optional.of(integracoes.findByCodigoVinculo(codigo).filter(Integracao::codigoValido).map(i -> vincular(i, chatId))
                    .orElse(MensagensHandy.telegram("link expirado", "Esse link já foi usado ou venceu. Gere outro em <b>Plugins</b>, no Handy.")));
        }

        Integracao i = integracoes.findByTipoAndChatId(TipoIntegracao.TELEGRAM, chatId).orElse(null);
        if (i == null) return Optional.of(MensagensHandy.telegram("olá!", COMO_CONECTAR));
        Long usuarioId = i.getUsuario().getId();
        ZoneId fuso = ZoneId.of(i.getUsuario().getFusoHorario());

        if (t.equals("/sair")) {
            i.setChatId(null);
            i.setAtivo(false);
            return Optional.of(MensagensHandy.telegram("até logo", "Desconectei esta conversa do Handy. Para voltar, conecte de novo em <b>Plugins</b>."));
        }
        if (!i.isAtivo()) {
            return Optional.of(MensagensHandy.telegram("plugin desligado", "O Telegram está desativado no Handy. Ative em <b>Plugins</b> para eu voltar a anotar as suas tarefas."));
        }
        if (t.equals("/hoje")) return Optional.of(MensagensHandy.telegramResumo(LocalDate.now(fuso), tarefas.hoje(usuarioId)));

        AgenteLocal.Resultado r = agente.responder(usuarioId, fuso, t);
        return Optional.of(r.agendaAlterada() ? MensagensHandy.telegramAnotado(r.texto()) : MensagensHandy.telegram("Handy", MensagensHandy.escapar(r.texto())));
    }

    private String vincular(Integracao i, long chatId) {
        // Uma conversa só pode estar ligada a uma conta: solta a anterior, se houver
        integracoes.findByTipoAndChatId(TipoIntegracao.TELEGRAM, chatId)
                .filter(outra -> !outra.getId().equals(i.getId()))
                .ifPresent(outra -> outra.setChatId(null));
        i.setChatId(chatId);
        i.setCodigoVinculo(null);
        i.setCodigoVinculoExpiraEm(null);
        i.setAtivo(true);
        String nome = i.getUsuario().getNome();
        String saudacao = nome == null || nome.equals("Visitante") ? "Pronto!" : "Pronto, <b>" + MensagensHandy.escapar(nome.split("\\s+")[0]) + "</b>!";
        return MensagensHandy.telegram("conectado", saudacao
                + " Agora é só me mandar as suas tarefas, como <i>dentista quinta às 15h</i>.\n\n"
                + "/hoje mostra o seu dia · /sair desconecta");
    }
}
