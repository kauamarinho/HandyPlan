package br.com.handyplan.service.integracoes;

import br.com.handyplan.domain.Integracao;
import br.com.handyplan.domain.TipoIntegracao;
import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.IntegracaoRequest;
import br.com.handyplan.dto.IntegracaoResponse;
import br.com.handyplan.exception.ApiException;
import br.com.handyplan.exception.NaoEncontradoException;
import br.com.handyplan.exception.RequisicaoInvalidaException;
import br.com.handyplan.integration.email.EnviadorEmail;
import br.com.handyplan.integration.google.GoogleAgendaClient;
import br.com.handyplan.integration.telegram.TelegramClient;
import br.com.handyplan.repository.IntegracaoRepository;
import br.com.handyplan.repository.UsuarioRepository;
import br.com.handyplan.service.TarefaService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Locale;

/**
 * Os plugins de cada usuário: situação, ativar/desativar, conectar e mensagens de teste.
 * Sem transação na classe: e-mail, Telegram e Google são chamadas externas e não devem segurar uma conexão do banco;
 * cada gravação do repositório já é atômica.
 */
@Service
public class IntegracaoService {

    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final IntegracaoRepository integracoes;
    private final UsuarioRepository usuarios;
    private final TarefaService tarefas;
    private final EnviadorEmail email;
    private final TelegramClient telegram;
    private final GoogleAgendaClient google;

    public IntegracaoService(IntegracaoRepository integracoes, UsuarioRepository usuarios, TarefaService tarefas,
                             EnviadorEmail email, TelegramClient telegram, GoogleAgendaClient google) {
        this.integracoes = integracoes;
        this.usuarios = usuarios;
        this.tarefas = tarefas;
        this.email = email;
        this.telegram = telegram;
        this.google = google;
    }

    /** "email", "telegram" ou "google" (o caminho da URL) para o tipo. */
    public static TipoIntegracao tipo(String nome) {
        return Arrays.stream(TipoIntegracao.values())
                .filter(t -> t.name().equalsIgnoreCase(nome))
                .findFirst()
                .orElseThrow(() -> new NaoEncontradoException("Plugin não encontrado: " + nome));
    }

    @Transactional(readOnly = true)
    public List<IntegracaoResponse> listar(Long usuarioId) {
        return Arrays.stream(TipoIntegracao.values())
                .map(t -> resposta(t, integracoes.findByUsuarioIdAndTipo(usuarioId, t).orElse(null)))
                .toList();
    }

    public IntegracaoResponse definir(Long usuarioId, TipoIntegracao tipo, IntegracaoRequest req) {
        Integracao i = obter(usuarioId, tipo);
        if (tipo == TipoIntegracao.EMAIL) {
            // O resumo só vai para o e-mail da própria conta: um destino livre viraria disparador de spam pelo SMTP do servidor
            Usuario u = usuarios.findById(usuarioId).orElseThrow(() -> new NaoEncontradoException("Usuário não encontrado"));
            if (req.ativo()) {
                if (u.isVisitante()) throw new RequisicaoInvalidaException("Crie uma conta para receber o resumo por e-mail");
                String pedido = req.destino() == null ? "" : req.destino().trim().toLowerCase(Locale.ROOT);
                if (!pedido.isEmpty() && !pedido.equals(u.getEmail())) {
                    throw new RequisicaoInvalidaException("O resumo só pode ser enviado para o e-mail da sua conta");
                }
                i.setDestino(u.getEmail());
            }
        }
        i.setAtivo(req.ativo());
        return resposta(tipo, integracoes.save(i));
    }

    /** Desfaz a conexão (conversa do Telegram, conta Google) e desativa o plugin. */
    public IntegracaoResponse desconectar(Long usuarioId, TipoIntegracao tipo) {
        Integracao i = obter(usuarioId, tipo);
        i.setAtivo(false);
        i.setChatId(null);
        i.setCodigoVinculo(null);
        i.setCodigoVinculoExpiraEm(null);
        i.setGoogleRefreshToken(null);
        if (tipo == TipoIntegracao.GOOGLE) i.setDestino(null);
        return resposta(tipo, integracoes.save(i));
    }

    /** Link que abre o bot no Telegram com um código de uso único; o vínculo acontece quando o bot recebe o código. */
    public String vincularTelegram(Long usuarioId) {
        exigir(telegram.disponivel(), "O Telegram");
        Integracao i = obter(usuarioId, TipoIntegracao.TELEGRAM);
        i.setCodigoVinculo(codigo());
        i.setCodigoVinculoExpiraEm(OffsetDateTime.now().plus(Integracao.VALIDADE_DO_CODIGO));
        integracoes.save(i);
        return telegram.linkDeVinculo(i.getCodigoVinculo());
    }

    /** Começa o login no Google: devolve a URL de consentimento e o estado que deve voltar no retorno. */
    public String[] iniciarGoogle() {
        exigir(google.disponivel(), "O Google Agenda");
        String estado = codigo();
        return new String[]{google.urlDeAutorizacao(estado), estado};
    }

    /** Fim do login no Google: guarda o acesso e ativa o plugin. */
    public void concluirGoogle(Long usuarioId, String codigo) {
        // A troca do código é uma chamada externa: acontece antes de abrir qualquer gravação
        String refresh = google.trocarCodigo(codigo);
        Integracao i = obter(usuarioId, TipoIntegracao.GOOGLE);
        i.setGoogleRefreshToken(refresh);
        i.setDestino("Conta Google");
        i.setAtivo(true);
        integracoes.save(i);
    }

    /** Manda agora o que o plugin mandaria: o e-mail de teste, o resumo no Telegram ou um evento de teste. */
    public void testar(Long usuarioId, TipoIntegracao tipo) {
        Integracao i = integracoes.findByUsuarioIdAndTipo(usuarioId, tipo).filter(Integracao::conectado)
                .orElseThrow(() -> new RequisicaoInvalidaException("Conecte o plugin antes de testar"));
        Usuario u = usuarios.findById(usuarioId).orElseThrow();
        try {
            switch (tipo) {
                case EMAIL -> {
                    exigir(email.disponivel(), "O e-mail");
                    email.enviar(i.getDestino(), "Teste do Handy", MensagensHandy.emailTeste(u.getNome()));
                }
                case TELEGRAM -> {
                    exigir(telegram.disponivel(), "O Telegram");
                    ZoneId fuso = ZoneId.of(u.getFusoHorario());
                    telegram.enviarComCapa(i.getChatId(), MensagensHandy.telegramResumo(LocalDate.now(fuso), tarefas.hoje(usuarioId)));
                }
                case GOOGLE -> {
                    exigir(google.disponivel(), "O Google Agenda");
                    ZoneId fuso = ZoneId.of(u.getFusoHorario());
                    var inicio = java.time.ZonedDateTime.now(fuso).plusHours(1).withMinute(0).withSecond(0).withNano(0).toOffsetDateTime();
                    google.criarEvento(i.getGoogleRefreshToken(), "Teste do Handy", "Pode apagar: é só para ver a conexão.", inicio, 30, null, fuso);
                }
            }
        } catch (ApiException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Não foi possível enviar pelo plugin agora. Confira a configuração e tente de novo.");
        }
    }

    // ---------- internos ----------

    private Integracao obter(Long usuarioId, TipoIntegracao tipo) {
        return integracoes.findByUsuarioIdAndTipo(usuarioId, tipo).orElseGet(() -> {
            Integracao nova = new Integracao();
            nova.setUsuario(usuarios.getReferenceById(usuarioId));
            nova.setTipo(tipo);
            return nova;
        });
    }

    private IntegracaoResponse resposta(TipoIntegracao tipo, Integracao i) {
        String falta = switch (tipo) {
            case EMAIL -> email.disponivel() ? null : "SPRING_MAIL_HOST, SPRING_MAIL_USERNAME e SPRING_MAIL_PASSWORD";
            case TELEGRAM -> telegram.disponivel() ? null : "TELEGRAM_BOT_TOKEN e TELEGRAM_BOT_NOME";
            case GOOGLE -> google.disponivel() ? null : "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e GOOGLE_REDIRECT_URI";
        };
        return new IntegracaoResponse(tipo.name().toLowerCase(Locale.ROOT), falta == null, i != null && i.isAtivo(),
                i != null && i.conectado(), i == null ? null : i.getDestino(), falta);
    }

    private static void exigir(boolean disponivel, String plugin) {
        if (!disponivel) throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, plugin + " ainda não foi configurado no servidor");
    }

    private static String codigo() {
        byte[] b = new byte[18];
        ALEATORIO.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }
}
