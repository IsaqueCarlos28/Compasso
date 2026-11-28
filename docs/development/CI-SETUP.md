# Plano de CI/CD

**Data de referência:** 28/11/2026 (pós-merge da PR #69).  
**Branch de referência:** `main`, commit `923711eaa09875ca921b73dde6713667a8994412` (28/11/2026, após PR #69).  
**Histórico de implementação:** `docs/infrastructure-preparation-phases-1-5`; Fases 1–5 integradas à `main` por squash na PR #65. Backend CD executado com sucesso e imagem publicada no GHCR. Não houve deploy hospedado.
**Plano de infraestrutura:** [Docker, Compose, CD e preparação de hospedagem](DEPLOYMENT-DOCKER-CD.md). A execução desta iniciativa está limitada às Fases 1–5 e não inclui deploy hospedado. As evidências operacionais e os limites da preparação de hospedagem estão consolidados em [DEPLOYMENT-DOCKER-CD.md](DEPLOYMENT-DOCKER-CD.md).

## Estado atual

- **Backend CI:** implementada em `.github/workflows/backend-ci.yml`; valida OpenAPI e executa `./mvnw --batch-mode --no-transfer-progress verify` com Java 21 e PostgreSQL 17.11 efêmero via Testcontainers. Não usa `-DskipTests`.
- **Frontend CI:** implementada em `.github/workflows/frontend-ci.yml`; executa `npm ci`, typecheck, lint, testes Vitest, build e Playwright E2E.
- **Infra CI (Fase 4, integrada à `main` pela PR #65):** implementada em `.github/workflows/infra-ci.yml`; em PRs/pushes relevantes executa `actionlint` (digest fixado) nos workflows, build Docker do Backend e Frontend sem push/GHCR/secrets, e valida `compose.yaml` e `compose.yaml + compose.fullstack.yaml --profile fullstack` com `docker compose config --quiet` usando placeholders seguros (`backend/.env.example`). Não inicia containers, não executa migrations e não conecta ao Supabase.
- **Backend CD / GHCR:** implementada em `.github/workflows/backend-cd.yml`; publica `ghcr.io/isaquecarlos28/compasso-backend` **apenas** com tag rastreável `sha-<commit>` (sem alias mutável `:main`) após Backend CI bem-sucedida em `workflow_run` de push para `main`, com checkout do `head_sha` validado. O digest do registry é registrado como identificador imutável do artefato. **AUD-INF-01:** `workflow_dispatch` removido por não comprovar CI verde para o mesmo SHA. Não há caminho manual de publicação nesta fase.
- **Docker Backend:** Dockerfile multi-stage integrado na `main`; build validado também pela Infra CI.
- **Docker Frontend:** Dockerfile/nginx implementados na Fase 2 e integrados à `main` pela PR #65; build validado pela Infra CI e tecnicamente/localmente, sem publicação GHCR.
- **Docker Compose:** base backend-only e overlay full-stack da Fase 3 integrados à `main` pela PR #65. Validação estrutural por `config --quiet` coberta pela Infra CI; validações operacionais locais complementares estão registradas em `DEPLOYMENT-DOCKER-CD.md`.
- **Futuro (fora da Fase 4):** deploy Render/Vercel, publicação Frontend GHCR, migrations remotas e Supabase hospedado permanecem fora de escopo.

## Evidências de execução

- **PR #65 / Infraestrutura (27/11/2026):** no SHA de PR `82f2bb2501dd7366ffa89ab8a772281b2a88be7f`, [Infra CI run 46030893420](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893420), [Backend CI run 46030893240](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893240) e [Frontend CI run 46030893167](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893167) concluíram com sucesso. A Infra CI validou actionlint, builds Docker Backend/Frontend sem push e Compose base/full-stack.
- **PR #65 após merge:** Backend CD publicou a imagem Backend por digest, registrada nesta documentação e no plano de infraestrutura. Isso comprova a execução inicial do fluxo, não monitoramento contínuo nem deploy hospedado.
- **PR #69 (28/11/2026):** Backend CI reportou 527 testes Backend aprovados após a integração do adaptador SMTP. A aprovação da suíte não comprova entrega real de e-mail pelo Gmail.
- Os testes e runs acima são evidências datadas dos SHAs indicados; não substituem a execução da CI para commits posteriores.

## Workflows

| Workflow | Arquivo | Triggers | Validações | Publica artefato |
|---|---|---|---|---|
| Backend CI | `.github/workflows/backend-ci.yml` | PR/push `main`: `backend/**`, `docs/api/**`, `compose.yaml`, `compose.fullstack.yaml`, `backend-ci.yml`, `backend-cd.yml` | Redocly lint OpenAPI; `mvnw verify` (Java 21, PostgreSQL 17.11 Testcontainers) | Não |
| Frontend CI | `.github/workflows/frontend-ci.yml` | PR/push `main`: `frontend/**`, `compose.yaml`, `compose.fullstack.yaml`, docs/workflow frontend específicos | `npm ci`, typecheck, lint, Vitest, build, Playwright E2E | Não |
| Infra CI | `.github/workflows/infra-ci.yml` | PR/push `main` nos paths de infra; `workflow_dispatch` para validação manual segura | actionlint (digest fixado); Docker build backend/frontend (no push); Compose config base+fullstack com placeholders | Não |
| Backend CD | `.github/workflows/backend-cd.yml` | `workflow_run` Backend CI `completed` em `main` (push, success) | Gate por SHA validado; build+push GHCR somente `sha-<commit>` | Sim: `ghcr.io/isaquecarlos28/compasso-backend:sha-<commit>` |

## Gates e rastreabilidade

- **PR:** nenhuma imagem é publicada no GHCR. Docker builds e Compose validation rodam na Infra CI; testes/lints rodam nas CIs específicas.
- **Backend CD:** só executa quando Backend CI conclui com sucesso para um `push` na `main` e publica exatamente `github.event.workflow_run.head_sha`. Publica somente `sha-<commit>`; não publica alias mutável `:main`.
- **SHA/tags/digest:** `sha-<commit>` é a tag rastreável que identifica o commit de origem; imutabilidade efetiva da tag depende de política do registry configurada/comprovada. O digest retornado pelo registry é o identificador imutável do artefato publicado. O artefato publicado deve corresponder ao SHA validado pela CI.
- **Permissões:** `contents: read` por padrão; `packages: write` apenas no job de publicação do Backend CD. Actions fixadas por SHA.
- **Segredos:** nenhum segredo no build Docker/Compose validation; GHCR usa `GITHUB_TOKEN` no CD.

## Comandos locais equivalentes

Executar a partir da raiz do repositório, salvo indicação:

```bash
# Backend CI (a partir de backend/)
cd backend && ./mvnw --batch-mode --no-transfer-progress verify

# Frontend CI (a partir de frontend/)
cd frontend && npm ci && npm run typecheck && npm run lint && npm run test:run && npm run build && npm run test:e2e

# Docker builds (sem push)
docker build -f backend/Dockerfile backend
docker build -f frontend/Dockerfile frontend

# Compose validation (placeholders seguros; não cria .env real com segredos)
if [ ! -f backend/.env ]; then cp backend/.env.example backend/.env; fi  # cria somente se ainda não existir; preserva configuração local
export BACKEND_IMAGE_DIGEST=sha256:0000000000000000000000000000000000000000000000000000000000000000  # placeholder estrutural
export BACKEND_IMAGE_TAG=sha-0000000000000000000000000000000000000000  # opcional, rastreabilidade
bash scripts/validate-backend-image-ref.sh
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack config --quiet
```

## Operação GHCR/Compose (imagem publicada; sem novo deploy nesta documentação)

- **Referência operacional validada:** `ghcr.io/isaquecarlos28/compasso-backend@sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205` (digest imutável da imagem publicada após a PR #65). A tag `sha-0d189b6abd0b6905311b5dfd9cd7aad38c5fda53` é rastreável e identifica o commit de origem.
- **Recuperar digest:** no GitHub Actions, ver o step summary "Backend image published" do job Backend CD; localmente/operacionalmente: `docker buildx imagetools inspect ghcr.io/isaquecarlos28/compasso-backend:sha-<commit>`.
- **Validar referência:** `pwsh -File scripts/validate-backend-image-ref.ps1` ou `bash scripts/validate-backend-image-ref.sh`. Rejeita ausente/vazio/formato inválido/`latest`/`main`.
- **Executar Compose:** definir `BACKEND_IMAGE_DIGEST=sha256:<64hex>` no shell ou `.env` raiz (modelo `.env.example`), validar, depois `docker compose -f compose.yaml up -d` ou overlay full-stack. Sem fallback para `:main`.
- **Atualizar versão:** trocar `BACKEND_IMAGE_DIGEST` pelo novo digest publicado, validar, `docker compose pull backend`, recriar container.
- **Proteção de tag no GHCR:** não configurada/comprovada nesta tarefa; tratar como pendência externa.

## Limitações conhecidas

- A publicação automática do Backend depende do `workflow_run` do Backend CI em push para `main`; a observação completa desse comportamento ocorre no GitHub Actions.
- Não há gatilho manual de publicação no Backend CD (AUD-INF-01). Qualquer reintrodução futura deve comprovar CI verde para o mesmo SHA.
- O Dockerfile do Backend usa `-DskipTests` no empacotamento da imagem; isso é aceitável porque Backend CI executa testes completos separadamente e Infra CI valida o build Docker.
- Compose validation usa placeholders e não prova conectividade com Supabase, migrations ou runtime completo.
- Frontend não é publicado no GHCR nesta fase.
- A obrigatoriedade de checks por proteção de branch depende de configuração no GitHub, não do repositório.
