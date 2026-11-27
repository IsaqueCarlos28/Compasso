# Estado da implementação — Compasso

**Data de referência:** 27/11/2026  
**Branch de referência:** `main`  
**Commit de referência:** `bb7f7281fbf67534a05233b0bb4b782adf64f3ac` (merge da PR #64 — preparação do Backend para hospedagem no Render). As informações abaixo refletem o código integrado até esse SHA e preservam as evidências/datas específicas de cada entrega; esta atualização documental não representa nova auditoria integral do Backend.  
**Escopo:** fotografia técnica do código integrado à `main` e das validações documentadas. Requisitos, MVP e decisões de produto continuam no Notion.

> Este documento é um retrato datado. Atualize-o quando mudanças forem integradas à `main`. Não confunda decisão documentada ou rota descrita no OpenAPI com funcionalidade implementada.

## 1. Resumo por área

| Área | Estado | Evidência e limite |
|---|---|---|
| Fundação backend | Implementada | Spring Boot 4.1.2, Java 21, Maven Wrapper, validação, Problem Details (RFC 9457), `X-Request-Id`, UUIDv7, Actuator health/info, persistência JPA/Flyway/PostgreSQL. |
| Usuário/autenticação | Implementada no MVP | Cadastro, verificação, login/logout, `/auth/me`, recuperação/reenvio, aceite legal. Sessão stateful `JSESSIONID`, 30 min inatividade, `SessionRegistry` em memória, CSRF `CookieCsrfTokenRepository`, CORS restrito, reautenticação sensível limitada e invalidação de sessões em fluxos críticos. |
| Professor | Implementada | Cadastro coordenado, `GET /professor`, `PATCH /professor` (JSON Merge Patch conforme contrato). |
| Aluno | Implementada | Cadastro, consulta/filtros, edição, reativação, inativação com prévia e efeitos transversais, histórico de aulas, exportação CSV e anonimização. |
| Agenda | Implementada | Criação/recorrência, consulta, edição, remarcação, cancelamento, status e prévias; integração transacional com Financeiro. |
| Financeiro | Implementada | Planos, cobranças, geração mensal, geração/ajuste/cancelamento por aula, baixa, cancelamento, encerramento e exportação CSV. |
| Integração transversal | Implementada nos fluxos definidos | Coordenação em `application` com transações atômicas e ordem de locks para casos Aluno/Agenda/Financeiro/RF44. |
| Página pública | Implementada | Perfil/modalidades/publicação, consulta pública por slug, indicadores privados e eventos públicos de analytics. |
| Conta do titular (RF44) | Implementada | Exportação e encerramento implementados. AUD-01/AUD-03 corrigidos na PR #55. Follow-up E2E 26/11/2026 revalidou AUD-01 no escopo exercitado e identificou AUD-E2E26-01/AUD-E2E26-02; AUD-E2E26-01 tratado na PR dedicada (`fix/audit-patch-media-type-csv`) e AUD-E2E26-02 investigado sem alteração de comportamento. Regressão E2E abrangente permanece pendente. Ver [E2E 25/11](../testing/E2E-AUDIT-2026-11-25.md) e [E2E 26/11](../testing/E2E-AUDIT-2026-11-26.md). |
| E-mail | Implementado por adaptador; operação depende de ambiente | Contrato `EmailSender`/dispatcher pós-commit; `noop` e `resend` por configuração. Entrega real depende de credenciais, domínio/remetente verificado e configuração do ambiente. |
| Frontend | Frentes A e C concluídas no escopo Frontend e integradas; Frente B pendente | PR #56 (shell), PRs #36–#40 e #59–#60 (Agenda/Analytics), PR #62 (Frente A; merge `e10df8d59c18e8dc8b655da10c89bfcb2f944cf7`). A main contém autenticação, perfil, página pública, Agenda e Analytics; ainda não contém páginas/serviços frontend de Alunos e Financeiro. A `AppHomePage` da Frente A é estrutura preparatória para a composição inicial G01/P21, a ser completada transversalmente pela Frente B (dados financeiros) e Frente C (Agenda/Analytics), sem constituir dashboard independente. Integração real com Backend, E2E global e a11y manual complementar permanecem na estabilização futura. Plano B: `frontend/FRONTEND-FRENTE-B-PLAN.md`. |
| Docker | Backend implementado na `main`; Frontend Fase 2 implementado e validado tecnicamente nesta branch (não integrado à `main`) | Backend: Dockerfile multi-stage, `.dockerignore`, build/execução local validados, imagem GHCR publicada. Frontend: `frontend/Dockerfile` multi-stage (Node 22.23.5-alpine + `nginx/nginx-unprivileged:1.30.8-alpine`, digest `sha256:637c35e46af7bc0dd3d3bcf7162e004e13ab3b370fde7cd416e2ac410b5a985a`), `frontend/.dockerignore`, `frontend/nginx.conf` com SPA fallback, `/healthz`, cache e headers de segurança; imagem `compasso-frontend:phase2` (~88.7 MiB) reconstruída e validada localmente em 27/11/2026 após correção pós-auditoria QA; Trivy 0.69.3 sem vulnerabilidades HIGH/CRITICAL/MEDIUM/LOW conhecidas no resultado final. Sem publicação GHCR, sem PR/merge. |
| Docker Compose | Backend-only validado na `main`; full-stack Fase 3 implementado e validado tecnicamente nesta branch (não integrado à `main`) | Base: `compose.yaml` preserva backend-only (Backend GHCR, `backend/.env`, `FLYWAY_ENABLED=false`). Fase 3: `compose.fullstack.yaml` adiciona frontend perfil `fullstack`, proxy Nginx `/api/*`, rede padrão do Compose (DNS), healthchecks e overrides de origem/forwarded headers; backend sem porta host no full-stack, com conectividade de saída preservada. Validação local 27/11/2026: backend-only, full-stack, rotas SPA, proxy API, 502 sem SPA com backend indisponível, query string e POST+CSRF encaminhados. Sem PostgreSQL local, sem migrations automáticas, sem deploy. |
| CD / deploy | Publicação GHCR implementada; Fase 4 corrigida para publicação somente por `sha-<commit>` (sem tag mutável `:main`); deploy hospedado pendente | Backend CD publica apenas `sha-<commit>` (rastreável; imutabilidade efetiva depende de política do registry) após Backend CI bem-sucedida em `workflow_run` de push para `main`, com checkout do `head_sha` validado. Digest do registry registrado como identificador imutável. Sem `workflow_dispatch`. Infra CI (branch) valida actionlint, Docker builds e Compose (com `workflow_dispatch` seguro, sem publicação). Compose exige `BACKEND_IMAGE_DIGEST=sha256:<64hex>` (digest imutável; `BACKEND_IMAGE_TAG` opcional para rastreabilidade), validado por `scripts/validate-backend-image-ref.*`. PR #64 preparou cookies configuráveis, forwarded headers e graceful shutdown; não criou serviço Render nem realizou deploy. |

## 2. Fechamento técnico Backend 2.8.x e entrega Docker

| Fase | Escopo | PR | Estado na `main` |
|---|---|---:|---|
| 2.8.1 | Concorrência Agenda/Financeiro/encerramento RF44 | #42 | Integrada |
| 2.8.2 | Atomicidade e cobertura de rollback | #43 | Integrada |
| 2.8.3 | Revisão funcional transversal | #44 | Integrada |
| 2.8.4 | Consolidação do contrato OpenAPI | #45 | Integrada |
| 2.8.5 | Testes estruturais das migrations | #46 | Integrada |
| 2.8.6 | Segurança, reautenticação sensível, recuperação de senha, invalidação de sessões e CORS | #47 | Integrada |
| 2.8.7 | Documentação e CI final | — | Integrada antes da entrega Docker |
| 3.2 | Dockerização do Backend (Dockerfile, `.dockerignore`, README) | #50 | Integrada; container local validado |
| 3.3 | Compose inicial (Backend + Supabase externo) | #54 | Integrada na `main`; validação local concluída pelo responsável do projeto |
| 3.4 | Preparação do Backend para hospedagem no Render (cookies, proxy headers, graceful shutdown e testes HTTP de cookies) | #64 | Integrada; preparação de código/configuração, sem criação de serviço ou deploy |

## 3. Estado funcional integrado (síntese)

- **Autenticação/sessão:** fluxo próprio com Spring Security stateful; CSRF habilitado; CORS restrito a origens explícitas; cookies/sessão em memória com timeout de inatividade; reautenticação sensível limitada.
- **Domínios de negócio:** Aluno, Agenda e Financeiro integrados nos fluxos transversais definidos; RF44 implementado com exportação/encerramento e efeitos coordenados.
- **Página pública/analytics:** endpoints/controllers presentes para perfil público, publicação, consulta pública e eventos; validar comportamento final contra OpenAPI e testes.
- **Contrato HTTP:** `docs/api/openapi.yaml` é a referência de contrato; lint OpenAPI na CI. Rotas documentadas exigem evidência de implementação/teste.

## 4. Banco de dados e migrations

- **Versão de referência:** PostgreSQL 17. CI/Testcontainers: PostgreSQL 17.11.
- **Migrations versionadas no Git:** V1–V7 em `backend/src/main/resources/db/migration`.
- **Auditoria Supabase Dev (evidência histórica):** auditoria direta registrada em 24/11/2026 confirmou V1–V7 aplicadas, com checksums coincidentes com os arquivos SQL da `main`. Não é evidência de nova verificação nesta rodada.
- **Banco compartilhado:** não executar migrations, alterações manuais ou testes destrutivos sem autorização explícita. Não deduzir estado por presença de arquivos no Git.
- **Testes estruturais:** Fase 2.8.5 adicionou cobertura estrutural de migrations em PostgreSQL descartável via Testcontainers.

## 5. CI e validações

### CI/CD integrada

- **Backend CI (`backend-ci.yml`):** lint OpenAPI (`redocly/cli@1.34.5`) e `./mvnw --batch-mode --no-transfer-progress verify` em `backend`, Java 21 Temurin, `POSTGRES_TEST_IMAGE=postgres:17.11-alpine`.
- **Frontend CI (`frontend-ci.yml`):** `npm ci`, typecheck, lint, Vitest, build e Playwright E2E.
- **Infra CI (`infra-ci.yml`, Fase 4 nesta branch):** `actionlint` fixado por digest para `.github/workflows/*.yml`, validação de referência de imagem (`scripts/validate-backend-image-ref.sh`), builds Docker Backend/Frontend sem push/GHCR/secrets e `docker compose config --quiet` para `compose.yaml` e `compose.yaml + compose.fullstack.yaml --profile fullstack`, com placeholders seguros (`backend/.env.example`, `BACKEND_IMAGE_DIGEST/TAG`). Suporta `workflow_dispatch` para validação manual segura (sem publicação).
- **Backend CD (`backend-cd.yml`):** publicação GHCR após Backend CI verde em `workflow_run` de push para `main`, checkout do `head_sha` validado. Publica apenas `sha-<commit>` (rastreável; imutabilidade efetiva depende de política do registry); sem tag mutável `:main`. Registra digest do registry no step summary. Sem `workflow_dispatch`.
- **Política:** permissões mínimas, Actions SHA-pinned, concorrência por ref, sem `pull_request_target`, sem Supabase compartilhado, sem deploy, sem migrations em banco compartilhado.

### Validações documentadas

- **OpenAPI lint:** aprovado na rodada 2.8.7 (exit 0), com 8 warnings preexistentes não bloqueantes.
- **Backend verify:** aprovado na rodada 2.8.7 — 453 testes, 0 falhas, 0 erros, 0 ignorados.
- **Docker PR #50:** CI Backend concluída com sucesso no commit `63dc8d917e7a6a555e61c711c9ccda7c0fea471a`; PR integrada em `main` pelo commit `237093a210f3865729ff4917f7281899cb2a2d71`.
- **GHCR PR #52:** publicação automática da imagem validada no run `45728149856`; pull e execução local da imagem `ghcr.io/isaquecarlos28/compasso-backend:main` confirmados pelo usuário. Digest registrado na documentação de Docker/CD.
- **Compose:** `compose.yaml` validado localmente pelo responsável do projeto (Backend + Supabase externo, sem PostgreSQL local, sem Frontend, sem migrations automáticas).
- **Preparação Render — PR #64:** merge commit `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`; `.\mvnw.cmd verify` reportado na PR com 508 testes, 0 falhas, 0 erros e 0 ignorados; testes focados de cookies/binding (14) e autenticação/CORS/headers (40) aprovados. A PR não realizou deploy nem alterou Supabase.
- **Auditoria E2E 25/11/2026:** 48/48 operações do OpenAPI chamadas; resultado global NÃO APROVADO integralmente. Ver [E2E-AUDIT-2026-11-25.md](../testing/E2E-AUDIT-2026-11-25.md).
- **Auditoria E2E 26/11/2026 (follow-up):** revalidação parcial em runtime com conta de teste controlada; recuperação de senha real, matriz temporal/financeira parcial e encerramento de conta E2E com plano futuro executados. Achados AUD-E2E26-01 (415 em PATCH com `application/json`, tratado na PR dedicada) e AUD-E2E26-02 (BOM ausente no CSV de aluno, alinhado à SPEC; sem alteração). IDOR cross-tenant e rate limiting volumétrico permanecem pendentes. Ver [E2E-AUDIT-2026-11-26.md](../testing/E2E-AUDIT-2026-11-26.md).
- **Fase 4 CI/CD (esta branch, 27/11/2026):** `backend-ci.yml`/`frontend-ci.yml` preservados; `infra-ci.yml` criado com actionlint+docker+compose+`workflow_dispatch` seguro e validação de formato de ref de imagem; `backend-cd.yml` publica apenas `sha-<commit>` (sem `:main`), checkout `head_sha`, digest no summary, sem `workflow_dispatch`. Compose exige `BACKEND_IMAGE_DIGEST=sha256:<64hex>` (digest imutável) com `BACKEND_IMAGE_TAG` opcional rastreável; `scripts/validate-backend-image-ref.*` rejeita formatos inválidos. Execução real no GitHub Actions e proteção de tags/branch no GHCR/GitHub permanecem pendentes. Sem deploy/publicação/Supabase.
- **Validação operacional manual fullstack + Supabase (27/11/2026, evidência reportada):** execução manual em PowerShell com `compose.yaml + compose.fullstack.yaml --profile fullstack`, projeto `compasso-supabase-test`, imagem Backend `ghcr.io/isaquecarlos28/compasso-backend@sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205` (commit `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`) e frontend `compasso-frontend:fullstack-local`. Backend healthy/readiness `{"status":"UP"}`; frontend healthy/`/healthz` `ok`; configuração efetiva apontando para Supabase de desenvolvimento confirmada no container (sem segredos registrados). **Não testados:** integração funcional Frontend–Backend, chamadas reais ao proxy `/api/`, operações reais de leitura/escrita no Supabase. Detalhes/classificação: [INFRASTRUCTURE-PLAN-AUDIT.md, seção 8](INFRASTRUCTURE-PLAN-AUDIT.md#8-validação-operacional-manual--backend-ghcr--frontend-docker--supabase).

## 6. Pendências reais

| Área | Pendência | Tipo |
|---|---|---|
| Auditoria E2E | AUD-01/AUD-03 corrigidos na PR #55. Follow-up 26/11/2026: AUD-E2E26-01 (PATCH `application/json` retornava 500; corrigido para 415 Problem Details na PR dedicada) e AUD-E2E26-02 (BOM ausente no CSV de aluno investigado; comportamento alinhado às specs, sem alteração). Regressão E2E abrangente continua pendente. AUD-02, AUD-04 e AUD-05 permanecem com resolução/conferência documentada. | Funcional |
| Segurança E2E | Executar IDOR cross-tenant com dois titulares de teste e avaliar rate limiting de forma controlada. Revalidar a obtenção de CSRF por cliente anônimo em um teste de integração cliente-servidor, se esse cliente for implementado. | Segurança |
| Autenticação E2E | Concluir verificação de e-mail e recuperação de senha com tokens reais em ambiente de teste. | Testes/ambiente |
| Regressão E2E | Completar matriz temporal de status de aula e inspeção segura do conteúdo CSV; repetir auditoria após correções. | Qualidade |
| E-mail | Configurar/validar entrega real em ambiente hospedado (domínio verificado, remetente, secrets, observabilidade operacional). | Ambiente/operação |
| Hospedagem | Criar/configurar ambiente Render/Vercel, HTTPS/proxy efetivo, origens permitidas, secrets, política final de cookies `Secure`/`SameSite`/`Domain` e smoke tests integrados. A PR #64 preparou parte do Backend, mas não configura os provedores. | Infra |
| Escalabilidade MVP | Sessões e limitadores em memória assumem instância única; revisar antes de múltiplas instâncias. | Arquitetura/infra |
| CD/deploy | Publicação de imagem no GHCR concluída; preparação de código do Backend para Render integrada pela PR #64; definir/configurar hospedagem, deploy, smoke tests e rollback em etapa autorizada. | Infra/entrega |
| Docker Compose | Full-stack implementado e validado tecnicamente nesta branch (não integrado à `main`, sem PR/merge). Preservar validação backend-only na `main` e revalidar na integração. | Infra/validação |
| Frontend | Implementar jornadas funcionais e validar integração ponta a ponta. | Produto/desenvolvimento |

## 7. Próxima sequência de execução

As pendências gerais de qualidade e a preparação de infraestrutura são trilhas relacionadas, mas independentes. A execução de uma não deve ser apresentada como prova de conclusão da outra.

### Pendências gerais do projeto

1. **Regressão E2E abrangente:** repetir os fluxos afetados e a auditoria transversal após as correções, com contas e dados de teste próprios.
2. **Segurança E2E:** concluir as verificações pendentes de IDOR cross-tenant, rate limiting e obtenção de CSRF conforme a matriz de auditoria.
3. **Autenticação e operação de e-mail:** concluir validações com tokens reais e ambiente de teste autorizado.

Os achados corrigidos nas PRs #55 e na PR dedicada de PATCH devem continuar vinculados às respectivas evidências; a existência de correção integrada não substitui a regressão global pendente.

### Preparação de infraestrutura — Fases 1–5

1. **Fase 1 — Auditoria e consolidação:** concluída documentalmente nesta branch, com as correções de consistência registradas e a arquitetura/proxy mantidos como decisão sujeita a validação integrada.
2. **Fase 2 — Docker Frontend:** implementada e validada tecnicamente nesta branch em 27/11/2026 (não integrada à `main`, sem PR/merge). Imagem-base corrigida para `nginx/nginx-unprivileged:1.30.8-alpine` (digest verificado), container reconstruído/revalidado, e varredura Trivy 0.69.3 sem vulnerabilidades HIGH/CRITICAL/MEDIUM/LOW conhecidas no resultado final. Sem publicação GHCR, sem deploy e sem alteração de Compose/CI/CD hospedado.
3. **Fase 3 — Compose full-stack:** implementada e validada tecnicamente nesta branch em 27/11/2026 (não integrada à `main`, sem PR/merge). `compose.yaml` preserva backend-only; `compose.fullstack.yaml` + proxy `/api/*` no frontend viabilizam origem única local com Supabase externo e `FLYWAY_ENABLED=false`. Sem deploy/publicação.
4. **Fase 4 — CI/CD:** implementada e corrigida nesta branch (não integrada à `main`, sem PR/merge). `infra-ci.yml` valida actionlint (digest fixado), formato de referência de imagem, builds Docker Backend/Frontend (sem push) e Compose config base+fullstack com placeholders seguros; suporta `workflow_dispatch` seguro. `backend-cd.yml` publica apenas `sha-<commit>` após Backend CI verde para o mesmo SHA (`workflow_run` + checkout `head_sha`), registra digest e não publica tag mutável `:main`. Compose exige `BACKEND_IMAGE_DIGEST=sha256:<64hex>` (digest imutável; tag `sha-<commit>` rastreável); `scripts/validate-backend-image-ref.*` valida formato. Sem deploy, sem Frontend GHCR, sem migrations/Supabase. Validação real no GitHub Actions e proteção de branch/tags no GHCR permanecem pendentes.
5. **Fase 5 — Preparação de hospedagem:** documentar variáveis, secrets e topologia Render/Vercel/Supabase, sem provisionar ou publicar serviços.

**Deploy hospedado permanece fora do escopo** e dependerá de iniciativa e autorização humana explícitas posteriores.

## 8. Fontes

- [README do backend](../../backend/README.md)
- [Contrato OpenAPI](../api/openapi.yaml)
- [Arquitetura do backend](../architecture/BACKEND-ARCHITECTURE.md)
- [Stack tecnológica](TECH-STACK.md)
- [CI](CI-SETUP.md) e [Workflows](../../.github/workflows/README.md)
- [Database setup](../../backend/docs/database/DATABASE-SETUP.md)
- [Ordem de desenvolvimento](DEVELOPMENT-ORDER.md)
- [Docker/CD/deploy](DEPLOYMENT-DOCKER-CD.md)
- [Auditoria E2E de 25/11/2026](../testing/E2E-AUDIT-2026-11-25.md)
