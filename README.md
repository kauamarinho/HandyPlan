# HandyPlan — Backend

API do HandyPlan, app de organização e planejamento de rotina. O usuário cadastra tarefas e eventos com horário;
cada tarefa pode ter local de origem, local de destino e modo de transporte. Nas próximas etapas o app calculará o
tempo de trajeto e avisará a hora de sair:

```
saidaSugerida = inicio − duracaoTrajeto − folgaMin
```

**Stack:** Java 21, Spring Boot 4.1, Spring Web / Data JPA / Validation, Flyway, Lombok, PostgreSQL.

## Status das etapas

| Etapa | Conteúdo | Situação |
|-------|----------|----------|
| 1 | Locais, tarefas (com recorrência), erros padronizados, CORS | ✅ pronta |
| 2 | Cálculo de trajeto (Google Routes / OpenRouteService) | 🔲 preparada (`RotasClient` + fake, `TrajetoService`) |
| 3 | Alertas e Web Push | 🔲 preparada (`AlertaService`, `AlertaScheduler`) |
| 4 | Agente de IA | 🔲 preparada (endpoint com TODO) |

## Como rodar

### 1. Subir o banco

```bash
docker compose up -d
```

Sobe um PostgreSQL 16 com o banco `handyplan` na porta `5432` (usuário/senha padrão: `handyplan`/`handyplan`).

### 2. Definir as variáveis de ambiente

| Variável | Obrigatória | Padrão | Descrição |
|----------|:-----------:|--------|-----------|
| `DB_URL` | não | `jdbc:postgresql://localhost:5432/handyplan` | URL JDBC |
| `DB_USUARIO` | não | `handyplan` | Usuário do banco |
| `DB_SENHA` | não | `handyplan` | Senha do banco |
| `CORS_ORIGENS` | não | `http://localhost:5173` | Origens liberadas no CORS, separadas por vírgula (espaços ao redor são ignorados). Métodos: GET, POST, PUT, PATCH, DELETE; cabeçalhos: Content-Type e Accept |
| `PORTA` | não | `8080` | Porta da API |
| `DB_PORTA` | não | `5432` | Porta do Postgres (no `docker compose` e na `DB_URL` padrão) |
| `ANTHROPIC_API_KEY` | não | (vazia) | Chave da Claude API para o agente Handy (`/api/agente/*`); sem ela, o chat responde 503 com a instrução |


### 3. Rodar

```bash
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

A API sobe em `http://localhost:8080`. As migrations do Flyway rodam sozinhas na inicialização.

#### Tudo em uma porta só (front + API em `http://localhost:8080`)

O profile `full` compila o front (`frontend/`) e o embute no Spring, sem precisar do Vite:

```bash
./mvnw -Pfull spring-boot:run        # ou: ./mvnw -Pfull package  e  java -jar target/handyplan-backend-0.0.1-SNAPSHOT.jar
```

- O build baixa o Node (v24, em `target/node`) e roda `npm ci` + `npm run build` na primeira vez; não precisa de Node instalado.
- O front usa a mesma origem da API (`frontend/.env.production` com `VITE_API_URL` vazio), então não há CORS nesse modo.
- Rotas do React Router (`/inicio`, `/planejamento`, `/locais`, `/agente`) funcionam ao recarregar: qualquer `GET` que não
  seja `/api/**` nem um arquivo estático devolve o `index.html`. Erros de `/api/**` continuam em JSON.
- Nada disso é commitado: `frontend/dist` e `src/main/resources/static` estão no `.gitignore`.
- Sem o profile (`./mvnw spring-boot:run`), só a API sobe, e o front roda à parte com `npm run dev` (porta 5173, apontando para a 8080).


### Portas e vários ambientes em paralelo

Ambiente principal (padrão): API `8080`, front `5173`, Postgres `5432`.

Para rodar um segundo ambiente ao mesmo tempo (outro agente/worktree), use um bloco de portas próprio. O nome do
projeto do compose vem do nome da pasta, então containers e volumes já ficam separados por worktree.

| | Principal | 2º ambiente |
|---|:---:|:---:|
| API (`PORTA`) | 8080 | 8081 |
| Front (Vite) | 5173 | 5174 |
| Postgres (`DB_PORTA`) | 5432 | 5433 |

```bash
DB_PORTA=5433 docker compose up -d
DB_PORTA=5433 PORTA=8081 CORS_ORIGENS=http://localhost:5174 ./mvnw spring-boot:run
# no front: VITE_API_URL=http://localhost:8081 e Vite na porta 5174
```

`CORS_ORIGENS` precisa listar a origem exata do front daquele ambiente.

### Testes

```bash
./mvnw test
```

Os testes (JUnit 5 + MockMvc) usam H2 em memória no modo PostgreSQL, então **não precisam de Docker**. Cobrem
o CRUD de tarefas e de locais, a expansão de recorrências e os endpoints preparados.

## Convenções

- **Não há login**: a API é aberta e todos os dados pertencem a um único usuário (`UsuarioAtual`). Ele é o primeiro usuário já existente no banco (menor id); se não houver nenhum, é criado o usuário padrão `usuario@handyplan.local`. Se o usuário sumir do banco com a aplicação rodando, ele é buscado/recriado no próximo acesso.
- Datas/horas em ISO-8601 com offset (`2026-11-10T14:00:00-03:00`). Respostas vêm no fuso do usuário
  (padrão `America/Sao_Paulo`).
- Erros seguem sempre o formato:

```json
{
  "status": 400,
  "mensagem": "Dados inválidos",
  "campos": { "titulo": "não deve estar em branco" }
}
```

`campos` só vem preenchido em erros de validação (caso contrário é `{}`).

## Endpoints

### Usuário

#### `GET /api/me` → 200

Devolve o usuário atual (o único usuário da API, veja "Convenções"). Não exige token nem corpo.

```json
{ "id": 1, "nome": "Usuário", "email": "usuario@handyplan.local", "fusoHorario": "America/Sao_Paulo" }
```

`fusoHorario` define o fuso usado em `/api/tarefas/hoje`, na expansão de recorrências e no horário das respostas.
Em um banco que já tinha usuários, `id`, `nome` e `email` serão os do primeiro usuário existente.

### Locais

| Método | Rota | Resposta |
|--------|------|----------|
| GET | `/api/locais` | 200, lista ordenada por apelido |
| POST | `/api/locais` | 201 |
| PUT | `/api/locais/{id}` | 200 |
| DELETE | `/api/locais/{id}` | 204 |

Corpo (POST/PUT). `latitude` (−90 a 90) e `longitude` (−180 a 180) são opcionais:
```json
{ "apelido": "Casa", "endereco": "Rua das Flores, 100 - São Paulo", "latitude": -23.5505, "longitude": -46.6333 }
```
Resposta:
```json
{ "id": 1, "apelido": "Casa", "endereco": "Rua das Flores, 100 - São Paulo", "latitude": -23.5505, "longitude": -46.6333 }
```
Excluir um local não apaga as tarefas que o usam; elas apenas ficam sem aquele local.

### Tarefas

#### `GET /api/tarefas?de=2026-11-02&ate=2026-11-08` → 200

Lista as tarefas no intervalo (datas no fuso do usuário, `ate` inclusivo, máximo de 366 dias), **expandindo as
recorrências**: uma tarefa com `"recorrencia": "SEG,QUA"` gera um item por ocorrência no período, a partir do dia
do primeiro `inicio`, mantendo o mesmo horário local. O `id` é o da tarefa; `inicio` é o horário daquela
ocorrência. Ordenado por horário. `de` e `ate` são obrigatórios (`400` se ausentes, inválidos ou invertidos).

> O `status` é da tarefa como um todo (não de cada ocorrência).

#### `GET /api/tarefas/hoje` → 200

Tarefas de hoje no fuso do usuário, ordenadas por horário (inclui ocorrências de recorrentes).

#### `POST /api/tarefas` → 201 · `PUT /api/tarefas/{id}` → 200

```json
{
  "titulo": "Academia",
  "descricao": "Treino de pernas",
  "inicio": "2026-11-02T07:00:00-03:00",
  "duracaoMin": 60,
  "recorrencia": "SEG,QUA,SEX",
  "localOrigemId": 1,
  "localDestinoId": 2,
  "modoTransporte": "CARRO",
  "folgaMin": 15
}
```

| Campo | Regra |
|-------|-------|
| `titulo` | obrigatório, até 150 caracteres |
| `inicio` | obrigatório, data/hora com offset |
| `duracaoMin` | obrigatório, 1 a 1440 |
| `recorrencia` | opcional; dias entre `DOM,SEG,TER,QUA,QUI,SEX,SAB` separados por vírgula; `null` = tarefa única |
| `localOrigemId` / `localDestinoId` | opcionais; devem existir (senão `404`) |
| `modoTransporte` | opcional: `CARRO`, `TRANSPORTE_PUBLICO`, `A_PE`, `BICICLETA` |
| `folgaMin` | opcional, 0 a 720, padrão `10` |

Resposta:
```json
{
  "id": 7,
  "titulo": "Academia",
  "descricao": "Treino de pernas",
  "inicio": "2026-11-02T07:00:00-03:00",
  "duracaoMin": 60,
  "recorrencia": "SEG,QUA,SEX",
  "localOrigem": { "id": 1, "apelido": "Casa", "endereco": "Rua das Flores, 100", "latitude": -23.5505, "longitude": -46.6333 },
  "localDestino": { "id": 2, "apelido": "Academia", "endereco": "Av. Paulista, 900", "latitude": null, "longitude": null },
  "modoTransporte": "CARRO",
  "folgaMin": 15,
  "status": "PENDENTE",
  "criadoEm": "2026-11-01T20:15:00-03:00"
}
```

#### `PATCH /api/tarefas/{id}/status` → 200

```json
{ "status": "CONCLUIDA" }
```
Valores: `PENDENTE`, `CONCLUIDA`, `CANCELADA`.

#### `DELETE /api/tarefas/{id}` → 204

### Endpoints preparados (respondem `501 Not Implemented`)

Já existem as rotas, com validação do corpo, mas a lógica está marcada com `TODO`:

| Rota | Etapa | Corpo esperado |
|------|:-----:|----------------|
| `GET /api/tarefas/{id}/trajeto` | 2 | — |
| `POST /api/push/inscricao` | 3 | `{ "endpoint": "https://...", "p256dh": "...", "auth": "..." }` |
| `POST /api/agente/mensagem` | 4 | `{ "conteudo": "O que tenho amanhã?" }` |

## Estrutura

```
src/main/java/br/com/handyplan/
├── config/        CORS e agendamento (sem segurança/login)
├── controller/    endpoints REST
├── service/       regras de negócio; UsuarioAtual resolve o usuário único (sem login); TrajetoService e AlertaService ainda com TODO
├── repository/    Spring Data JPA
├── domain/        entidades e enums
├── dto/           records de request/response
├── integration/
│   ├── rotas/     RotasClient + RotasClientFake (sempre 20 min)
│   ├── llm/       reservado (Etapa 4)
│   └── push/      reservado (Etapa 3)
├── scheduler/     AlertaScheduler
└── exception/     erros de negócio e @RestControllerAdvice
src/main/resources/
├── application.yml
└── db/migration/  V1__criar_tabelas.sql, V2__remover_senha.sql
```

### Ligando o scheduler de alertas (Etapa 3)

O `AlertaScheduler` (`@Scheduled(fixedRate = 60000)`) só é criado quando a propriedade
`handyplan.alertas.scheduler.ativo` for `true` (padrão `false` no `application.yml`).

### Trocando o cliente de rotas (Etapa 2)

Crie uma implementação de `RotasClient` (Google Routes API ou OpenRouteService) e remova o `@Component` do
`RotasClientFake` (ou marque a nova como `@Primary`).
