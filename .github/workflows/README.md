# Workflows de CI e CD

## Backend CI

O workflow `backend-ci.yml` está ativo para pull requests direcionados à `main` e pushes na `main`, quando houver alterações em:
- `backend/**`
- `docs/api/**`
- `compose.yaml`
- `compose.fullstack.yaml`
- `.github/workflows/backend-ci.yml`
- `.github/workflows/backend-cd.yml`

Ele executa duas verificações independentes:
1. **Contrato OpenAPI:** lint do arquivo oficial `docs/api/openapi.yaml` com Redocly CLI, validando a especificação OpenAPI 3.1.
2. **Backend:** `./mvnw --batch-mode --no-transfer-progress verify`, com Java 21 e PostgreSQL 17.11 para os testes de integração com Testcontainers.

O job de backend usa a imagem PostgreSQL 17.11, alinhada à versão principal adotada no ambiente de desenvolvimento. Os testes automatizados devem usar banco descartável via Testcontainers, nunca o Supabase de desenvolvimento.

## Frontend CI

O workflow `frontend-ci.yml` está ativo para pull requests direcionados à `main` e pushes na `main`, quando houver alterações em:
- `frontend/**`
- `compose.yaml`
- `compose.fullstack.yaml`
- `docs/development/TECH-STACK.md`
- `docs/development/CI-SETUP.md`
- `.ai/PROJECT_CONTEXT.md`
- `.github/workflows/README.md`
- `.github/workflows/frontend-ci.yml`

Ele executa `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test:run`, `npm run build` e `npm run test:e2e` em `frontend/`, com Node.js 22 e Playwright Chromium.

## Infra CI

O workflow `infra-ci.yml` está ativo para pull requests direcionados à `main`, pushes na `main`, e validação manual segura via `workflow_dispatch` (sem publicação de imagens). Em PR/push, dispara quando houver alterações em:
- `backend/**`
- `frontend/**`
- `compose.yaml`
- `compose.fullstack.yaml`
- `.github/workflows/**`

Ele executa validações de infraestrutura sem publicar artefatos:
1. **Lint workflows:** `actionlint` (versão fixada por digest) sobre `.github/workflows/*.yml`, sem credenciais.
2. **Build Docker Backend:** `docker build` do `backend/Dockerfile` (sem push, sem GHCR, sem testes pulados no CI porque o Backend CI executa `./mvnw verify` separadamente; o Dockerfile mantém `-DskipTests` apenas no empacotamento da imagem).
3. **Build Docker Frontend:** `docker build` do `frontend/Dockerfile` (sem push, sem GHCR, sem secrets `VITE_*`).
4. **Validação referência de imagem:** `scripts/validate-backend-image-ref.sh` com placeholders sintáticos seguros (`BACKEND_IMAGE_DIGEST/TAG`).
5. **Validação Compose:** `docker compose config --quiet` para `compose.yaml` e para `compose.yaml + compose.fullstack.yaml --profile fullstack`, usando `backend/.env.example` como placeholder seguro quando `backend/.env` não existe. A validação não inicia containers, não executa migrations e não conecta ao Supabase.

## Backend CD — GHCR

O workflow `backend-cd.yml` constrói e publica a imagem do Backend no GitHub Container Registry (GHCR):
- É acionado após a conclusão do **Backend CI** em um push na `main`, e só publica quando a CI terminou com sucesso (`workflow_run` com `event=push`, `head_branch=main`, `conclusion=success`).
- Faz checkout do SHA exato validado pelo Backend CI (`github.event.workflow_run.head_sha`), garantindo correspondência entre commit validado e artefato publicado.
- Publica **apenas** a tag rastreável `ghcr.io/isaquecarlos28/compasso-backend:sha-<commit>` (identifica o commit de origem). Não publica tag mutável `:main`, eliminando a dependência de atualização de alias mutável no fluxo automático.
- O digest retornado pelo registry (`steps.build-push.outputs.digest`) é o identificador imutável do artefato publicado e é registrado no summary do job.
- **AUD-INF-01:** o gatilho manual `workflow_dispatch` foi removido porque não comprovava sucesso do Backend CI para o mesmo SHA. Não existe caminho manual de publicação nesta fase.
- Não cria tags Git, não executa deploy no Render e não publica imagem Frontend.

## Boas práticas

- Os workflows usam permissões mínimas, Actions fixadas em SHA e concorrência para evitar execuções duplicadas.
- Os checks devem ser analisados no PR antes do merge. A obrigatoriedade por proteção de branch depende de configuração própria no GitHub e não é ativada por este repositório automaticamente.
- PRs não publicam imagens no GHCR. A publicação do Backend ocorre apenas pelo `backend-cd.yml` após Backend CI verde para o mesmo SHA em push para `main`.
- Compose validation requer Docker Compose v2.24.4+ por causa de `!reset` em `compose.fullstack.yaml`; o workflow registra `docker compose version`.
