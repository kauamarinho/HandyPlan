# Playbook: bug

Base: pstack `skills/poteto-mode/playbooks/bug-fix.md`. Copie os passos para a lista de tarefas sem cortar nenhum. Passo pulado = registre o motivo.

1. **Reproduzir.** O orquestrador manda o agente `testes` escrever um teste (ou script) que falha mostrando o bug. Sem reprodução, não há correção: instrumente ou force a condição até o bug aparecer.
2. **Achar a causa.** Liste hipóteses e elimine com evidência de execução (logs, valores lidos), não com leitura do código. Pare quando sobrar um mecanismo confirmado (fix-root-causes).
3. **Verificador.** `verificador-pre-lancamento` com o teste vermelho, a causa e os arquivos prováveis. Só segue com `GO`.
4. **Corrigir.** Um escritor (backend, frontend ou banco-de-dados) no próprio worktree, com escopo fechado. Menor mudança que a evidência justifica. "Pode ajudar" não entra.
5. **Verificar.** O teste do passo 1 agora passa, na mesma superfície. "Inconclusivo" não é aprovação.
6. **Commits.** O teste que falha entra num commit antes da correção (`test: ...` e depois `fix: ...`).
7. **Revisão.** `testes`, depois `revisor-de-codigo`, `critico` e `seguranca` em paralelo. Achados voltam ao escritor.
8. **Fechar.** `documentacao` registra a decisão em `docs/decisoes.md`. `devops` deixa os commits prontos na branch.

**Resposta:** o que quebrou, a causa raiz, a correção e a saída do teste vermelho e depois verde, colada sem edição.
