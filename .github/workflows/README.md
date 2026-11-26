# Workflows de CI e CD

## Backend CI

O workflow `backend-ci.yml` está ativo para pull requests direcionados à `main` e pushes na `main`, quando houver alterações em:
- `backend/**`
- `docs/api/**`
- `.github/workflows/backend-ci.yml`
- `.github/workflows/backend-cd.yml`

Ele executa duas verificações independentes:
1. **Contrato OpenAPI:** lint do arquivo oficial `docs/api/openapi.yaml` com Redocly CLI, validando a especificação OpenAPI 3.1.
2. **Backend:** `./mvnw --batch-mode --no-transfer-progress verify`, com Java 21 e PostgreSQL 17.11 para os testes de integração com Testcontainers.

O job de backend usa a imagem PostgreSQL 17.11, alinhada à versão principal adotada no ambiente de desenvolvimento. Os testes automatizados devem usar banco descartável via Testcontainers, nunca o Supabase de desenvolvimento.

## Backend CD — GHCR

O workflow `backend-cd.yml` constrói e publica a imagem do Backend no GitHub Container Registry (GHCR):
- É acionado após a conclusão do **Backend CI** em um push na `main`, e só publica quando a CI terminou com sucesso.
- Também permite execução manual (`workflow_dispatch`) na branch `main`, para publicar novamente uma versão validada ou realizar a primeira publicação.
- Faz checkout do SHA exato validado pela CI, não de um estado móvel posterior.
- Publica `ghcr.io/isaquecarlos28/compasso-backend:sha-<commit>` como referência imutável por commit e atualiza `:main` como alias da versão mais recente publicada.
- Usa `GITHUB_TOKEN` com permissão `packages: write`; não requer PAT nem segredo adicional para publicar no GHCR do mesmo proprietário.
- Usa cache do BuildKit do GitHub Actions e as actions externas estão fixadas em SHAs.

A publicação da imagem não realiza deploy. Não há login em provedor de hospedagem, alteração de infraestrutura, execução de migrations nem publicação em produção neste workflow.

## Frontend CI

O workflow `frontend-ci.yml` executa em pull requests para `main` e pushes na `main` quando há alterações no frontend ou em sua configuração/documentação relacionada. Ele:
- instala Node.js pela versão fixada em `frontend/.nvmrc`;
- utiliza npm 10.x e instalação reproduzível via `npm ci`;
- executa typecheck, lint, testes Vitest e build;
- instala Chromium e executa os testes E2E do Playwright.

## Regras operacionais

- Os checks devem ser analisados no PR antes do merge. A obrigatoriedade por proteção de branch depende de configuração própria no GitHub e não é ativada por este repositório automaticamente.
- A CD publica somente após Backend CI verde na `main`, ou por acionamento manual explícito na `main`.
- A tag `:sha-<commit>` deve ser usada para implantações reproduzíveis; `:main` é apenas um alias mutável.
- Deploy de produção, aprovação, secrets do ambiente, migrations, smoke tests pós-deploy e rollback permanecem fora desta automação e exigirão uma etapa própria.
- Não adicione workflows que sempre passem sem executar validações reais.
