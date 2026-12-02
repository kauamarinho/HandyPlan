# Deploy: Vercel (interface e landing page) + Render (servidor e banco)

Ordem: **1) banco → 2) servidor → 3) interface → 4) voltar ao servidor para fechar o CORS → 5) landing page**.

Como as peças conversam: o navegador só fala com a Vercel. A Vercel repassa tudo que começa com `/api` para o servidor na Render (*rewrite*). Para o navegador, interface e API ficam no **mesmo site**, então o cookie de login funciona (um cookie entre `vercel.app` e `onrender.com` seria bloqueado como "de terceiros").

Antes de começar: o código precisa estar no GitHub (a Vercel e a Render puxam de lá) e `main` com tudo que você quer publicar.

---

## 1. Banco de dados (Render PostgreSQL)

1. [dashboard.render.com](https://dashboard.render.com) → **New +** → **PostgreSQL**.
2. Nome `handyplan-db`, região a mais perto de você (ex.: Ohio ou São Paulo se houver), versão **16**, plano **Free**.
   - O plano gratuito do Postgres da Render **expira depois de ~30 dias** (confira a regra atual na página de preços). Para uso de verdade, escolha um plano pago ou use outro Postgres gratuito (Neon, Supabase) e só troque as variáveis `DB_*` abaixo.
3. **Create Database**. Quando ficar *Available*, abra a página dele e anote, na seção **Connections** (use os dados **Internal**, porque o servidor também fica na Render):
   - `Hostname`, `Port` (5432), `Database`, `Username`, `Password`.

> O servidor usa JDBC, não a URL `postgres://...` pronta. Você vai montar assim:
> `DB_URL = jdbc:postgresql://<Hostname>:5432/<Database>`

As migrações do Flyway rodam sozinhas na primeira subida do servidor.

## 2. Servidor (Render Web Service)

1. **New +** → **Web Service** → conecte o GitHub e escolha o repositório `HandyPlan`.
2. Preencha:
   - **Language/Runtime:** `Docker`
   - **Branch:** `main`
   - **Root Directory:** deixe vazio (o `Dockerfile` está na raiz)
   - **Dockerfile Path:** `./Dockerfile`
   - **Region:** a mesma do banco
   - **Instance Type:** Free (veja a observação no fim)
3. Em **Environment Variables**, adicione:

| Variável | Valor |
|---|---|
| `PORTA` | `10000` (a Render espera essa porta por padrão) |
| `DB_URL` | `jdbc:postgresql://<Hostname>:5432/<Database>` |
| `DB_USUARIO` | o `Username` do banco |
| `DB_SENHA` | o `Password` do banco |
| `COOKIE_SEGURO` | `true` |
| `HANDYPLAN_CHAVE_CIFRA` | saída de `openssl rand -base64 32` |
| `HANDYPLAN_CHAVE_LOGIN` | **outra** saída de `openssl rand -base64 32` (mantém o login por 30 dias mesmo quando o servidor reinicia) |
| `CORS_ORIGENS` | por enquanto `https://localhost` (você troca no passo 4) |
| `APP_URL` | por enquanto `https://localhost` (você troca no passo 4) |

   No Windows, sem `openssl`, gere cada chave no PowerShell:
   ```powershell
   [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
   ```
   Guarde as chaves num gerenciador de senhas. **Nunca** as coloque no repositório. Se perder `HANDYPLAN_CHAVE_CIFRA`, os tokens de plugin já salvos no banco deixam de abrir.

   Só se for usar os plugins: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_NOME`, `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `MAIL_REMETENTE`.

4. **Create Web Service**. O primeiro build demora (compila o Java e o front dentro da imagem). Acompanhe em **Logs** até aparecer `Started HandyPlanApplication`.
5. Copie a URL pública, algo como `https://handyplan-xxxx.onrender.com`. Teste abrindo `https://handyplan-xxxx.onrender.com/api/me`: deve responder `401` com JSON, isso significa que o servidor está de pé.

## 3. Interface (Vercel)

1. Crie o arquivo `frontend/vercel.json` com o endereço do seu servidor (troque `handyplan-xxxx`):

   ```json
   {
     "rewrites": [
       { "source": "/api/:path*", "destination": "https://handyplan-xxxx.onrender.com/api/:path*" },
       { "source": "/((?!api/).*)", "destination": "/index.html" }
     ]
   }
   ```
   A primeira regra manda a API para a Render; a segunda faz o React Router funcionar ao recarregar uma rota como `/financas`.

2. Faça commit e push desse arquivo (numa branch, e abra o PR como de costume).
3. [vercel.com/new](https://vercel.com/new) → importe o repositório `HandyPlan`.
4. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (detecta sozinho)
   - **Build Command:** `npm run build` · **Output Directory:** `dist`
   - **Environment Variables:** `VITE_API_URL` = `/` (assim o front chama o mesmo domínio e o *rewrite* leva até a Render)
5. **Deploy**. Anote a URL final, ex.: `https://handyplan.vercel.app`.

## 4. Fechar o CORS e o retorno do Google no servidor

Na Render, abra o serviço → **Environment** e troque:

- `CORS_ORIGENS` = `https://handyplan.vercel.app` (a URL exata da Vercel, sem barra no final)
- `APP_URL` = `https://handyplan.vercel.app`
- Se usar o Google: `GOOGLE_REDIRECT_URI` = `https://handyplan.vercel.app/api/integracoes/google/retorno` e cadastre **a mesma URL** em *Authorized redirect URIs* no Google Cloud Console.

Salve: a Render reinicia o serviço sozinha. Abra a URL da Vercel, crie uma conta, feche e abra a aba de novo: você continua logado.

## 5. Landing page (`site/`), opcional

Um segundo projeto na Vercel, do mesmo repositório:

- **Root Directory:** `site`
- **Environment Variables:** `VITE_APP_URL` = `https://handyplan.vercel.app` (para onde os botões da landing page levam)

---

## Observações

- **Plano gratuito da Render dorme** após ~15 min sem acesso; a primeira requisição depois disso demora de 30 s a 1 min. Enquanto dorme, o resumo diário e o Telegram também não rodam. Para uso contínuo, use um plano pago ou um *ping* a cada 10 min na página inicial do servidor (ex.: UptimeRobot).
- O servidor guarda a sessão na memória, mas o cookie "lembrar de mim" (30 dias) refaz o login quando ele dorme ou reinicia, desde que `HANDYPLAN_CHAVE_LOGIN` esteja definida.
- **Só uma instância** do servidor (limites, polling do Telegram e resumo diário valem por instância).
- Domínio próprio: Vercel → **Settings → Domains**. Depois atualize `CORS_ORIGENS`, `APP_URL` e `GOOGLE_REDIRECT_URI` para o domínio novo.
- Para reimplantar: um push na `main` publica a Vercel e a Render sozinhas.
- Se der `403 Invalid CORS request` ao entrar, o `CORS_ORIGENS` não é exatamente a URL da Vercel.
