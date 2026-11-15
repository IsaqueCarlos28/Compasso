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

## Frontend

O workflow de frontend ainda não está ativado. Ele deverá ser adicionado quando stack, versões e comandos oficiais estiverem definidos.

## Operação

Os checks devem ser analisados no PR antes do merge. A obrigatoriedade por proteção de branch depende de configuração própria no GitHub e não é ativada por este repositório automaticamente.

Não adicione workflows que sempre passem sem executar validações reais.
