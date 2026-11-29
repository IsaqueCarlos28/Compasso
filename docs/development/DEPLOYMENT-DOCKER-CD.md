# Runbook de Docker, Compose e preparação de hospedagem

**Estado de referência:** 28/11/2026, após a integração da PR #69 na `main`.
**Situação:** Docker Backend/Frontend, Compose backend-only/full-stack, Infra CI e Backend CD estão integrados. O Backend CD publica imagens no GHCR por digest após Backend CI bem-sucedida. **Não há deploy hospedado** e a integração funcional real entre Frontend e Backend ainda não foi validada.

Este documento concentra os procedimentos de execução conteinerizada e os requisitos para uma futura hospedagem. A configuração detalhada dos workflows e as evidências de CI/CD ficam em [CI-SETUP.md](CI-SETUP.md). Não manter aqui um histórico de cada fase, tentativa ou execução: PRs, commits e Actions são a fonte dessas evidências.

## 1. Topologia atual

### Backend-only

```text
Navegador / cliente
       |
       | http://localhost:8080
       v
Backend Spring Boot (container)
       |
       v
Supabase PostgreSQL de desenvolvimento (externo)
```

- Usa a imagem Backend publicada no GHCR, identificada por digest.
- Publica a porta `8080` no host.
- Lê as variáveis de runtime de `backend/.env`.
- Não inicia PostgreSQL local, não cria volumes e não executa migrations automaticamente.

### Full-stack local

```text
Navegador
   |
   | http://localhost:8080
   v
Frontend React + Nginx (container)
   |                         |
   | /api/*                  | rotas SPA
   v                         v
Backend Spring Boot       React SPA
   |
   v
Supabase PostgreSQL de desenvolvimento (externo)
```

- O Frontend é construído localmente pelo Docker Compose.
- O Nginx encaminha `/api` e `/api/*` para `backend:8080`, preservando o fluxo de cookies e CSRF.
- O Backend não publica porta no host nesse modo; o Frontend ocupa `localhost:8080`.
- A rede padrão do Compose permite comunicação por DNS entre serviços e saída do Backend para o Supabase. Não usar `internal: true`, pois isso bloquearia a conectividade externa necessária.

## 2. Requisitos e arquivos de configuração

- Docker Engine ativo e acessível.
- Docker Compose **v2.24.4 ou superior**; o override full-stack usa `!reset` para remover a porta publicada pelo Backend.
- JDK 21 e Maven Wrapper são necessários para executar o Backend fora do Docker, não para apenas iniciar os containers.
- Acesso de leitura à imagem GHCR do Backend. Se o pacote exigir autenticação, autentique-se no GHCR antes de executar `pull`.
- Não use dados reais no ambiente de desenvolvimento.

Há dois arquivos de ambiente distintos:

| Arquivo | Finalidade |
|---|---|
| `.env` na raiz | Interpolação do Compose: digest obrigatório da imagem Backend e, opcionalmente, tag de rastreabilidade. Modelo: [`.env.example`](../../.env.example). |
| `backend/.env` | Variáveis de runtime da API: conexão Supabase e configuração de e-mail. Modelo: [`backend/.env.example`](../../backend/.env.example). |

Ambos são locais e não devem ser commitados. O Compose lê `backend/.env` como `env_file`; ele precisa existir em texto simples para o Docker Compose. O fluxo `backend/.env.enc` com `age` é destinado ao script de execução local via Maven e não substitui automaticamente o `env_file` do Compose.

### Referência da imagem Backend

- `BACKEND_IMAGE_DIGEST` é obrigatório e deve ser o digest real publicado pelo Backend CD: `sha256:` seguido de 64 caracteres hexadecimais minúsculos.
- `BACKEND_IMAGE_TAG` é opcional e serve somente para rastreabilidade: `sha-` seguido do SHA de 40 caracteres.
- Não usar `:main`, `:latest`, digests inventados ou tags mutáveis como referência operacional.
- O digest identifica o artefato imutável; a tag `sha-<commit>` identifica o commit de origem.

Obtenha o digest no resumo do job **Backend image published** da execução bem-sucedida do Backend CD correspondente ao SHA desejado. Não copie um digest antigo presumindo que ele representa a versão mais recente.

### Variáveis de runtime do Backend

Preencha `backend/.env` conforme [SETUP.md](../SETUP.md), [README do Backend](../../backend/README.md) e [DATABASE-SETUP.md](../../backend/docs/database/DATABASE-SETUP.md). Em particular:

- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`: conexão JDBC e credenciais de runtime do banco de desenvolvimento.
- `EMAIL_PROVIDER`: `noop` para desenvolvimento/testes sem envio real; `resend` ou `smtp` quando o ambiente precisar enviar e-mails.
- `EMAIL_FROM`: remetente autorizado para Resend/SMTP.
- `RESEND_API_KEY`: secret somente quando `EMAIL_PROVIDER=resend`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`: configuração/credenciais somente quando `EMAIL_PROVIDER=smtp`. Para Gmail, usar senha de aplicativo; nunca a senha normal da conta.
- `APP_PUBLIC_URL`: origem usada nos links de e-mail.
- `CORS_ALLOWED_ORIGINS`: origens explícitas, sem wildcard com credenciais.

O Compose força `PORT=8080` e `FLYWAY_ENABLED=false`. O overlay full-stack também define `APP_PUBLIC_URL=http://localhost:8080`, `CORS_ALLOWED_ORIGINS=http://localhost:8080`, `SERVER_FORWARD_HEADERS_STRATEGY=framework`, `SESSION_COOKIE_SECURE=false` e `SESSION_COOKIE_SAME_SITE=lax` para o cenário local HTTP.

## 3. Executar Backend-only

A partir da raiz do repositório:

1. Crie o arquivo raiz `.env` a partir do modelo, sem sobrescrever um arquivo existente:

```bash
if [ ! -f .env ]; then cp .env.example .env; fi
```

2. Edite `.env` e informe o digest real:

```dotenv
BACKEND_IMAGE_DIGEST=sha256:<digest-real-publicado-pelo-backend-cd>
# Opcional:
BACKEND_IMAGE_TAG=sha-<sha-de-40-caracteres>
```

3. Garanta que `backend/.env` exista e contenha as variáveis reais de runtime:

```bash
if [ ! -f backend/.env ]; then cp backend/.env.example backend/.env; fi
```

4. Valide a referência e a configuração, baixe a imagem e inicie:

```bash
bash scripts/validate-backend-image-ref.sh
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml pull backend
docker compose -f compose.yaml up -d
docker compose -f compose.yaml ps
```

A API fica disponível em `http://localhost:8080`. Verifique readiness em `http://localhost:8080/actuator/health/readiness`. Antes de trocar do modo full-stack para backend-only, encerre o modo anterior usando exatamente os mesmos arquivos Compose e profile utilizados para iniciá-lo, liberando a porta `8080`.

Para acompanhar logs e encerrar:

```bash
docker compose -f compose.yaml logs -f backend
docker compose -f compose.yaml down
```

## 4. Executar Frontend + Backend (full-stack)

Com os arquivos de ambiente preparados e o digest do Backend configurado:

```bash
bash scripts/validate-backend-image-ref.sh
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack config --quiet
docker compose -f compose.yaml -f compose.fullstack.yaml pull backend
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --build
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack ps
```

Acesse `http://localhost:8080`. O endpoint `/healthz` verifica o container Frontend; `/actuator/health/readiness` verifica a prontidão do Backend diretamente quando a porta estiver publicada no modo backend-only. Antes de trocar do modo backend-only para full-stack, encerre o modo anterior com `docker compose -f compose.yaml down` para liberar a porta `8080`.

Para acompanhar logs ou encerrar o modo full-stack:

```bash
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack logs -f
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack down
```

**Interpretação da saúde:** o healthcheck do Frontend pode continuar saudável mesmo quando o Backend estiver indisponível. Um erro `502 Bad Gateway` em `/api/*` indica que o Nginx não conseguiu alcançar o Backend; `/healthz` sozinho não comprova saúde funcional full-stack.

## 5. Atualizar ou reverter a imagem Backend

1. Localize no GitHub Actions a execução bem-sucedida do Backend CD para o SHA que deseja utilizar.
2. Copie o digest do resumo **Backend image published**.
3. Atualize `BACKEND_IMAGE_DIGEST` no `.env` raiz ou no ambiente do shell.
4. Valide, baixe e recrie o serviço:

```bash
bash scripts/validate-backend-image-ref.sh
docker compose -f compose.yaml pull backend
docker compose -f compose.yaml up -d
```

No modo full-stack, use os mesmos arquivos Compose e o profile `fullstack` dos comandos da seção anterior.

Para rollback, restaure o digest anterior conhecido e repita a validação e a recriação. Não tente rollback por `:main` ou `:latest`; use o digest previamente registrado. Preserve o valor anterior antes de atualizar.

## 6. Diagnóstico rápido

| Sintoma | Verificação |
|---|---|
| Compose informa `BACKEND_IMAGE_DIGEST` ausente/inválido | Confira o `.env` raiz ou a variável exportada e execute `bash scripts/validate-backend-image-ref.sh`. |
| Falha ao baixar imagem GHCR | Confira o digest e, se o pacote for privado, autentique-se no GHCR com credencial autorizada. |
| Backend não inicia | Confira `backend/.env`, conectividade/credenciais JDBC e logs com `docker compose logs backend`. |
| Backend unhealthy | Consulte logs e `/actuator/health/readiness`; o healthcheck usa `curl` disponível na imagem Backend publicada. |
| Frontend abre, mas chamadas `/api/*` retornam 502 | Verifique se o serviço Backend está ativo/healthy e se os dois serviços estão no mesmo projeto/rede Compose. |
| `docker compose` rejeita `!reset` | Atualize Docker Compose para v2.24.4 ou superior. |
| Migrations aparecem inesperadamente | Confira a configuração: Compose deve manter `FLYWAY_ENABLED=false`. Não habilite migrations como parte da inicialização normal. |

Para validar somente a estrutura dos arquivos sem iniciar containers:

```bash
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack config --quiet
```

A validação estrutural não comprova conectividade com Supabase, autenticação, persistência ou fluxos de negócio.

## 7. CI e publicação de imagens

Os detalhes dos workflows, triggers, permissões, gates, SHAs e evidências estão em [CI-SETUP.md](CI-SETUP.md).

Resumo operacional:

- Backend CI executa OpenAPI lint e `mvnw verify` com Java 21 e PostgreSQL 17.11 via Testcontainers.
- Frontend CI executa typecheck, lint, Vitest, build e Playwright E2E.
- Infra CI valida workflows, builds Docker sem push e configurações Compose com placeholders seguros.
- Backend CD publica somente a imagem Backend, por tag `sha-<commit>`, após Backend CI bem-sucedida para o mesmo push na `main`; o digest do registry é a referência imutável.
- Não há publicação Frontend no GHCR nesta configuração. Não há gatilho manual de publicação do Backend CD.

## 8. Preparação futura de hospedagem (não executada)

A topologia candidata é Frontend na Vercel, Backend no Render e PostgreSQL em projeto Supabase separado para hospedagem. Isso ainda não é decisão operacional nem autorização para provisionar serviços.

### Backend / Render

- Usar imagem GHCR por digest e confirmar autenticação do registry se o pacote estiver privado.
- Configurar `DB_URL`, `DB_USERNAME` e `DB_PASSWORD` com credenciais de runtime de privilégio mínimo, separadas de qualquer credencial administrativa.
- Manter `FLYWAY_ENABLED=false` no serviço normal. Migrations exigem procedimento separado, revisão e autorização explícita.
- Configurar `EMAIL_PROVIDER=resend` ou `smtp` somente quando o provedor e as credenciais estiverem validados. Resend exige remetente/domínio verificados para envio a destinatários arbitrários; Gmail SMTP exige senha de aplicativo.
- Definir `EMAIL_FROM`, `APP_PUBLIC_URL`, `CORS_ALLOWED_ORIGINS`, `SESSION_COOKIE_SECURE=true`, `SESSION_COOKIE_SAME_SITE=lax` (hipótese esperada para same-origin) e `SERVER_FORWARD_HEADERS_STRATEGY=framework` de acordo com a origem e o proxy reais. Não adotar `SameSite=None` automaticamente.
- Mesmo com proxy same-origin, confirmar se a Vercel encaminha o header `Origin`: se encaminhar, o filtro CORS do Backend ainda poderá validar/rejeitar a origem; incluir a origem canônica necessária em `CORS_ALLOWED_ORIGINS`. Não presumir que o proxy elimina toda necessidade de configuração CORS.
- Manter instância única enquanto sessões e limitadores permanecerem em memória.
- Configurar health/readiness, graceful shutdown e logs sem dados pessoais, tokens ou segredos.

### Frontend / Vercel e proxy same-origin (topologia escolhida: proxy)

- Arquivo no repositorio: `frontend/vercel.json` com rewrites de exemplo usando placeholder `https://REPLACE_WITH_RENDER_BACKEND_URL`. **Antes do deploy**, substitua esse valor pela URL publica HTTPS do backend no Render (mantendo `/api` e `/api/:path*`).
- Comportamento do `vercel.json` atual: reescreve `/api` e `/api/:path*` para o destino configurado; inclui fallback SPA para rotas nao-API sem extensao de arquivo (ajustar se necessario). O navegador chama a mesma origem da Vercel com `VITE_API_BASE_URL=/api/v1`.
- Projeto Vercel: Root Directory `frontend`, Build Command `npm run build`, Output Directory `dist`, Node 22.x (`frontend/.nvmrc`).
- Variavel de build `VITE_API_BASE_URL=/api/v1` (recomendado com proxy). `VITE_*` e publico.
- Cliente envia cookies (`credentials: 'include'`) e `X-XSRF-TOKEN` quando o cookie `XSRF-TOKEN` existir. O proxy deve preservar `Set-Cookie` e headers; validar em ambiente real.
- Se a Vercel encaminhar `Origin` ao Render, o backend ainda aplica CORS por `CORS_ALLOWED_ORIGINS` (origens canonicas). Inclua a origem da Vercel (ex.: `https://seu-app.vercel.app`). Nao assumir que proxy remove a necessidade de CORS.
- Evitar cache de respostas autenticadas/API. Headers de seguranca (ex.: `Referrer-Policy`, `Permissions-Policy`) podem ser ajustados na Vercel com cuidado; CSP Report-Only e HSTS so apos validacao HTTPS.

### Banco hospedado / Supabase

- Definir projeto separado do Supabase Dev; não presumir promoção do banco de desenvolvimento.
- Conferir versão PostgreSQL, schema e estado das migrations antes de qualquer aplicação.
- Separar credenciais de runtime e migration, com privilégio mínimo.
- Não executar SQL, migrations, backup/restore ou operações destrutivas sem procedimento aprovado e autorização explícita.

### Validações obrigatórias antes de considerar a integração funcional

- Login, logout, expiração de sessão e chamadas autenticadas com cookies preservados pelo proxy.
- CSRF em POST/PATCH/DELETE, com cookie `XSRF-TOKEN` e header `X-XSRF-TOKEN`.
- Downloads CSV e preservação de `Content-Disposition` e demais headers de resposta.
- Problem Details, `X-Request-Id` e respostas 401/403/404/5xx atravessando o proxy.
- Confirmar que o Frontend não faz chamadas absolutas diretas ao Render, que o tráfego usa HTTPS e que não há mixed content.
- Testar a conectividade real com o banco, as operações de negócio e o envio de e-mail no ambiente autorizado.

## 9. Limites e autorizações

Esta documentação não autoriza:

- criar ou ativar serviços Render/Vercel;
- publicar ou atualizar serviços hospedados;
- fazer deploy de Backend, Frontend ou sistema integrado;
- comprar domínio ou configurar DNS;
- aplicar migrations ou alterar o Supabase compartilhado;
- executar smoke tests em ambiente hospedado;
- validar envio de e-mail com credenciais reais;
- configurar backup/restore ou executar rollback remoto.

A integração funcional real Frontend–Backend, a implantação hospedada e a prontidão de produção/apresentação continuam pendentes e deverão ser planejadas e autorizadas separadamente.
