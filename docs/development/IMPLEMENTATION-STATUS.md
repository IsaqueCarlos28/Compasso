# Estado da implementação — Compasso

**Data de referência:** 25/11/2026  
**Branch de referência:** `main`  
**Commit de referência:** `add5e1211b92a09274e22445cbc6f17eeaab74ed` (merge da PR #47 — Fase 2.8.6).  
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
| Conta do titular (RF44) | Implementada | Exportação de dados e encerramento de conta com coordenação transacional e invalidação de sessões. |
| E-mail | Implementado por adaptador; operação depende de ambiente | Contrato `EmailSender`/dispatcher pós-commit; `noop` e `resend` por configuração. Entrega real depende de credenciais, domínio/remetente verificado e configuração do ambiente. |
| Frontend | Fundação técnica | React 19, TypeScript, Vite, Tailwind, cliente HTTP, testes e CI. Jornadas funcionais do MVP ainda não implementadas. |
| Docker / CD / deploy | Planejados, não implementados | Sem Dockerfile/Compose/CD de deploy. CI atual valida backend e OpenAPI. |

## 2. Fechamento técnico Backend 2.8.x

| Fase | Escopo | PR | Estado na `main` |
|---|---|---:|---|
| 2.8.1 | Concorrência Agenda/Financeiro/encerramento RF44 | #42 | Integrada |
| 2.8.2 | Atomicidade e cobertura de rollback | #43 | Integrada |
| 2.8.3 | Revisão funcional transversal | #44 | Integrada |
| 2.8.4 | Consolidação do contrato OpenAPI | #45 | Integrada |
| 2.8.5 | Testes estruturais das migrations | #46 | Integrada |
| 2.8.6 | Segurança, reautenticação sensível, recuperação de senha, invalidação de sessões e CORS | #47 | Integrada |
| 2.8.7 | Documentação e CI final | — | Em execução nesta branch de trabalho; conclusão depende de documentação coerente, CI auditada e validações com evidência. |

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

### CI integrada (`.github/workflows/backend-ci.yml`)

- **Validate OpenAPI contract:** `npx --yes @redocly/cli@1.34.5 lint docs/api/openapi.yaml`.
- **Build and test backend (PostgreSQL 17.11):** `./mvnw --batch-mode --no-transfer-progress verify` em `backend`, Java 21 Temurin, `POSTGRES_TEST_IMAGE=postgres:17.11-alpine`.
- **Política:** permissões mínimas, concorrência por ref, sem Supabase compartilhado, sem deploy, sem migrations em banco compartilhado.

### Validações desta rodada (2.8.7)

- **OpenAPI lint:** `npx --yes @redocly/cli@1.34.5 lint docs/api/openapi.yaml` — **aprovado** (exit 0). 8 warnings preexistentes (`info-license`, `tag-description` em 7 tags), não bloqueantes.
- **Backend verify:** `.\mvnw.cmd --batch-mode --no-transfer-progress verify` (Java 21, PostgreSQL 17.11 via Testcontainers, `POSTGRES_TEST_IMAGE` não sobrescrito localmente; imagem 17.11-alpine usada nos logs) — **BUILD SUCCESS** (exit 0), `Tests run: 453, Failures: 0, Errors: 0, Skipped: 0`.
- **Escopo/diff:** alterações restritas a documentação; sem mudanças em código de produção, OpenAPI, migrations, workflows ou configuração de runtime.
- **Supabase:** nenhuma verificação nova executada; auditoria V1–V7 de 24/11/2026 permanece evidência histórica.

## 6. Pendências reais

| Área | Pendência | Tipo |
|---|---|---|
| E-mail | Configurar/validar entrega real em ambiente hospedado (domínio verificado, remetente, secrets, observabilidade operacional). | Ambiente/operação |
| Hospedagem | HTTPS/proxy, domínios reais, política final de cookies `Secure`/`SameSite`/`Domain`, CORS por ambiente. | Infra |
| Escalabilidade MVP | Sessões e limitadores em memória assumem instância única; revisar antes de múltiplas instâncias. | Arquitetura/infra |
| Docker/CD/deploy | Dockerfile/Compose/CD, artefatos versionados, aprovação manual, smoke tests e rollback. | Infra/entrega |
| Frontend | Implementar jornadas funcionais e validar integração ponta a ponta. | Produto/desenvolvimento |
| Qualidade final | E2E/regressão/segurança/acessibilidade do sistema integrado antes da apresentação. | Qualidade |

## 7. Fontes

- [README do backend](../../backend/README.md)
- [Contrato OpenAPI](../api/openapi.yaml)
- [Arquitetura do backend](../architecture/BACKEND-ARCHITECTURE.md)
- [Stack tecnológica](TECH-STACK.md)
- [CI](CI-SETUP.md) e [Workflows](../../.github/workflows/README.md)
- [Database setup](../../backend/docs/database/DATABASE-SETUP.md)
- [Ordem de desenvolvimento](DEVELOPMENT-ORDER.md)
- [Docker/CD/deploy](DEPLOYMENT-DOCKER-CD.md)
