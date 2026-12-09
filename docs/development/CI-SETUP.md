# CI e publicação do Backend

**Data de atualização:** 09/12/2026. **Branch de referência:** `main`, commit `625a018b90e26c8099dda8fe3cc5171673c23e54`.

**Execuções recentes observadas no GitHub Actions:** Backend CI, Infra CI e Backend CD concluíram com sucesso no SHA `625a018b` em 08/12/2026; Frontend CI concluiu com sucesso no SHA `d2f5cd17` em 08/12/2026. Os commits posteriores ao SHA do Frontend alteraram o Backend, por isso não se exige que a execução de Frontend CI tenha o mesmo SHA para validar o código do Frontend. Consulte [GitHub Actions](../../actions) para execuções e detalhes.

**Publicação:** o MVP está hospedado com Frontend na Vercel e Backend no Render; a topologia e a homologação manual complementar de 01/12/2026 estão descritas no [runbook](DEPLOYMENT-DOCKER-CD.md). CI/CD verde não equivale a monitoramento de produção, disponibilidade contínua ou prontidão comercial.

## Estado atual

- **Backend CI:** implementada em `.github/workflows/backend-ci.yml`; valida OpenAPI e executa `./mvnw --batch-mode --no-transfer-progress verify` com Java 21 e PostgreSQL 17.11 efêmero via Testcontainers. Não usa `-DskipTests`.
- **Frontend CI:** implementada em `.github/workflows/frontend-ci.yml`; executa `npm ci`, typecheck, lint, testes Vitest, build e Playwright E2E.
- **Infra CI (Fase 4, integrada à `main` pela PR #65):** implementada em `.github/workflows/infra-ci.yml`; em PRs/pushes relevantes executa `actionlint` (digest fixado) nos workflows, build Docker do Backend e Frontend sem push/GHCR/secrets, e valida `compose.yaml` e `compose.yaml + compose.fullstack.yaml --profile fullstack` com `docker compose config --quiet` usando placeholders seguros (`backend/.env.example`). Não inicia containers, não executa migrations e não conecta ao Supabase.
- **Backend CD / GHCR:** implementada em `.github/workflows/backend-cd.yml`; publica `ghcr.io/isaquecarlos28/compasso-backend` **apenas** com tag rastreável `sha-<commit>` (sem alias mutável `:main`) após Backend CI bem-sucedida em `workflow_run` de push para `main`, com checkout do `head_sha` validado. O digest do registry é registrado como identificador imutável do artefato. **AUD-INF-01:** `workflow_dispatch` removido por não comprovar CI verde para o mesmo SHA. Não há caminho manual de publicação nesta fase.
- **Docker Backend:** Dockerfile multi-stage integrado na `main`; build validado também pela Infra CI.
- **Docker Frontend:** Dockerfile/nginx implementados na Fase 2 e integrados à `main` pela PR #65; build validado pela Infra CI e tecnicamente/localmente, sem publicação GHCR.
- **Docker Compose:** base backend-only e overlay full-stack da Fase 3 integrados à `main` pela PR #65. Validação estrutural por `config --quiet` coberta pela Infra CI; validações operacionais locais complementares estão registradas em `DEPLOYMENT-DOCKER-CD.md`.
- **Fora do escopo atual destes workflows:** deploy da aplicação na Vercel/Render, publicação do Frontend no GHCR e aplicação de migrations em banco remoto. A hospedagem publicada e sua homologação são documentadas no [runbook](DEPLOYMENT-DOCKER-CD.md); CI/CD verde não executa nem comprova essas operações.

## Evidências de execução

- **PR #65 / Infraestrutura (27/11/2026):** no SHA de PR `82f2bb2501dd7366ffa89ab8a772281b2a88be7f`, [Infra CI run 46030893420](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893420), [Backend CI run 46030893240](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893240) e [Frontend CI run 46030893167](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893167) concluíram com sucesso. A Infra CI validou actionlint, builds Docker Backend/Frontend sem push e Compose base/full-stack.
- **PR #65 após merge:** Backend CD publicou a imagem Backend por digest. O digest e a tag do artefato daquela execução permanecem no resumo do GitHub Actions; não são repetidos aqui para evitar confundir uma versão histórica com a versão atual. Isso comprova a execução inicial do fluxo de publicação de imagem, não monitoramento contínuo. A implantação hospedada da aplicação ocorreu posteriormente e está documentada no runbook e no registro Gate 2.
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

## Operação das imagens e Compose

Os procedimentos para obter o digest publicado, autenticar no GHCR quando necessário, iniciar, atualizar e reverter containers estão em [DEPLOYMENT-DOCKER-CD.md](DEPLOYMENT-DOCKER-CD.md). Este documento não mantém digest fixo de exemplo: use o digest do Backend CD correspondente ao SHA que deseja executar.

## Limitações conhecidas

- A publicação automática do Backend depende do `workflow_run` do Backend CI em push para `main`; a observação completa desse comportamento ocorre no GitHub Actions.
- Não há gatilho manual de publicação no Backend CD (AUD-INF-01). Qualquer reintrodução futura deve comprovar CI verde para o mesmo SHA.
- O Dockerfile do Backend usa `-DskipTests` no empacotamento da imagem; isso é aceitável porque Backend CI executa testes completos separadamente e Infra CI valida o build Docker.
- Compose validation usa placeholders e não prova conectividade com Supabase, migrations ou runtime completo.
- Frontend não é publicado no GHCR nesta fase.
- A obrigatoriedade de checks por proteção de branch depende de configuração no GitHub, não do repositório.
