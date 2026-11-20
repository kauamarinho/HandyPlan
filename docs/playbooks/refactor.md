# Playbook: refactor

Base: pstack `skills/poteto-mode/playbooks/refactoring.md`. A estrutura muda, o comportamento não. Copie os passos para a lista de tarefas sem cortar nenhum. Passo pulado = registre o motivo.

Se aparecer bug ou funcionalidade faltando, separe: entregue primeiro o refactor e abra outra tarefa (playbook bug ou feature).

1. **Fixar o comportamento.** `testes` escreve teste de caracterização (ou snapshot) do comportamento atual antes de mover qualquer coisa. Lint e type-check não contam como fixação.
2. **Nomear a estrutura que falta.** O refactor precisa apagar ramificações ou estados inválidos, não criar indireção.
3. **Forma-alvo.** Diga como ficariam módulos, tipos e chamadas se fossem feitos hoje.
4. **Subtrair antes de somar.** Apague código morto, wrappers de um só chamador e validações redundantes primeiro.
5. **Verificador.** `verificador-pre-lancamento`. Só segue com `GO`.
6. **Mover em passos pequenos.** Escritor no próprio worktree. Cada passo mantém o teste do passo 1 verde. Mudou uma API: migre todos os chamadores e apague a antiga na mesma leva, sem camada de compatibilidade.
7. **Provar equivalência.** Rode o teste do passo 1 no código real. Em mudança grande, compare a saída antiga com a nova.
8. **Vale a pena?** Se o diff não deixa o código mais fácil de ler em algum ponto, reverta.
9. **Revisão e fechamento.** `revisor-de-codigo`, `critico` e `seguranca` em paralelo. Commits: primeiro a subtração, depois a nova forma.

**Resposta:** o que mudou de estrutura, o teste que fixou o comportamento, a prova de equivalência, o que ficou e o que foi revertido.
