# Integração contínua e publicação da imagem Backend

Este documento descreve os workflows versionados no repositório. O estado de cada execução, seu SHA e seus logs devem ser consultados diretamente em [GitHub Actions](https://github.com/IsaqueCarlos28/Compasso/actions), não mantidos aqui como histórico.

## Backend CI

Arquivo: `.github/workflows/backend-ci.yml`.

Executa em pull requests direcionados à `main` e em pushes na `main`, quando há alterações em `backend/**`, `docs/api/**`, `compose.yaml`, `compose.fullstack.yaml` ou nos próprios workflows Backend CI/Backend CD.

O workflow possui dois jobs:
- **Validate OpenAPI contract:** executa Redocly CLI 1.34.5 sobre `docs/api/openapi.yaml`.
- **Build and test backend:** configura Java 21 e executa `./mvnw --batch-mode --no-transfer-progress verify` em `backend/`. Os testes de integração usam PostgreSQL 17.11 via Testcontainers.

A verificação não usa o Supabase Dev nem aplica migrations em banco compartilhado.

## Frontend CI

Arquivo: `.github/workflows/frontend-ci.yml`.

Executa em pull requests direcionados à `main` e em pushes na `main`, quando há alterações em `frontend/**`, nos arquivos Compose, em `docs/operations/TECH-STACK.md`, `docs/operations/CI.md`, `docs/operations/FRONTEND-DEVELOPMENT.md`, `docs/standards/**`, `.ai/PROJECT_CONTEXT.md`, `README.md`, `AGENTS.md`, `frontend/AGENTS.md` ou no próprio workflow.

O job configura Node.js pela versão registrada em `frontend/.nvmrc`, instala dependências com `npm ci` e executa, nesta ordem:
1. `npm run typecheck`;
2. `npm run lint`;
3. `npm run test:run`;
4. `npm run build`;
5. instalação do Playwright Chromium com dependências do sistema;
6. `npm run test:e2e`.

Todos os comandos são executados em `frontend/`.

## Infra CI

Arquivo: `.github/workflows/infra-ci.yml`.

Executa em pull requests direcionados à `main`, pushes na `main` e também pode ser acionado manualmente por `workflow_dispatch`. Para pull requests e pushes, observa alterações em Backend, Frontend, Compose, `.env.example`, scripts e workflows.

Os jobs:
- executam `actionlint` em workflows GitHub Actions, com imagem fixada por digest;
- constroem a imagem Docker do Backend sem push;
- constroem a imagem Docker do Frontend sem push;
- validam o formato da referência de imagem Backend com placeholders sintéticos;
- validam a estrutura de Compose backend-only e full-stack com `docker compose config --quiet`.

A Infra CI não inicia os containers, não executa migrations, não conecta ao Supabase e não publica imagens. O arquivo `backend/.env.example` é usado como configuração placeholder quando `backend/.env` não existe. O Compose full-stack requer Docker Compose v2.24.4 ou superior por utilizar `!reset`.

## Backend CD — GHCR

Arquivo: `.github/workflows/backend-cd.yml`.

A publicação é acionada por `workflow_run` após a conclusão do Backend CI. O job só publica quando a execução de origem:
- foi disparada por `push`;
- corresponde à branch `main`;
- concluiu com sucesso.

O checkout utiliza o SHA exato validado pelo Backend CI. A imagem publicada é `ghcr.io/isaquecarlos28/compasso-backend`, com tag imutável de rastreabilidade `sha-<commit>`. O digest retornado pelo registry identifica o artefato de forma imutável e é incluído no resumo da execução.

O workflow não publica a imagem Frontend, não cria tags Git e não executa deploy no Render ou na Vercel. Também não aplica migrations em banco remoto. Não existe publicação manual do Backend CD.

## Limites e segurança

- Os workflows usam permissões explícitas e restritas e fixam Actions por SHA.
- A validação de Compose e os builds Docker da Infra CI não comprovam conectividade ou funcionamento de serviços externos.
- CI/CD verde não comprova homologação funcional, disponibilidade contínua, monitoramento ou prontidão comercial da hospedagem.
- A exigência técnica de checks para merge depende das configurações de proteção do repositório no GitHub; a existência dos workflows, por si só, não configura essa proteção.
- Para a topologia hospedada, variáveis e procedimentos operacionais, consulte [DEPLOYMENT.md](DEPLOYMENT.md).
