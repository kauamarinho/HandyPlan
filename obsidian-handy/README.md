# Handy para o Obsidian

Plugin do Obsidian que fala com o seu Handy. **Fica só neste projeto**: nada foi enviado ao Obsidian nem ao diretório de
plugins da comunidade. Você instala à mão, no seu cofre, quando quiser.

## O que faz

Três comandos (paleta de comandos, `Ctrl/Cmd + P`):

| Comando | O que acontece |
|---|---|
| **Handy: Inserir as tarefas de hoje** | Escreve as tarefas de hoje como lista de tarefas, no ponto do cursor. |
| **Handy: Enviar a linha atual como tarefa** | Cria uma tarefa no Handy a partir da linha e a reescreve com a marca do Handy. |
| **Handy: Concluir no Handy as tarefas marcadas nesta nota** | Marca como concluídas no Handy as tarefas com a caixa `[x]`. |

### Escrevendo uma tarefa

```
- [ ] Dentista @2026-11-20 15:30 45min
```

Data (`@AAAA-MM-DD`), hora (`HH:mm`) e duração (`45min`, `1h`, `1h30`) são opcionais. Sem data vale hoje; sem hora, a
próxima hora cheia (ou 9h se houver data); sem duração, 60 minutos. Depois de enviada, a linha vira:

```
- [ ] 15:30 Dentista (45 min) <!-- handy:12 -->
```

O comentário `<!-- handy:12 -->` liga a linha à tarefa. Não apague, senão o plugin não sabe qual tarefa concluir.

## Segurança

- O plugin usa um **token de acesso pessoal**, não a sua senha. Ele vale **só para as tarefas**: não lê plugins, mensagens
  do Handy nem outros dados, e não cria outros tokens.
- O token aparece uma vez no Handy e fica guardado **em texto**, no `data.json` do plugin, dentro do seu cofre
  (`.obsidian/plugins/handy-tarefas/`). Se o cofre for sincronizado ou compartilhado, o token vai junto: não ponha essa
  pasta num repositório público. Para cortar o acesso, revogue o token em **Plugins > Obsidian** no Handy.
- Fora do seu computador, use **https** no endereço do Handy.

## Instalar (à mão)

1. Gere um token no Handy: **Plugins > Obsidian > Gerar token** e copie (ele não aparece de novo).
2. Neste diretório: `npm install` e `npm run build`. Isso cria o `main.js`.
3. Copie `main.js` e `manifest.json` para `SEU_COFRE/.obsidian/plugins/handy-tarefas/`.
4. No Obsidian: **Configurações > Plugins da comunidade**, ative o **Handy**.
5. Em **Configurações > Handy**, preencha o endereço (padrão `http://localhost:8080`) e o token.

## Desenvolvimento

```
npm install
npm test        # as funções puras (ler a linha, escrever a tarefa)
npm run build   # confere os tipos e gera o main.js
npm run dev     # recompila ao salvar
```

Código: `src/linhas.ts` (funções puras, testadas), `src/api.ts` (cliente do Handy) e `src/main.ts` (o plugin).
