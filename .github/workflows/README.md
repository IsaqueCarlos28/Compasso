# Workflows de CI

## Backend

O workflow `backend-ci.yml` está ativo para pull requests direcionados à `main` e pushes na `main`, quando houver alterações em:
- `backend/**`
- `docs/api/**`
- `.github/workflows/backend-ci.yml`

Ele executa duas verificações independentes:
1. **Contrato OpenAPI:** lint do arquivo oficial `docs/api/openapi.yaml` com Redocly CLI, validando a especificação OpenAPI 3.1.
2. **Backend:** `./mvnw --batch-mode --no-transfer-progress verify`, com Java 21 e PostgreSQL 17.11 para os testes de integração com Testcontainers.

O job de backend usa a imagem PostgreSQL 17.11, alinhada à versão principal adotada no ambiente de desenvolvimento. Os testes automatizados devem usar banco descartável via Testcontainers, nunca o Supabase de desenvolvimento.

O filtro de caminhos significa que alterações apenas em documentação geral (por exemplo, `docs/development/**` ou `docs/testing/**`) não acionam o Backend CI. A CI de Backend também não constrói nem publica a imagem Docker; a imagem 3.2 foi integrada pela PR #50 e validada localmente. A automação de CD permanece pendente.

## Frontend

O workflow `frontend-ci.yml` executa em pull requests para `main` e pushes na `main` quando há alterações no frontend ou em sua configuração/documentação relacionada. Ele:
- instala Node.js pela versão fixada em `frontend/.nvmrc`;
- utiliza npm 10.x e instalação reproduzível via `npm ci`;
- executa typecheck, lint, testes Vitest e build;
- instala Chromium e executa os testes E2E do Playwright.

Os checks devem ser analisados no PR antes do merge. A obrigatoriedade por proteção de branch depende de configuração própria no GitHub e não é ativada por este repositório automaticamente.

Não adicione workflows que sempre passem sem executar validações reais.
