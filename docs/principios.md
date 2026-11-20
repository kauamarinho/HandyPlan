# Princípios

Leia antes de qualquer trabalho. Fonte: pstack 0.15.43 (`skills/principle-*/SKILL.md`). Ao citar um princípio na resposta, diga qual escolha ele mudou.

1. **laziness-protocol**: faça a menor mudança que resolve o problema. Prefira apagar a acrescentar. Uma decisão fica em um lugar só.
2. **prove-it-works**: antes de dizer "pronto", confira o artefato real (rode a funcionalidade, leia o valor, veja o diff). "Compila" e autorrelato não contam. Se a checagem falhar, desconfie primeiro do método de observação.
3. **fix-root-causes**: reproduza primeiro e corrija no primeiro ponto onde o sistema errou. Um guard só é correção se o estado tratado for legítimo. Corrija o padrão, não só a ocorrência.
4. **guard-the-context-window**: leitura pesada vai para subagente, que devolve só o resumo. Limite arquivos e escopo por fase.
5. **separate-before-serializing-shared-state**: dois agentes nunca escrevem o mesmo arquivo, branch ou chave. Separe primeiro. Só serialize (lock, escritor único, fases) quando um único escritor for uma regra real.
6. **never-block-on-the-human**: em trabalho reversível, faça, mostre e deixe o humano corrigir depois. Pergunte só antes de ação irreversível ou arriscada (lista em `CLAUDE.md`: dependência nova, apagar arquivo, mudar arquitetura, mexer em config/CI/.gitignore, push, PR, merge).
7. **encode-lessons-in-structure**: quando a mesma correção aparecer pela segunda vez, transforme em lint, teste, script ou checagem, não em mais texto.
