const fs = require('fs')
const B = 'src/main/java/br/com/handyplan/'
function ed(p, f) {
  const s = fs.readFileSync(p, 'utf8')
  const n = f(s)
  if (n === s) console.log('NOCHANGE', p)
  fs.writeFileSync(p, n)
}
const must = (s, a, b) => {
  if (!s.includes(a)) throw new Error('não achei: ' + a.slice(0, 60))
  return s.replace(a, b)
}

// ---- limite de requisições: por IP e global para o Handy ----
ed(B + 'security/LimiteDeRequisicoes.java', (s) => {
  s = must(
    s,
    '    public record Regra(String nome, List<String> caminhos, int maximo, Duration janela, boolean porUsuario) {\n    }',
    `    public record Regra(String nome, List<String> caminhos, int maximo, Duration janela, boolean porUsuario, boolean global) {
        /** Regra por IP ({@code porUsuario} falso) ou por usuário logado. */
        public Regra(String nome, List<String> caminhos, int maximo, Duration janela, boolean porUsuario) {
            this(nome, caminhos, maximo, janela, porUsuario, false);
        }

        /** Um teto único para o servidor inteiro, qualquer que seja o IP ou o usuário. */
        public static Regra global(String nome, List<String> caminhos, int maximo, Duration janela) {
            return new Regra(nome, caminhos, maximo, janela, false, true);
        }
    }`,
  )
  s = must(
    s,
    '            new Regra("agente", List.of("/api/agente/mensagem"), 30, Duration.ofHours(1), true),',
    `            new Regra("agente", List.of("/api/agente/mensagem"), 30, Duration.ofHours(1), true),
            // Visitantes são grátis de criar: sem estes dois, um script com vários visitantes multiplicaria o gasto da Claude API
            new Regra("agente-ip", List.of("/api/agente/mensagem"), 60, Duration.ofHours(1), false),
            Regra.global("agente-dia", List.of("/api/agente/mensagem"), 2000, Duration.ofDays(1)),`,
  )
  s = must(
    s,
    '    private static String chave(HttpServletRequest req, Regra r) {\n',
    '    private static String chave(HttpServletRequest req, Regra r) {\n        if (r.global()) return "global";\n',
  )
  return s
})

// ---- Agente: o id vem do controller, não do contexto de segurança ----
ed(B + 'controller/AgenteController.java', (s) => {
  s = must(s, 'return agente.historico();', 'return agente.historico(atual.id());')
  s = must(s, 'return agente.conversar(req.conteudo());', 'return agente.conversar(atual.id(), req.conteudo());')
  s = must(s, 'agente.limpar();', 'agente.limpar(atual.id());')
  s = must(s, '    private final AgenteService agente;\n\n    public AgenteController(AgenteService agente) {\n        this.agente = agente;\n    }', '    private final AgenteService agente;\n    private final UsuarioAtual atual;\n\n    public AgenteController(AgenteService agente, UsuarioAtual atual) {\n        this.agente = agente;\n        this.atual = atual;\n    }')
  return must(s, 'import br.com.handyplan.service.agente.AgenteService;', 'import br.com.handyplan.security.UsuarioAtual;\nimport br.com.handyplan.service.agente.AgenteService;')
})
ed(B + 'service/agente/AgenteService.java', (s) => {
  s = must(s, 'public List<MensagemAgenteResponse> historico() {\n        return recentes(usuarioAtual.id())', 'public List<MensagemAgenteResponse> historico(Long usuarioId) {\n        return recentes(usuarioId)')
  s = must(s, 'public void limpar() {\n        mensagens.deleteByUsuarioId(usuarioAtual.id());', 'public void limpar(Long usuarioId) {\n        mensagens.deleteByUsuarioId(usuarioId);')
  s = must(s, 'public RespostaAgenteResponse conversar(String conteudo) {\n        Long usuarioId = usuarioAtual.id();\n', 'public RespostaAgenteResponse conversar(Long usuarioId, String conteudo) {\n')
  s = must(s, '    private final UsuarioAtual usuarioAtual;\n', '')
  s = must(s, 'MensagemAgenteRepository mensagens, UsuarioRepository usuarios, UsuarioAtual usuarioAtual,\n                         TarefaService', 'MensagemAgenteRepository mensagens, UsuarioRepository usuarios,\n                         TarefaService')
  s = must(s, '        this.usuarioAtual = usuarioAtual;\n', '')
  s = s.replace('import br.com.handyplan.security.UsuarioAtual;\n', '')
  return s
})

// ---- Google: erro no retorno vai para o log ----
ed(B + 'controller/IntegracaoController.java', (s) => {
  s = must(s, '            } catch (RuntimeException e) {\n                resultado = "erro";', '            } catch (RuntimeException e) {\n                log.warn("Google Agenda: não foi possível concluir a conexão ({})", e.getMessage());\n                resultado = "erro";')
  s = must(s, '    private static final String ESTADO_GOOGLE', '    private static final Logger log = LoggerFactory.getLogger(IntegracaoController.class);\n    private static final String ESTADO_GOOGLE')
  return must(s, 'import jakarta.validation.Valid;', 'import jakarta.validation.Valid;\nimport org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;')
})

// ---- Integrações: sem transação aberta durante chamadas externas, e-mail só para a própria conta, código com prazo ----
ed(B + 'service/integracoes/IntegracaoService.java', (s) => {
  s = must(s, '/** Os plugins de cada usuário: situação, ativar/desativar, conectar e mensagens de teste. */\n@Service\n@Transactional\npublic class', '/**\n * Os plugins de cada usuário: situação, ativar/desativar, conectar e mensagens de teste.\n * Sem transação na classe: e-mail, Telegram e Google são chamadas externas e não devem segurar uma conexão do banco;\n * cada gravação do repositório já é atômica.\n */\n@Service\npublic class')
  s = must(
    s,
    `        Integracao i = obter(usuarioId, tipo);
        if (tipo == TipoIntegracao.EMAIL && req.destino() != null) {
            String destino = req.destino().trim().toLowerCase(Locale.ROOT);
            i.setDestino(destino.isEmpty() ? null : destino);
        }
        i.setAtivo(req.ativo());`,
    `        Integracao i = obter(usuarioId, tipo);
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
            } else {
                i.setDestino(null);
            }
        }
        i.setAtivo(req.ativo());`,
  )
  s = must(s, '        i.setCodigoVinculo(null);\n        i.setGoogleRefreshToken(null);', '        i.setCodigoVinculo(null);\n        i.setCodigoVinculoExpiraEm(null);\n        i.setGoogleRefreshToken(null);')
  s = must(s, '        i.setCodigoVinculo(codigo());\n', '        i.setCodigoVinculo(codigo());\n        i.setCodigoVinculoExpiraEm(OffsetDateTime.now().plus(Integracao.VALIDADE_DO_CODIGO));\n')
  s = must(s, '    public void concluirGoogle(Long usuarioId, String codigo) {\n        Integracao i = obter(usuarioId, TipoIntegracao.GOOGLE);\n        i.setGoogleRefreshToken(google.trocarCodigo(codigo));', '    public void concluirGoogle(Long usuarioId, String codigo) {\n        // A troca do código é uma chamada externa: acontece antes de abrir qualquer gravação\n        String refresh = google.trocarCodigo(codigo);\n        Integracao i = obter(usuarioId, TipoIntegracao.GOOGLE);\n        i.setGoogleRefreshToken(refresh);')
  s = must(s, '    @Transactional(readOnly = true)\n    public List<IntegracaoResponse> listar', '    @Transactional(readOnly = true)\n    public List<IntegracaoResponse> listar')
  s = must(s, 'import java.time.LocalDate;', 'import java.time.LocalDate;\nimport java.time.OffsetDateTime;')
  return s
})
ed(B + 'domain/Integracao.java', (s) => {
  s = must(s, '    @Column(columnDefinition = "TEXT")\n    private String googleRefreshToken;', '    private OffsetDateTime codigoVinculoExpiraEm;\n    /** Cifrado no banco (ver {@link br.com.handyplan.security.CifraDeSegredos}). */\n    @Convert(converter = br.com.handyplan.security.CifraConverter.class)\n    @Column(columnDefinition = "TEXT")\n    private String googleRefreshToken;')
  s = must(s, '    /** Pronto para receber', '    /** Quanto tempo o link "Conectar no Telegram" continua valendo. */\n    public static final java.time.Duration VALIDADE_DO_CODIGO = java.time.Duration.ofMinutes(15);\n\n    /** O código de vínculo existe e ainda não venceu. */\n    public boolean codigoValido() {\n        return codigoVinculo != null && codigoVinculoExpiraEm != null && codigoVinculoExpiraEm.isAfter(OffsetDateTime.now());\n    }\n\n    /** Pronto para receber')
  return s
})
ed(B + 'service/integracoes/ConversaTelegram.java', (s) => {
  s = must(s, 'integracoes.findByCodigoVinculo(codigo).map(i -> vincular(i, chatId))', 'integracoes.findByCodigoVinculo(codigo).filter(Integracao::codigoValido).map(i -> vincular(i, chatId))')
  s = must(s, 'MensagensHandy.telegram("link expirado", "Esse link já foi usado. Gere outro em <b>Plugins</b>, no Handy.")', 'MensagensHandy.telegram("link expirado", "Esse link já foi usado ou venceu. Gere outro em <b>Plugins</b>, no Handy.")')
  s = must(s, '        i.setCodigoVinculo(null);\n        i.setAtivo(true);', '        i.setCodigoVinculo(null);\n        i.setCodigoVinculoExpiraEm(null);\n        i.setAtivo(true);')
  return s
})

// ---- cabeçalhos de segurança ----
ed(B + 'security/SecurityConfig.java', (s) => {
  s = must(
    s,
    '                .headers(h -> h.frameOptions(f -> f.sameOrigin()))',
    `                .headers(h -> h
                        .frameOptions(f -> f.sameOrigin())
                        .contentSecurityPolicy(c -> c.policyDirectives(POLITICA_DE_CONTEUDO))
                        .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .permissionsPolicyHeader(p -> p.policy("camera=(), geolocation=(), payment=(), usb=(), microphone=(self)")))`,
  )
  s = must(
    s,
    '    @Bean\n    SecurityFilterChain filtros(',
    `    /**
     * Só o próprio site pode carregar scripts, fontes, imagens e conexões. Estilos inline são necessários (o React
     * posiciona os widgets por style); o script inicial do index.html fica em arquivo próprio para não precisar de
     * 'unsafe-inline' em scripts. data: e blob: cobrem as imagens que a pessoa envia e a impressão do formulário.
     */
    static final String POLITICA_DE_CONTEUDO = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            + "img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'self'; "
            + "frame-src 'self' about: blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";

    @Bean
    SecurityFilterChain filtros(`,
  )
  return must(s, 'import org.springframework.security.web.context.SecurityContextRepository;', 'import org.springframework.security.web.context.SecurityContextRepository;\nimport org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;')
})

// ---- application.yml ----
ed('src/main/resources/application.yml', (s) => {
  s = must(s, '  alertas:\n    scheduler:\n      ativo: false                   # Etapa 3: ligar quando o AlertaService estiver pronto', '')
  s = must(s, '  limites:\n    ativo: ${LIMITES_ATIVOS:true}', '  # Cifra dos segredos guardados no banco (token do Google): 32 bytes em base64 (openssl rand -base64 32).\n  # Sem a chave, os segredos ficam em texto puro: só aceitável em desenvolvimento.\n  seguranca:\n    chave-cifra: ${HANDYPLAN_CHAVE_CIFRA:}\n  # Contadores de limite, polling do Telegram e resumo diário valem para UMA instância. Com mais de uma, o limite\n  # passa a ser "máximo × instâncias", o polling disputa as mensagens e o resumo sai duplicado.\n  limites:\n    ativo: ${LIMITES_ATIVOS:true}')
  return s.replace(/\n+$/, '\n')
})
