# HandyPlan — Frontend

Interface web do **HandyPlan**, app de organização e planejamento de rotina: tarefas com horário,
local de origem/destino e modo de transporte. (Em breve: "saia às HH:MM", notificações push, PWA e
chat com agente de IA.)

**Stack:** React + TypeScript + Vite · Tailwind CSS · React Router · TanStack Query · Zustand ·
axios · react-hook-form + zod.

## Pré-requisitos

- Node.js 20 ou superior
- Backend do HandyPlan (Spring Boot) rodando em `http://localhost:8080`

## Instalação

```bash
cd frontend
npm install
```

## Configuração do `.env`

Copie o arquivo de exemplo e ajuste se necessário:

```bash
cp .env.example .env
```

| Variável        | Descrição                | Padrão                  |
| --------------- | ------------------------ | ----------------------- |
| `VITE_API_URL`  | URL base da API do backend | `http://localhost:8080` |
| `FRONT_PORTA`   | Porta do Vite (fixa, `strictPort`) | `5173` |

> O backend libera CORS por padrão para `http://localhost:5173` (variável `CORS_ORIGENS`). Se a porta estiver
> ocupada, o Vite falha em vez de trocar de porta; ao mudar `FRONT_PORTA`, ajuste também `CORS_ORIGENS`.

## Executando

```bash
npm run dev        # servidor de desenvolvimento em http://localhost:5173
npm run build      # typecheck + build de produção em dist/
npm run preview    # serve o build localmente
```

## Estrutura

O app é um painel de widgets organizado em guias (barra no topo) com uma barra de status fixa
embaixo (tarefa atual, próxima, progresso do dia e hora), no estilo do Kyra Plan.

```
src/
  pages/       guias: Inicio, Planejamento, Locais, Agente
  widgets/     LinhaDoDia, Calendario, ListaTarefas, Proximos, ProximaSaida, LocaisWidget, Semana, AgenteWidget
  components/  layout (barra de guias + barra de status), Widget, FormTarefa, FormLocal, SeletorDias,
               BadgeTransporte, Logo, MapaTrajeto
  api/         cliente axios e hooks do TanStack Query
  stores/      uiStore (modal de tarefa)
  types/       tipos espelhando o contrato da API
  lib/         datas pt-BR, constantes, erros e useAgora
  sw.ts        service worker (placeholder — TODO Web Push e PWA)
```

## Próximos passos

- PWA com `vite-plugin-pwa` (manifest com `name` e `short_name` "HandyPlan") e Web Push — ver `src/sw.ts`.
- Mostrar "Saia às HH:MM" nos cards com base no tempo de trajeto.
- `MapaTrajeto` com Leaflet + OpenStreetMap.
- Chat com o agente de IA (página "Agente", hoje desativada).

## Observações

- Não há login: a API é aberta e usa um único usuário padrão (`GET /api/me`).
- O status (concluída/cancelada) é da tarefa como um todo: em tarefas recorrentes, concluir uma
  ocorrência marca todas como concluídas (limitação atual da API).
- Ao editar uma ocorrência de tarefa recorrente, a data inicial da série passa a ser a da ocorrência.
