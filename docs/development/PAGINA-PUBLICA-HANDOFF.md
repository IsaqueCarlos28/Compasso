# Handoff - Página pública

## Estado atual

- Branch de convergência: `convergence/ui-restructuring-main`, a partir de `feature/ui-restructuring` com merge de `main` (PR #90).
- Escopo: página pública (`/p/:slug`), prévia e editor (`/app/pagina-publica`), sem alterações em aluno, login, painel, agenda ou financeiro.
- A composição visual do PR #90 foi recuperada e adaptada ao contrato novo de cópias independentes (`formatosPublicos`, `valorReferencia`, `duracaoMinutos`).
- Página publicada e prévia compartilham o mesmo `PublicPageRenderer`.
- O tema da página pública é o tema global da aplicação, com preferência do sistema quando não há escolha salva.
- A opção de foto de perfil foi removida do contrato e da UI da página pública.
- O avatar da página pública usa iniciais do professor.
- O endpoint autenticado `POST /api/v1/publico/perfil/foto` e os artefatos de storage de foto foram removidos.

## Contrato atual

- `PublicProfile`, `PublicProfilePublicationRequest` e `PublicPage` não possuem `fotoUrl`.
- A publicação continua pelo snapshot completo em `POST /api/v1/publico/perfil/publicacao`.
- A consulta pública continua em `GET /api/v1/publico/{slug}`.

## Banco / migração

- A migration histórica `V8__add_profile_photo_url.sql` pode existir no repositório; o código atual não depende de `foto_url`.
- Se o banco já tiver a coluna `foto_url`, ela pode permanecer sem impacto. Se não tiver, a aplicação não deve falhar por validação dessa coluna.

## Validação esperada

- Frontend: `npm run typecheck`, `npm run lint`, `npx vitest run --no-file-parallelism`, `npm run build`.
- Backend: pelo menos `.\mvnw.cmd -q -DskipTests test-compile`; testes de integração exigem Docker/Testcontainers.
