# HandyPlan

App de planejamento de rotina com o mascote Handy: back-end, front-end, landing page e plugin do Obsidian. O projeto vai para currículo e LinkedIn.

## Stack
- Servidor: Java 21, Spring Boot 4.1 (Web MVC, Data JPA, Validation, Security, Mail), Maven (`mvnw`), Lombok
- Interface: React 19, TypeScript, Vite, Tailwind 4, React Router, TanStack Query, Zustand, React Hook Form + Zod, Radix UI, Biome
- Banco: PostgreSQL 16, migrações Flyway
- Testes: JUnit e Spring Test no servidor (H2 em modo PostgreSQL, perfil `test`); Vitest + Testing Library (jsdom) na interface
- Entrega: Dockerfile e `docker-compose.yml` (app + PostgreSQL 16); CI em `.github/workflows/ci.yml`

## Caminhos
- Servidor: `backend/`, pacote `br.com.handyplan` (`controller`, `service`, `repository`, `domain`, `dto`, `exception`, `config`, `security`, `integration`, `scheduler`)
- Interface (UI): `frontend/src/` (`components`, `widgets`, `api`, `stores`, `lib`, `types`)
- Landing page: `site/`
- Plugin do Obsidian: `obsidian-handy/`
- Migrações: `backend/src/main/resources/db/migration`, padrão de nome `V<n>__descricao_curta.sql`, uma mudança lógica por migração; nunca editar migração já aplicada
- Testes: `backend/src/test/java/br/com/handyplan/` (`*Test.java`; os de integração usam `TesteIntegracao`); `frontend/src/**/*.test.ts(x)` e `frontend/src/test/setup.ts`
- Decisões: `docs/decisoes.md`

## Comandos de verificação
- Instalar dependências: `npm ci` em `frontend/`, `site/` e `obsidian-handy/` (se `node_modules` não existir)
- Servidor, em `backend/`: `./mvnw -q verify` (roda os testes e aplica as migrações); o CI usa `sh mvnw -B test`
- Interface, em `frontend/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
- Landing page, em `site/`: `npm run build`
- Plugin, em `obsidian-handy/`: `npm test`, `npm run build`
- Auditoria de dependências (CI): `npm audit --audit-level=high --omit=dev` em `frontend/`

## Segurança do projeto
- Segredos só por variável de ambiente, nunca no repositório (`.env` fica fora do git): `DB_SENHA`, `GOOGLE_CLIENT_SECRET`, `HANDYPLAN_CHAVE_CIFRA`, `TELEGRAM_BOT_TOKEN`, `SPRING_MAIL_PASSWORD`
- Itens específicos para revisar: autenticação e login, cookie seguro (`COOKIE_SEGURO`), CORS (`CORS_ORIGENS`), cabeçalhos de segurança, integração com Google e Telegram, chave de cifra
- Docker: usuário não root, senhas padrão e portas expostas

## Pergunte antes de
Adicionar dependência nova, apagar arquivo, mudar arquitetura, mexer em config, CI ou `.gitignore`, migração destrutiva (`DROP`, `TRUNCATE`, remover coluna), push, PR e merge.

## Idioma e commits
- Código e nomes em inglês; textos para o usuário e documentação em português (Brasil)
- Commits em Conventional Commits, em inglês, pequenos, uma mudança lógica por commit
- Na esteira ai-squad, para push, PR e merge, vale o §5 de C:\Users\kauam\.claude\orquestração-agentes.md. Fora dela, push e PR só quando eu pedir; merge é sempre meu.
- Nunca commitar direto em `main`: todo trabalho vai em branch. Uma tarefa por branch, sem misturar duas tarefas, para o diff ficar fácil de revisar e de desfazer

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
