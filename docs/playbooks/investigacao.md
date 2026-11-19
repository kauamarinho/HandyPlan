# Playbook: investigação

Base: pstack `skills/poteto-mode/playbooks/investigation.md`. Só leitura: o resultado é uma explicação com fontes ou uma recomendação, não uma mudança de código.

1. **Rastrear.** Leia o código da pergunta. Para "por que foi feito assim", leia também `git log`, os PRs e `docs/decisoes.md`. Leitura pesada vai para subagente, que devolve só o resumo.
2. **Checkpoint:** `n/a, investigação só de leitura`.
3. **Escrever.** Visão geral, conceitos-chave, como funciona, onde fica cada coisa (`arquivo:linha`) e armadilhas. Se a pergunta for uma escolha, uma tabela de prós e contras com a recomendação.
4. **Revisar o texto.** Frases curtas, sem enchimento, cada afirmação com fonte ou rótulo (medido, inferido, palpite).

Sem verificador, sem escritor, sem commit. Se a investigação levar a uma mudança, pare e abra uma nova tarefa com o playbook bug, feature ou refactor.

**Resposta:** o resultado da investigação. Se a premissa da pergunta estiver errada, diga.
