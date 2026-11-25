# Estado da implementação — Compasso

**Data de referência:** 25/11/2026  
**Branch de referência:** `main`  
**Commit de referência:** `237093a210f3865729ff4917f7281899cb2a2d71` (merge da PR #50 — Docker Backend 3.2).  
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
| Conta do titular (RF44) | Implementada, com achado E2E aberto | Exportação e encerramento implementados. A auditoria E2E de 25/11 identificou falha ao encerrar planos com início futuro; ver [relatório e pendências](../testing/E2E-AUDIT-2026-11-25.md). |
| E-mail | Implementado por adaptador; operação depende de ambiente | Contrato `EmailSender`/dispatcher pós-commit; `noop` e `resend` por configuração. Entrega real depende de credenciais, domínio/remetente verificado e configuração do ambiente. |
| Frontend | Fundação técnica | React 19, TypeScript, Vite, Tailwind, cliente HTTP, testes e CI. Jornadas funcionais do MVP ainda não implementadas. |
| Docker | Implementado para o Backend | Dockerfile multi-stage, `.dockerignore` e documentação integrados pela PR #50. Build da imagem e execução local do container foram validados. Compose não faz parte da entrega 3.2. |
| CD / deploy | Pendente | Pipeline de empacotamento/publicação de artefatos, aprovação manual, smoke tests e rollback ainda precisam ser implementados. Deploy não autorizado nesta etapa. |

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

### Validações documentadas

- **OpenAPI lint:** aprovado na rodada 2.8.7 (exit 0), com 8 warnings preexistentes não bloqueantes.
- **Backend verify:** aprovado na rodada 2.8.7 — 453 testes, 0 falhas, 0 erros, 0 ignorados.
- **Docker PR #50:** CI Backend concluída com sucesso no commit `63dc8d917e7a6a555e61c711c9ccda7c0fea471a`; PR integrada em `main` pelo commit `237093a210f3865729ff4917f7281899cb2a2d71`.
- **Container local:** imagem `compasso-backend:3.2-test`, container `compasso-backend-test`; inicialização Spring Boot, conexão PostgreSQL e endpoints Actuator health/liveness/readiness confirmados UP. A auditoria E2E foi executada nesse ambiente.
- **Auditoria E2E 25/11/2026:** 48/48 operações do OpenAPI chamadas; resultado global NÃO APROVADO integralmente. Ver relatório [E2E-AUDIT-2026-11-25.md](../testing/E2E-AUDIT-2026-11-25.md).

## 6. Pendências reais

| Área | Pendência | Tipo |
|---|---|---|
| Auditoria E2E | Corrigir encerramento de planos com `inicioEm` futuro (AUD-01) e tratar violações de integridade (AUD-03). O fluxo CSRF para operações públicas foi documentado no OpenAPI e no guia da API (AUD-02); propriedades desconhecidas e enum de cobrança foram conferidos com o contrato (AUD-04/AUD-05). | Funcional |
| Segurança E2E | Executar IDOR cross-tenant com dois titulares de teste e avaliar rate limiting de forma controlada. Revalidar a obtenção de CSRF por cliente anônimo em um teste de integração cliente-servidor, se esse cliente for implementado. | Segurança |
| Autenticação E2E | Concluir verificação de e-mail e recuperação de senha com tokens reais em ambiente de teste. | Testes/ambiente |
| Regressão E2E | Completar matriz temporal de status de aula e inspeção segura do conteúdo CSV; repetir auditoria após correções. | Qualidade |
| E-mail | Configurar/validar entrega real em ambiente hospedado (domínio verificado, remetente, secrets, observabilidade operacional). | Ambiente/operação |
| Hospedagem | HTTPS/proxy, domínios reais, política final de cookies `Secure`/`SameSite`/`Domain`, CORS por ambiente. | Infra |
| Escalabilidade MVP | Sessões e limitadores em memória assumem instância única; revisar antes de múltiplas instâncias. | Arquitetura/infra |
| CD/deploy | Implementar pipeline de artefatos versionados, aprovação manual, smoke tests e rollback; decidir registry/provedor. | Infra/entrega |
| Frontend | Implementar jornadas funcionais e validar integração ponta a ponta. | Produto/desenvolvimento |

## 7. Próxima sequência de execução

Após a auditoria local de 25/11/2026, a ordem imediata foi ajustada:

1. **Docker 3.2:** concluído e integrado pela PR #50; build e execução local do container validados.
2. **Documentação da auditoria:** registrar o relatório e as pendências identificadas; esta atualização é entregue pela PR de documentação.
3. **CD:** implementar e validar a entrega contínua, mantendo publicação/deploy protegido por aprovação explícita.
4. **Correções da auditoria:** retomar os achados funcionais e as lacunas de cobertura, começando por AUD-01.
5. **Regressão E2E completa:** repetir os fluxos depois das correções.

Essa ordem é uma priorização de execução após a auditoria, não uma declaração de que os defeitos foram aceitos ou resolvidos. A implementação do CD não autoriza deploy automático em produção. As pendências da auditoria permanecem abertas até correção e evidência de regressão.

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
