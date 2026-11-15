# Workflows de CI

## Backend

O workflow `backend-ci.yml` está ativo para pull requests direcionados à `main` e pushes na `main`, quando houver alterações em:
- `backend/**`
- `docs/api/**`
- `.github/workflows/backend-ci.yml`

Ele executa duas verificações independentes:
1. **Contrato OpenAPI:** lint do arquivo oficial `docs/api/openapi.yaml` com Redocly CLI, validando OpenAPI 3.1.
2. **Backend:** `./mvnw --batch-mode --no-transfer-progress verify`, com Java 21 e PostgreSQL 17.11 para os testes de integração com Testcontainers.

Os testes automatizados devem usar banco descartável via Testcontainers, nunca o Supabase de desenvolvimento.

## Frontend

O workflow do frontend será ativado depois que `frontend/package-lock.json` estiver versionado. A configuração prevista executa instalação reproduzível com `npm ci`, typecheck, lint, testes Vitest e build.

## Operação

Os checks devem ser analisados no PR antes do merge. A obrigatoriedade por proteção de branch depende de configuração própria no GitHub e não é ativada por este repositório automaticamente.

Não adicione workflows que sempre passem sem executar validações reais.
