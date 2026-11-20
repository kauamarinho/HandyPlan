# Decisões

Log de decisões no estilo show-me-your-work (pstack). Uma linha por decisão. A evidência é um ponteiro (SHA, `arquivo:linha`, caminho), nunca um parágrafo. Só acrescente linhas; uma decisão errada ganha uma linha nova que a substitui.

| data | fase | decisão | por quê | evidência | resultado |
|---|---|---|---|---|---|
| 2026-11-18 | agentes | adotar o fluxo do pstack 0.15.43 via `/tarefa` | um ponto de entrada com verificador, escritores isolados e crítica | `~/.claude/skills/tarefa/SKILL.md` | ativo |
| 2026-11-18 | agentes | skills do pstack lidas pelo caminho do `SKILL.md`, não pelo campo `skills` | a doc do Claude Code proíbe pré-carregar skills com `disable-model-invocation: true`, e 57 de 58 do pstack são assim | code.claude.com/docs/en/sub-agents, seção "Preload skills into subagents" | ativo |
| 2026-11-18 | agentes | `critico` separado do `revisor-de-codigo` | o crítico só aceita achado provado por execução; o revisor julga regras e estilo, que o interrogate exclui | `pstack/skills/interrogate/SKILL.md` | ativo |
| 2026-11-18 | agentes | `testes` edita só arquivos de teste | o `CLAUDE.md` exige teste antes da correção de bug, e o agente não pode corrigir código de produção | `.claude/agents/testes.md` | aprovado pelo usuário |
| 2026-11-18 | agentes | worktree nativo (`isolation: worktree`); Orca só se pedida na tarefa | não há variável de ambiente documentada que indique sessão dentro da Orca, e o guia da Orca prefere os subagentes próprios | `orca skills get orchestration` (1.4.256) | aprovado pelo usuário |
| 2026-11-18 | agentes | `/tarefa` para no commit local | o `CLAUDE.md` diz que push e PR só acontecem a pedido | resposta do usuário | aprovado pelo usuário |
| 2026-11-18 | agentes | sem `no-comments` nem `comment-sicko` | o `CLAUDE.md` pede comentários curtos em português | `CLAUDE.md`, seção Idioma | ativo |
| 2026-11-18 | agentes | juiz da arena e crítico em outro modelo Claude | não há Codex nem Gemini instalados; a checagem de outro fornecedor não roda | `command -v codex` sem resultado | limitação conhecida |
| 2026-11-18 | agentes | `.claude/` continua fora do git; backup em `.claude/agents.bak-2026-11-18/` | escolha do usuário | `git status` | aprovado pelo usuário |
| 2026-11-20 | orquestrador | quatro pedidos (seta, banco, login, matriz) numa branch só, `feat/ajustes-ui-login-matriz`, com um commit por item | pedido do usuário, abrindo exceção à regra de uma tarefa por branch | resposta do usuário no chat | aprovado pelo usuário |
| 2026-11-20 | playbook | seta, login e matriz seguem `feature.md`; banco segue `investigacao.md` | ajustes de UI e recursos novos; o banco é só leitura | `docs/playbooks/` | ativo |
| 2026-11-20 | orquestrador | trabalho direto na `main`, sem branch; substitui a linha da branch `feat/ajustes-ui-login-matriz` | pedido do usuário, exceção à regra do `CLAUDE.md`; cada commit continua pedindo confirmação | resposta do usuário no chat | aprovado pelo usuário |
| 2026-11-20 | login | remover o limite de tentativas do login em todos os ambientes | escolha do usuário, ciente do risco de força bruta | resposta do usuário no chat | aprovado pelo usuário, risco aceito |
| 2026-11-20 | investigação | relatório do banco: 7 migrações aplicadas, 31 usuários (3 contas, 1 sem senha), 170 tarefas; widgets só no localStorage | consulta só de leitura no Postgres do Docker | `handyplan-postgres-1`, `pg_stat`/`count(*)` | entregue |
| 2026-11-20 | design | todos os widgets vão para o banco, numa tabela genérica com JSON por widget e por usuário | escolha do usuário ("todos"); a tabela genérica evita uma migração por widget novo | resposta do usuário no chat | aprovado pelo usuário |
| 2026-11-20 | login | erro de login específico por campo: "Senha incorreta" e "Não existe conta com esse e-mail" | escolha do usuário; o cadastro já revela quais e-mails têm conta | `AuthService.java:50` | aprovado pelo usuário |
| 2026-11-20 | verificador | GO para os itens A–E (seta, login, matriz, dados no banco, sync) | critérios falsificáveis, escopo sem sobreposição, riscos já aprovados | resposta do verificador-pre-lancamento | GO |
| 2026-11-20 | design | painel da Matriz e todos os modais via `createPortal` no `body` | o `zoom`/`transform` do Painel prendia o `fixed` ao widget; visto no navegador | `Modal.tsx`, conferência no Chrome | ativo |
| 2026-11-20 | revisão ux | seta continua só com Delete; no toque não há como apagar | escolha do usuário após o achado de acessibilidade | resposta do usuário no chat | aceito pelo usuário |
| 2026-11-20 | revisão segurança | login ganha espera progressiva por conta após 5 senhas erradas; mensagens seguem específicas | mitiga força bruta sem limite por IP | achado Alto da segurança, resposta do usuário | aprovado pelo usuário |
| 2026-11-20 | revisão segurança | `/api/dados` ganha cota total por conta e limite de gravações | visitante podia gravar ~200 MB e o GET carregava tudo na memória | achado Alto da segurança | agir |
| 2026-11-20 | revisão crítico | dado de antes do login não pode ser apagado quando o servidor já tem a chave; restaurar cópia descarta valor em memória | perda de dado provada por teste temporário | `scratchpad/zzatk.test.ts` T1 e T2 | agir |
| 2026-11-20 | revisão rodada 2 | descartar "voltar o X da seta" e "voltar mensagem única no login" | decisões do usuário já registradas | linhas anteriores deste log | descartado |
| 2026-11-20 | revisão rodada 2 | sobram achados após 2 rodadas: corrida na cota de `/api/dados` (8 PUTs paralelos gravaram 32M de 10M), visitantes em massa, 409 tratado como definitivo no front, GET inicial falho sobrescreve o servidor, espera do login trava o dono | provados por execução pelo crítico | `scratchpad/r2/ZzAtkTest.java`, `scratchpad/r2/zzatk2.test.ts` | levado ao usuário |
| 2026-11-20 | revisão rodada 3 | terceira rodada de correções: 409 temporário, sem envio/adoção antes do GET, trava por conta na gravação, teto global de visitantes, limite no GET | escolha do usuário ("corrigir tudo") | resposta do usuário no chat | aprovado pelo usuário |
| 2026-11-20 | login | espera por conta+IP com contagem atômica, em vez de "senha certa sempre entra" | a opção escolhida deixaria força bruta ignorar o 429 e entrar ao acertar; conta+IP impede travar o dono a partir de outro IP | crítico rodada 2, caso donoTravado | ativo, usuário avisado |
| 2026-11-20 | design | coluna `valor` de `dados_usuario` como `TEXT`, não `JSONB` | o H2 dos testes em modo PostgreSQL não cobre `JSONB`; o servidor não consulta dentro do JSON | `V8__dados_usuario.sql:5` | ativo |
| 2026-11-20 | segurança | gravar em `/api/dados` trava a linha do usuário (`PESSIMISTIC_WRITE`) | evita que PUTs paralelos furem a cota da conta | `UsuarioRepository.java:17` | ativo |
| 2026-11-20 | segurança | visitantes: teto global de 500M de caracteres, não limite diário | não exige job de reset e limita o disco total que visitantes ocupam | `DadoUsuarioService.java:28` | ativo |
| 2026-11-20 | front | gravações pendentes ficam em `pendentes-handyplan:u<id>` no `localStorage` | a pendência sobrevive a recarga e não vaza entre contas no mesmo navegador | `armazenamentoUsuario.ts:54` | ativo |
