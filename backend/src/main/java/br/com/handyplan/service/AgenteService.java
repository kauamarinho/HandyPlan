package br.com.handyplan.service;

import br.com.handyplan.domain.MensagemAgente;
import br.com.handyplan.domain.PapelMensagem;
import br.com.handyplan.domain.StatusTarefa;
import br.com.handyplan.dto.MensagemAgenteResponse;
import br.com.handyplan.dto.RespostaAgenteResponse;
import br.com.handyplan.dto.StatusRequest;
import br.com.handyplan.dto.TarefaRequest;
import br.com.handyplan.dto.TarefaResponse;
import br.com.handyplan.exception.ApiException;
import br.com.handyplan.repository.MensagemAgenteRepository;
import br.com.handyplan.repository.UsuarioRepository;
import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.errors.AnthropicException;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.errors.RateLimitException;
import com.anthropic.errors.UnauthorizedException;
import com.anthropic.models.messages.CacheControlEphemeral;
import com.anthropic.models.messages.ContentBlock;
import com.anthropic.models.messages.ContentBlockParam;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.MessageParam;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.Tool;
import com.anthropic.models.messages.ToolResultBlockParam;
import com.anthropic.models.messages.ToolUseBlock;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Handy, o agente de planejamento semanal: conversa via Claude API, com ferramentas sobre as tarefas do usuário.
 * Sem chave configurada, usa o {@link AgenteLocal}, que entende comandos de agenda sem IA e não custa nada.
 */
@Service
public class AgenteService {

    private static final String MODELO = "claude-opus-5-5";
    private static final int MAX_RODADAS = 8;
    private static final int LIMITE_CONTEUDO = 4000; // coluna mensagens_agente.conteudo

    private static final String SISTEMA = """
            Você é o Handy, o agente de planejamento semanal do HandyPlan: uma mãozinha simpática que ajuda a pessoa \
            a organizar a semana. Fale em português do Brasil, com calor e objetividade, em poucas frases. \
            Responda em texto corrido simples, sem markdown; use listas curtas com hífen apenas quando ajudarem.

            Use as ferramentas para consultar a agenda real antes de opinar sobre ela; nunca invente tarefas ou horários. \
            Ao montar um plano, respeite os compromissos existentes e sugira horários concretos.

            Crie, reagende ou altere o status de tarefas quando a pessoa pedir diretamente. Se você estiver apenas \
            sugerindo um plano com várias tarefas novas, apresente-o primeiro e crie só depois que ela concordar. \
            Depois de alterar a agenda, confirme em uma frase o que mudou. Você não exclui tarefas: se pedirem, \
            explique que isso é feito na própria tarefa, na tela.

            Todos os horários das ferramentas estão no fuso da pessoa. Em tarefas recorrentes, "inicio" é a primeira \
            ocorrência e "recorrencia" lista os dias (DOM,SEG,TER,QUA,QUI,SEX,SAB); o status vale para a tarefa inteira.""";

    private static final List<Tool> FERRAMENTAS = List.of(
            ferramenta("listar_tarefas",
                    "Lista as tarefas (com ocorrências de recorrentes já expandidas) entre duas datas, inclusive. "
                            + "Use antes de opinar sobre a agenda ou sugerir horários. Intervalo máximo de 366 dias.",
                    Map.of("de", texto("Data inicial, YYYY-MM-DD"), "ate", texto("Data final, YYYY-MM-DD"))),
            ferramenta("criar_tarefa",
                    "Cria uma tarefa na agenda da pessoa. Devolve o id da tarefa criada.",
                    Map.of("titulo", texto("Título curto, até 150 caracteres"),
                            "descricao", textoOuNulo("Detalhes opcionais"),
                            "inicio", texto("Data e hora locais, YYYY-MM-DDTHH:mm"),
                            "duracao_min", inteiro("Duração em minutos, de 1 a 1440"),
                            "recorrencia", textoOuNulo("Dias separados por vírgula (ex.: SEG,QUA,SEX) ou null se ocorre uma vez"))),
            ferramenta("reagendar_tarefa",
                    "Muda o início e a duração de uma tarefa existente, mantendo o restante. Em recorrentes, vale para todas as ocorrências.",
                    Map.of("tarefa_id", inteiro("Id da tarefa, obtido em listar_tarefas"),
                            "inicio", texto("Nova data e hora locais, YYYY-MM-DDTHH:mm"),
                            "duracao_min", inteiro("Nova duração em minutos, de 1 a 1440"))),
            ferramenta("alterar_status",
                    "Marca uma tarefa como PENDENTE, CONCLUIDA ou CANCELADA.",
                    Map.of("tarefa_id", inteiro("Id da tarefa, obtido em listar_tarefas"),
                            "status", Map.of("type", "string", "enum", List.of("PENDENTE", "CONCLUIDA", "CANCELADA"),
                                    "description", "Novo status"))));

    private final AnthropicClient cliente;
    private final MensagemAgenteRepository mensagens;
    private final UsuarioRepository usuarios;
    private final UsuarioAtual usuarioAtual;
    private final TarefaService tarefas;
    private final Validator validador;
    private final AgenteLocal local;

    public AgenteService(@Value("${handyplan.agente.chave:}") String chave,
                         @Value("${handyplan.agente.url-base:}") String urlBase,
                         MensagemAgenteRepository mensagens, UsuarioRepository usuarios, UsuarioAtual usuarioAtual,
                         TarefaService tarefas, Validator validador, AgenteLocal local) {
        this.cliente = chave.isBlank() ? null : criarCliente(chave, urlBase);
        this.mensagens = mensagens;
        this.usuarios = usuarios;
        this.usuarioAtual = usuarioAtual;
        this.tarefas = tarefas;
        this.validador = validador;
        this.local = local;
    }

    private static AnthropicClient criarCliente(String chave, String urlBase) {
        AnthropicOkHttpClient.Builder b = AnthropicOkHttpClient.builder().apiKey(chave).timeout(Duration.ofMinutes(2));
        if (!urlBase.isBlank()) b.baseUrl(urlBase);
        return b.build();
    }

    public List<MensagemAgenteResponse> historico() {
        return recentes(usuarioAtual.id()).stream().map(MensagemAgenteResponse::de).toList();
    }

    @Transactional
    public void limpar() {
        mensagens.deleteByUsuarioId(usuarioAtual.id());
    }

    /** A conversa só é gravada se o agente responder; em caso de erro a pessoa pode reenviar a mesma mensagem. */
    public RespostaAgenteResponse conversar(String conteudo) {
        Long usuarioId = usuarioAtual.id();
        Turno turno = new Turno(usuarioId, ZoneId.of(usuarios.findById(usuarioId).orElseThrow().getFusoHorario()));
        String resposta;
        if (cliente == null) {
            AgenteLocal.Resultado r = local.responder(usuarioId, turno.fuso, conteudo);
            turno.agendaAlterada = r.agendaAlterada();
            resposta = r.texto();
        } else {
            resposta = executar(turno, conteudo, recentes(usuarioId));
        }

        salvar(usuarioId, PapelMensagem.USUARIO, conteudo);
        MensagemAgente salva = salvar(usuarioId, PapelMensagem.AGENTE, resposta);
        // A resposta completa vai para a tela; só o histórico guardado é limitado ao tamanho da coluna.
        return new RespostaAgenteResponse(
                new MensagemAgenteResponse(salva.getId(), salva.getPapel(), resposta, salva.getCriadoEm()),
                turno.agendaAlterada);
    }

    private String executar(Turno turno, String conteudo, List<MensagemAgente> historico) {
        MessageCreateParams.Builder pedido = MessageCreateParams.builder()
                .model(MODELO)
                .maxTokens(16000L)
                .system(SISTEMA)
                .outputConfig(OutputConfig.builder().effort(OutputConfig.Effort.MEDIUM).build())
                .cacheControl(CacheControlEphemeral.builder().build())
                .putAdditionalHeader("anthropic-beta", "server-side-fallback-2026-07-01")
                .putAdditionalBodyProperty("fallbacks", JsonValue.from("default"));
        FERRAMENTAS.forEach(pedido::addTool);

        // A primeira mensagem enviada precisa ser da pessoa, e o histórico cortado pode começar por uma do agente.
        boolean inicio = true;
        for (MensagemAgente m : historico) {
            if (inicio && m.getPapel() != PapelMensagem.USUARIO) continue;
            inicio = false;
            if (m.getPapel() == PapelMensagem.USUARIO) pedido.addUserMessage(m.getConteudo());
            else pedido.addAssistantMessage(m.getConteudo());
        }
        // A data vai na última mensagem, e não no system, para não invalidar o cache do prefixo.
        pedido.addUserMessage("[Agora: " + agora(turno.fuso) + "]\n" + conteudo);

        try {
            for (int rodada = 0; rodada < MAX_RODADAS; rodada++) {
                Message resposta = cliente.messages().create(pedido.build());
                StopReason parada = resposta.stopReason().orElse(StopReason.END_TURN);
                if (StopReason.REFUSAL.equals(parada)) {
                    return "Desculpe, não consigo ajudar com esse pedido. Posso ajudar a organizar a sua semana?";
                }
                List<ToolUseBlock> usos = resposta.content().stream()
                        .flatMap(b -> b.toolUse().stream()).toList();
                if (usos.isEmpty() || !StopReason.TOOL_USE.equals(parada)) {
                    return textoDe(resposta);
                }
                pedido.addMessage(resposta);
                List<ContentBlockParam> resultados = new ArrayList<>();
                for (ToolUseBlock uso : usos) resultados.add(ContentBlockParam.ofToolResult(executarFerramenta(turno, uso)));
                pedido.addMessage(MessageParam.ofUserOfContentBlockParams(resultados));
            }
            return "Essa ficou grande demais para eu resolver de uma vez. Pode me pedir uma parte de cada vez?";
        } catch (UnauthorizedException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "A chave ANTHROPIC_API_KEY foi recusada. Confira a chave no servidor.");
        } catch (RateLimitException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "O Handy está sobrecarregado agora. Tente de novo em instantes.");
        } catch (AnthropicServiceException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "O serviço do Handy respondeu com erro (" + e.statusCode() + "). Tente de novo.");
        } catch (AnthropicException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Não foi possível falar com o serviço do Handy. Tente de novo.");
        }
    }

    private ToolResultBlockParam executarFerramenta(Turno turno, ToolUseBlock uso) {
        ToolResultBlockParam.Builder r = ToolResultBlockParam.builder().toolUseId(uso.id());
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> entrada = uso._input().convert(Map.class);
            return r.content(chamar(turno, uso.name(), entrada)).build();
        } catch (RuntimeException e) {
            // Erros de entrada voltam ao modelo, que pode corrigir os argumentos ou explicar o problema.
            return r.content("Erro: " + e.getMessage()).isError(true).build();
        }
    }

    private String chamar(Turno turno, String nome, Map<String, Object> e) {
        return switch (nome) {
            case "listar_tarefas" -> listar(turno, LocalDate.parse(textoDe(e, "de")), LocalDate.parse(textoDe(e, "ate")));
            case "criar_tarefa" -> criar(turno, e);
            case "reagendar_tarefa" -> {
                TarefaResponse t = tarefas.reagendar(turno.usuarioId, inteiroDe(e, "tarefa_id").longValue(),
                        horario(textoDe(e, "inicio"), turno.fuso), duracao(e));
                turno.agendaAlterada = true;
                yield "Reagendada: " + linha(t);
            }
            case "alterar_status" -> {
                TarefaResponse t = tarefas.alterarStatus(turno.usuarioId, inteiroDe(e, "tarefa_id").longValue(),
                        new StatusRequest(StatusTarefa.valueOf(textoDe(e, "status"))));
                turno.agendaAlterada = true;
                yield "Status alterado: " + linha(t);
            }
            default -> throw new IllegalArgumentException("Ferramenta desconhecida: " + nome);
        };
    }

    private String listar(Turno turno, LocalDate de, LocalDate ate) {
        List<TarefaResponse> lista = tarefas.listar(turno.usuarioId, de, ate);
        if (lista.isEmpty()) return "Nenhuma tarefa nesse período.";
        return lista.stream().map(AgenteService::linha).collect(Collectors.joining("\n"));
    }

    private String criar(Turno turno, Map<String, Object> e) {
        TarefaRequest req = new TarefaRequest(textoDe(e, "titulo"), (String) e.get("descricao"),
                horario(textoDe(e, "inicio"), turno.fuso), inteiroDe(e, "duracao_min"), (String) e.get("recorrencia"),
                null, null, null, 0);
        Set<ConstraintViolation<TarefaRequest>> violacoes = validador.validate(req);
        if (!violacoes.isEmpty()) {
            throw new IllegalArgumentException(violacoes.stream()
                    .map(v -> v.getPropertyPath() + ": " + v.getMessage()).collect(Collectors.joining("; ")));
        }
        TarefaResponse t = tarefas.criar(turno.usuarioId, req);
        turno.agendaAlterada = true;
        return "Criada: " + linha(t);
    }

    private static int duracao(Map<String, Object> e) {
        int d = inteiroDe(e, "duracao_min");
        if (d < 1 || d > 1440) throw new IllegalArgumentException("duracao_min deve estar entre 1 e 1440");
        return d;
    }

    private static OffsetDateTime horario(String local, ZoneId fuso) {
        try {
            return LocalDateTime.parse(local).atZone(fuso).toOffsetDateTime();
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Horário inválido, use YYYY-MM-DDTHH:mm: " + local);
        }
    }

    private static String linha(TarefaResponse t) {
        return "id=" + t.id() + " | " + t.inicio().toLocalDateTime() + " | " + t.duracaoMin() + " min | " + t.titulo()
                + " | " + t.status() + (t.recorrencia() != null ? " | repete " + t.recorrencia() : "");
    }

    private static String textoDe(Message m) {
        String texto = m.content().stream()
                .flatMap((ContentBlock b) -> b.text().stream())
                .map(b -> b.text())
                .collect(Collectors.joining("\n")).trim();
        return texto.isEmpty() ? "Pronto!" : texto;
    }

    private static String textoDe(Map<String, Object> e, String campo) {
        if (e.get(campo) instanceof String s) return s;
        throw new IllegalArgumentException("Campo obrigatório: " + campo);
    }

    private static Integer inteiroDe(Map<String, Object> e, String campo) {
        if (e.get(campo) instanceof Number n) return n.intValue();
        throw new IllegalArgumentException("Campo numérico obrigatório: " + campo);
    }

    private static String agora(ZoneId fuso) {
        return LocalDateTime.now(fuso).format(DateTimeFormatter.ofPattern("EEEE, yyyy-MM-dd HH:mm", Locale.of("pt", "BR")))
                + " (" + fuso + ")";
    }

    private List<MensagemAgente> recentes(Long usuarioId) {
        List<MensagemAgente> lista = new ArrayList<>(mensagens.findTop40ByUsuarioIdOrderByIdDesc(usuarioId));
        Collections.reverse(lista);
        return lista;
    }

    private MensagemAgente salvar(Long usuarioId, PapelMensagem papel, String conteudo) {
        MensagemAgente m = new MensagemAgente();
        m.setUsuario(usuarios.getReferenceById(usuarioId));
        m.setPapel(papel);
        m.setConteudo(conteudo.length() > LIMITE_CONTEUDO ? conteudo.substring(0, LIMITE_CONTEUDO) : conteudo);
        return mensagens.save(m);
    }

    private static final class Turno {
        final Long usuarioId;
        final ZoneId fuso;
        boolean agendaAlterada;

        Turno(Long usuarioId, ZoneId fuso) {
            this.usuarioId = usuarioId;
            this.fuso = fuso;
        }
    }

    // ---- definição das ferramentas ----

    private static Tool ferramenta(String nome, String descricao, Map<String, Object> propriedades) {
        Tool.InputSchema.Properties.Builder p = Tool.InputSchema.Properties.builder();
        propriedades.forEach((k, v) -> p.putAdditionalProperty(k, JsonValue.from(v)));
        return Tool.builder()
                .name(nome)
                .description(descricao)
                .strict(true)
                .inputSchema(Tool.InputSchema.builder()
                        .properties(p.build())
                        .required(List.copyOf(propriedades.keySet()))
                        .putAdditionalProperty("additionalProperties", JsonValue.from(false))
                        .build())
                .build();
    }

    private static Map<String, Object> texto(String d) {
        return Map.of("type", "string", "description", d);
    }

    private static Map<String, Object> textoOuNulo(String d) {
        return Map.of("type", List.of("string", "null"), "description", d);
    }

    private static Map<String, Object> inteiro(String d) {
        return Map.of("type", "integer", "description", d);
    }
}
