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
