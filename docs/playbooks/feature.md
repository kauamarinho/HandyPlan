# Playbook: feature

Base: pstack `skills/poteto-mode/playbooks/feature.md`. Copie os passos para a lista de tarefas sem cortar nenhum. Passo pulado = registre o motivo.

1. **Mapear.** Leia o subsistema afetado (leitura pesada vai para subagente, que devolve só o resumo).
2. **Forma dos dados.** Nomeie o tipo, DTO, tabela ou estado central antes de qualquer lógica. Se cruzar fronteira de função ou módulo, defina a assinatura e quem chama.
3. **Checkpoint de paralelismo.** Quatro itens. Item que não se aplica fica com `n/a: <motivo>`:
   - **Passos que bloqueiam:** o que precisa rodar antes (ex.: migração do `banco-de-dados` antes do `backend`).
   - **Frentes independentes:** arquivos ou camadas que não se tocam e podem ir em paralelo.
   - **Estado compartilhado:** separe os arquivos. Dois escritores nunca editam o mesmo arquivo.
   - **Menor decomposição segura:** se um escritor só for melhor, diga por quê.
4. **Verificador.** `verificador-pre-lancamento`. Só segue com `GO`.
5. **Implementar.** Escritores, cada um no próprio worktree, com arquivos, forma dos dados e critério de pronto. Se houver mais de uma forma válida e a decisão for grande, use a arena (ver `/tarefa`).
6. **Verificar.** Na superfície real (endpoint chamado, tela aberta, teste rodando), não "compila".
7. **Revisão.** `testes`, depois `revisor-de-codigo`, `critico`, `seguranca` (e `ux-acessibilidade` se mexeu em UI) em paralelo. Achados voltam ao escritor.
8. **Fechar.** Commits pequenos e em ordem. `documentacao` atualiza README e `docs/decisoes.md`. `devops` confere a branch.

**Resposta:** o que foi construído, o que foi escolhido e por quê, o checkpoint, as decisões em aberto.
