# Estado da implementação — Compasso

**Data de referência:** 21/11/2026  
**Branch de referência:** `main`  
**Commit de referência:** `73f7e26504787b5d857ab5b78bdc3fb242980cd9` (merge da PR #24).  
**Escopo:** fotografia técnica do código integrado à `main` e das validações disponíveis. Requisitos, MVP e decisões de produto continuam no Notion.

> Este documento é um retrato datado. Atualize-o quando mudanças forem integradas à `main`. Não confunda decisão documentada ou rota descrita no OpenAPI com funcionalidade implementada.

## 1. Resumo por área

| Área | Estado | Evidência e limite |
|---|---|---|
| Fundação backend | Implementada | Spring Boot 4.1.2, Java 21, configuração compartilhada, validação, Problem Details, correlação por `X-Request-Id`, UUIDv7, Actuator e infraestrutura de persistência. |
| Usuário/autenticação | Parcialmente implementada | Cadastro, verificação, login/logout, sessão, `/auth/me`, recuperação de senha, reenvio e aceite legal. O adaptador de e-mail permanece `noop`; exportação e encerramento da conta do titular não estão implementados. |
| Professor | Parcial | Cadastro coordenado e `GET /professor`; `PATCH /professor` ainda não implementado. |
| Aluno | Implementado nos fluxos cadastrados | Cadastro, consulta, filtro, edição, reativação, exportação CSV, anonimização, inativação com prévia e efeitos transversais, além de histórico de aulas. Reativar altera o estado cadastral, sem recriar aulas ou reabrir plano/cobranças encerrados/cancelados. |
| Financeiro | Núcleo implementado | Planos, cobranças, geração mensal e por aula, baixa, cancelamento, encerramento de plano e exportação CSV. Integração com Agenda e inativação transversal de aluno presentes na `main`. |
| Agenda | Implementada | Criação/recorrência, consulta, edição, remarcação, cancelamento, status, prévias e histórico de aulas. Integração transacional com Financeiro. |
| Integração Aluno/Agenda/Financeiro | Implementada nos fluxos definidos | Inativação atômica, prévia recalculada na confirmação, cancelamento de aulas futuras e cobranças pendentes vinculadas, preservação de cobranças pagas e cobranças mensais não vinculadas; plano ativo encerrado. Criação de novas aulas/planos para aluno inativo bloqueada. |
| Página pública | Não implementada | Há entidade/repositório de modalidade e serviço de consulta de propriedade; não há controllers/fluxos de perfil, publicação, consulta pública ou analytics. SPEC e rotas contratuais existem. |
| Frontend | Fundação técnica | React 19, TypeScript, Vite, Tailwind, cliente HTTP, testes e CI. As jornadas funcionais do MVP ainda não estão concluídas. |
| Docker / CD / deploy | Planejados, não implementados | Ainda não há Dockerfile/Compose nem pipeline de CD. A CI existente valida Backend e contrato OpenAPI. |

## 2. Histórico de integração relevante

| PR | Conteúdo | Situação |
|---|---|---|
| #8 | Fundação, autenticação e professor inicial | Merged |
| #9 | Fundação React + TypeScript | Merged |
| #11 | Núcleo cadastral de alunos | Merged |
| #12 | Reativação, exportação e anonimização de alunos | Merged |
| #15 | Primeira integração do núcleo financeiro | Revertido posteriormente pelo PR #16 |
| #16 | Reversão intermediária do PR #15 | Merged |
| #17 | Restauração do Financeiro com sexta rodada de correções | Merged |
| #18 | Sincronização documental com o estado do projeto | Merged |
| #22 | Implementação da Agenda e integração com Financeiro | Merged em 21/11/2026 |
| #23 | Sincronização da documentação e planejamento Docker/CD/deploy | Merged em 21/11/2026 |
| #24 | Inativação transversal de aluno com Agenda e Financeiro | Merged em 21/11/2026; commit de referência deste documento |

As PRs #22, #23 e #24 estão integradas à `main`. Na consulta de 21/11/2026, as PRs abertas #19, #20 e #21 eram atualizações do Dependabot para GitHub Actions, não entregas funcionais do Backend.

## 3. Estado funcional integrado

### Aluno, Agenda e Financeiro

A PR #24 concluiu o caso de uso transversal de inativação:

- A operação é coordenada em `application` e executada em uma transação.
- A ordem de bloqueios implementada é Aluno → Plano → Aula → Cobrança.
- A confirmação recalcula o impacto dentro da transação; a prévia é informativa e pode ficar obsoleta.
- Aulas futuras agendadas são canceladas.
- Somente cobranças pendentes vinculadas às aulas canceladas são canceladas; cobranças pagas e cobranças mensais pendentes sem vínculo com aula são preservadas.
- O plano ativo é encerrado e o aluno é inativado.
- Novas aulas e novos planos são bloqueados para aluno inativo.
- A reativação cadastral não recria aulas, não reabre planos encerrados e não reativa cobranças canceladas.
- O histórico de aulas está disponível mesmo para aluno inativo.

A integração Agenda ↔ Financeiro também cobre criação/recorrência, remarcação e cancelamento nos fluxos definidos, usando Services públicos e coordenação transacional.

### Financeiro

O módulo oferece operações de planos por aluno, consulta/atualização/encerramento de plano, listagem/consulta/baixa/cancelamento de cobranças, exportação CSV, geração mensal agendada e serviço público para geração/ajuste/cancelamento de cobrança por aula.

As regras aprovadas para planos permanecem: criação já inicia o plano como ativo; plano encerrado não pode ser reativado manualmente; para retomar condições anteriores deve ser criado novo plano. O PATCH não altera status.

## 4. Pendências funcionais do Backend

| Área | Pendência |
|---|---|
| Professor | Implementar `PATCH /professor`, respeitando a regra de que canais públicos de contato são alterados pelo fluxo de publicação da página pública, não por esse PATCH. |
| E-mail | Integrar o provedor real (Resend, ainda candidato/planejado) e validar os fluxos de verificação, reenvio e recuperação com entrega real. O adaptador atual é `noop` e não envia mensagens. |
| Página pública | Implementar perfil, modalidades, prévia local no frontend, publicação transacional, página pública por slug e analytics, conforme SPEC e OpenAPI. |
| Conta do titular | Implementar exportação de dados e encerramento de conta. As rotas constam no OpenAPI, mas não há implementação correspondente nos controllers/serviços atuais. |
| Segurança e HTTP para hospedagem | Definir origens reais, política de cookies `SameSite`/`Secure`/domínio e HTTPS conforme topologia escolhida; validar sessão stateful e CSRF entre os domínios finais. |
| Fechamento | Executar regressão integrada dos fluxos completos, revisar contrato OpenAPI e documentação após as funcionalidades pendentes. |

A presença de rotas no `docs/api/openapi.yaml` não comprova implementação. Em particular, os caminhos de página pública e conta do titular continuam descritos no contrato, mas ainda não possuem todos os handlers correspondentes.

## 5. Banco de dados e migrations

- PostgreSQL 17 é a versão de referência; a CI utiliza PostgreSQL 17.11 via Testcontainers.
- O repositório contém V1–V5:
  - V1: schema inicial;
  - V2: integridade de planos, aulas e cobranças;
  - V3: versões legais iniciais;
  - V4: CNPJ alfanumérico;
  - V5: unicidade de cobrança mensal por plano e início de período.
- A última auditoria direta registrada do Supabase Dev, em 16/11/2026, confirmou V1–V4 aplicadas e checksums coincidentes com os arquivos SQL da `main`.
- V5 está versionada no repositório, mas não consta como aplicada no Supabase Dev na última auditoria. Sua aplicação continua condicionada à autorização explícita.
- A presença da migration no Git não deve ser usada como evidência de que ela foi executada no banco compartilhado.
- Hibernate usa `ddl-auto=validate`; Flyway fica desabilitado por padrão e só é habilitado pelo perfil de migração.

Não editar migrations já aplicadas nem executar migrations no banco compartilhado sem autorização explícita. Antes da V5, conferir novamente o histórico do Flyway, os checksums e os dados existentes.

## 6. Testes e CI

A execução **Backend CI #135**, disparada após o merge da PR #24 no commit `73f7e26504787b5d857ab5b78bdc3fb242980cd9`, concluiu com sucesso em 21/11/2026:

- `Build and test backend (PostgreSQL 17.11)`: success.
- `Validate OpenAPI contract`: success.
- Maven `verify`: **201 testes, 0 falhas, 0 erros e 0 ignorados**.
- Banco de integração: PostgreSQL 17.11 via Testcontainers.

A suíte inclui testes de API, integração transacional, concorrência e rollback para os módulos implementados. O resultado verde não valida funcionalidades ainda ausentes.

**Observação de manutenção:** os logs da execução #135 registraram aviso do Spring Framework sobre a classe interna `ClockTestConfig` em `AbstractAgendaIntegrationTest` ser ignorada como configuração padrão em alguns testes da Agenda. A suíte passou, mas vale revisar essa configuração antes de uma futura atualização do Spring Framework.

A validação OpenAPI passou; isso confirma a consistência sintática/estrutural do contrato no lint, não a existência de todos os endpoints descritos.

## 7. Infraestrutura, Docker, CD e deploy

- A aplicação usa Java 21, Spring Boot 4.1.2, Maven Wrapper e PostgreSQL.
- `application.properties` exige `DB_URL`, `DB_USERNAME` e `DB_PASSWORD`; não há fallback de banco.
- Health, liveness e readiness estão disponíveis pelo Actuator; somente health/info são expostos.
- CORS já é configurável por `CORS_ALLOWED_ORIGINS`, com origens explícitas e credenciais. O padrão atual é localhost; as origens hospedadas ainda precisam ser definidas.
- A sessão é stateful em memória, com timeout de 30 minutos. CSRF está habilitado com cookie `XSRF-TOKEN` e header `X-XSRF-TOKEN`. A política final de cookies/HTTPS depende da topologia.
- Dockerfiles, Compose e CD ainda precisam ser desenvolvidos.

**Decisão de implantação vigente (SDA-010):** a primeira implantação hospedada do Backend pode ocorrer assim que ele estiver implementado, testado e preparado, independentemente da conclusão do Frontend. Essa implantação serve a testes, integração, validação e apresentação e não fixa a infraestrutura definitiva. O Frontend pode continuar em desenvolvimento e ser hospedado separadamente. Para a apresentação final, o Compasso deverá estar implantado e validado como sistema integrado. A publicação permanece protegida por acionamento/aprovação manual; provedor e topologia continuam em aberto.

## 8. Próximo acompanhamento

A trilha individual de conclusão do Backend está detalhada no Notion em **Plano de Preparação e Desenvolvimento do Backend**. Ela expressa a prioridade individual de trabalho e não impõe uma sequência à equipe: Backend e Frontend podem continuar sendo desenvolvidos em paralelo pelos integrantes.

Ao atualizar esta fotografia, conferir sempre:
- HEAD da `main` e PRs integradas;
- execução CI associada ao HEAD atual;
- funcionalidades comprovadas por controllers/services/testes;
- diferença entre rotas do OpenAPI e handlers implementados;
- estado real do banco compartilhado, sem inferir aplicação de migrations pelo Git.

## 9. Fontes

- [README do backend](../../backend/README.md)
- [Contrato OpenAPI](../api/openapi.yaml)
- [Ordem de desenvolvimento](DEVELOPMENT-ORDER.md)
- [Plano Docker/CD/deploy](DEPLOYMENT-DOCKER-CD.md)
- [Arquitetura do backend](../architecture/BACKEND-ARCHITECTURE.md)
- [SPEC Aluno](../specs/aluno.md)
- [SPEC Agenda](../specs/agenda.md)
- [SPEC Financeiro](../specs/financeiro.md)
- [PR #22](https://github.com/IsaqueCarlos28/Compasso/pull/22)
- [PR #23](https://github.com/IsaqueCarlos28/Compasso/pull/23)
- [PR #24](https://github.com/IsaqueCarlos28/Compasso/pull/24)
