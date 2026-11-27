# Plano de CI/CD

**Data de referência:** 26/11/2026.  
**Plano de infraestrutura:** [Docker, Compose, CD e preparação de hospedagem](DEPLOYMENT-DOCKER-CD.md). A execução desta iniciativa está limitada às Fases 1–5 e não inclui deploy hospedado. A auditoria crítica do plano está em [INFRASTRUCTURE-PLAN-AUDIT.md](INFRASTRUCTURE-PLAN-AUDIT.md).

## Estado integrado

- **Backend CI:** implementada em `.github/workflows/backend-ci.yml`; valida OpenAPI e executa `./mvnw --batch-mode --no-transfer-progress verify` com PostgreSQL 17.11 efêmero via Testcontainers.
- **Frontend CI:** implementada em `.github/workflows/frontend-ci.yml`; executa `npm ci`, typecheck, lint, testes Vitest, build e Playwright E2E.
- **Backend Docker:** Dockerfile multi-stage integrado pela PR #50 e validado em execução local.
- **Backend CD / GHCR:** implementada pela PR #52 em `.github/workflows/backend-cd.yml`; publica `ghcr.io/isaquecarlos28/compasso-backend` com tag `sha-<commit>` e alias `:main`, após Backend CI bem-sucedida em push para `main`. Há também acionamento manual restrito à branch `main`.
- **Docker Compose inicial:** integrado pela PR #54; Backend + Supabase externo, sem Frontend, PostgreSQL local ou migrations automáticas. Validação local concluída e registrada em `docs/development/IMPLEMENTATION-STATUS.md`.
- **Preparação do Backend para Render:** PR #64; cookies configuráveis, forwarded headers e graceful shutdown preparados no código. Não representa serviço Render criado ou deploy executado.
- **Frontend Docker, Compose full-stack e preparação completa Vercel/Render:** pendentes e planejados nas Fases 2–5 de `DEPLOYMENT-DOCKER-CD.md`.
- **Deploy hospedado:** fora do escopo atual; exige iniciativa e autorização explícitas posteriores.

## Backend — `backend-ci.yml`

O workflow possui duas verificações independentes:

1. **Validate OpenAPI contract:** `npx --yes @redocly/cli@1.34.5 lint docs/api/openapi.yaml`.
2. **Build and test backend (PostgreSQL 17.11):** Java 21 (Temurin), Maven Wrapper, `./mvnw --batch-mode --no-transfer-progress verify` em `backend`, com `POSTGRES_TEST_IMAGE=postgres:17.11-alpine`.

Características:
- Pull Requests para `main` e pushes para `main`, com filtros de caminho declarados no workflow.
- Não acessa Supabase compartilhado e não executa migrations em banco compartilhado.
- Permissões mínimas de leitura (`contents: read`) e concorrência por referência.
- PostgreSQL 17.11 efêmero; não declarar outras versões como verificadas sem matriz específica.

## Frontend — `frontend-ci.yml`

O workflow utiliza:
- Node.js 22 pela versão fixada em `frontend/.nvmrc`.
- npm 10.x e `frontend/package-lock.json`.
- `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test:run`, `npm run build`.
- Instalação do Chromium via Playwright e `npm run test:e2e`.
- Permissões de leitura e Actions de terceiros fixadas em SHA.

## Backend CD — `backend-cd.yml`

- Gatilho automático por conclusão de Backend CI em push para `main), somente quando o resultado é `success`.
- Faz checkout do SHA exato validado pelo evento `workflow_run`.
- Publica no GHCR com `GITHUB_TOKEN` e permissão `packages: write`.
- Tags: `sha-<commit>` (identificação imutável) e `:main` (alias mutável).
- Gatilho manual restrito à branch `main`; **atenção:** no estado auditado, esse caminho não exige Backend CI verde para o mesmo SHA. A correção/remoção está pendente na Fase 4; não usar o acionamento manual como prova de gate CI.
- Não executa deploy, não altera infraestrutura hospedada, não executa migrations e não acessa Supabase.

A publicação de imagem é CD de artefato, não deploy de aplicação.

## Requisitos de segurança

- Manter permissões mínimas por workflow e fixar Actions de terceiros em SHA completo.
- Não utilizar `write-all` nem `pull_request_target` para executar código não confiável.
- Não imprimir secrets, tokens, cookies ou connection strings.
- Não inserir segredos em imagens, build args ou variáveis `VITE_*`.
- Usar somente dados fictícios em CI e bancos efêmeros nos testes.
- Preservar associação entre SHA validado e artefato publicado.
- Alterações em Dockerfiles, Compose, proxy, scripts ou workflows devem acionar validações pertinentes; se filtros de caminho impedirem a CI, registrar e executar validação equivalente antes do merge.

## Próximas entregas de infraestrutura

Conforme o plano `DEPLOYMENT-DOCKER-CD.md`:

1. Fase 1 — auditoria e consolidação documental.
2. Fase 2 — Docker de produção do Frontend.
3. Fase 3 — Docker Compose full-stack local.
4. Fase 4 — consolidação de CI/CD e artefatos, sem deploy hospedado.
5. Fase 5 — preparação de configuração Render, Vercel e Supabase, sem provisionar serviços.

A Fase 6 (deploy hospedado, smoke tests remotos e rollback operacional) está expressamente fora do escopo atual.

## GitHub Free / repositório privado

A proteção técnica de `main` pode não estar disponível no plano atual. Até eventual mudança de plano, o processo depende de revisão humana, CI verde e disciplina de não fazer push direto.
