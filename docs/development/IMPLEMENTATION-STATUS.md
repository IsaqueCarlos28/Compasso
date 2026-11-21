# Estado da implementação — Compasso

**Data de referência:** 21/11/2026  
**Branch de referência:** `main`  
**Commit funcional de referência:** `39bd410eef6ef167420db39b5ad0cbc7e5b33bb4` (merge da PR #22, em 21/11/2026). A implementação da Agenda e os fluxos de integração Agenda/Financeiro cobertos pela PR #22 já estão integrados à `main`.  
**Escopo:** fotografia técnica do código e das validações disponíveis. Requisitos, MVP e decisões de produto continuam no Notion.

> Este documento é um retrato datado. Atualize-o quando módulos forem integrados à `main`, e não apenas quando uma SPEC ou endpoint for planejado. Não confunda decisão documentada com funcionalidade implementada.

## 1. Resumo por área

| Área | Estado | Evidência e limite |
|---|---|---|
| Fundação backend | Implementada | Configuração Spring, infraestrutura compartilhada, Problem Details, validação, correlação e UUIDv7. |
| Usuário/autenticação | Implementada com dependência externa pendente | Cadastro, verificação, login/logout, sessão, recuperação, reenvio e aceite legal. Provedor real de e-mail ainda não integrado; padrão `noop`. |
| Professor | Parcial | Criação coordenada no cadastro e `GET /professor`; `PATCH /professor` não implementado. |
| Aluno | Parcial | Cadastro, consulta, filtro, edição, reativação cadastral, exportação CSV e anonimização. Permanecem pendentes a inativação e seus efeitos sobre aulas/Agenda/Financeiro, os efeitos transversais da reativação e o histórico de aulas. |
| Financeiro | Núcleo implementado | Planos, cobranças, geração mensal, geração por aula via serviço público, baixa, cancelamento e exportação CSV. |
| Agenda | Implementada e integrada à `main` (PR #22) | Endpoints e regras implementados conforme `docs/specs/agenda.md` (RN06 com transições reversíveis AGENDADA/DADA/FALTA; CANCELADA definitiva). 32 testes específicos da Agenda aprovados; integração com Financeiro via `GeracaoCobrancaService`. |
| Integração Agenda/Financeiro | Implementada nos fluxos cobertos pelo PR #22 | Criação/recorrência, remarcação e cancelamento usam contrato público do Financeiro com atomicidade/locks conforme arquitetura; cenários transversais específicos permanecem em etapas separadas. |
| Página pública | Não implementada | SPEC/contrato existem; perfil público, modalidades, prévia/publicação e analytics ainda pendentes. |
| Frontend | Fundação técnica | React 19, TypeScript, Vite, Tailwind, strict mode, ferramentas de qualidade, testes, CI e cliente HTTP. Telas e jornadas do MVP ainda não implementadas. |

## 2. Histórico de integração relevante

| PR | Conteúdo | Situação |
|---|---|---|
| #8 | Fundação, autenticação e professor inicial | Merged |
| #9 | Fundação React + TypeScript | Merged |
| #11 | Núcleo cadastral de alunos | Merged |
| #12 | Reativação, exportação e anonimização de alunos | Merged |
| #15 | Primeira integração do núcleo financeiro | Revertido posteriormente pelo PR #16 |
| #16 | Reversão intermediária do PR #15 | Merged |
| #17 | Restauração do Financeiro com sexta rodada de correções | Merged; Financeiro presente na `main` |
| #18 | Sincronização documental com o estado do projeto | Merged; commit de referência atual |
| #22 | Implementação do módulo Agenda com integração Financeiro | Merged em 21/11/2026; merge commit `39bd410eef6ef167420db39b5ad0cbc7e5b33bb4` |

A PR #18 atualizou documentação de entrada e estado técnico. Seus checks de segurança, testes do backend e validação OpenAPI foram reportados como aprovados. A consulta de status checks diretamente no commit de merge `5eb2c0b` não retornou status associado; portanto, não se declara uma nova execução de CI nesse HEAD.

## 3. Financeiro e integração Agenda ↔ Financeiro

O módulo Financeiro expõe operações de planos por aluno, consulta/atualização/encerramento de plano, listagem/consulta de cobranças, baixa, cancelamento e exportação CSV. O serviço também oferece geração mensal agendada e contrato público para geração/ajuste/cancelamento de cobrança por aula.

Na `main`, após o merge da PR #22, a integração Agenda ↔ Financeiro está implementada nos fluxos necessários à Agenda: criação/recorrência, remarcação e cancelamento coordenados transacionalmente com o Financeiro via `GeracaoCobrancaService`. Cobranças pagas são preservadas; alterações de status da aula não alteram cobranças. Testes de rollback e concorrência estão implementados; a execução #121 da CI do PR validou a suíte backend e OpenAPI no contexto do PR.

**Pendências transversais (não concluídas pelo PR #22):** implementar a inativação de alunos e seus efeitos sobre aulas, Agenda e Financeiro; definir e implementar os efeitos correspondentes nos fluxos de reativação; e disponibilizar o histórico de aulas. A operação cadastral básica de reativação já está implementada pelo núcleo de Aluno (PR #12). Não confundir essa operação isolada com a conclusão dos casos de uso transversais.

A sexta rodada do Financeiro corrigiu coordenação de bloqueios e idempotência no PostgreSQL. Regra de bloqueio: Plano → Aula (quando aplicável) → Cobrança. A unicidade mensal foi reforçada pela migration V5 (versionada, não aplicada no Supabase compartilhado).

## 4. Banco de dados e migrations

- PostgreSQL 17 é a versão de referência; Testcontainers utiliza PostgreSQL 17.11.
- O repositório contém V1–V5:
  - V1: schema inicial;
  - V2: integridade de planos, aulas e cobranças;
  - V3: versões legais iniciais;
  - V4: CNPJ alfanumérico;
  - V5: unicidade de cobrança mensal por plano e início de período.
- Auditoria direta do Supabase Dev em **16/11/2026** confirmou V1–V4 aplicadas com sucesso e checksums coincidentes com os quatro arquivos SQL da `main`.
- V5 **não está aplicada** no banco compartilhado. A pré-validação encontrou zero duplicidades; a aplicação continua bloqueada até autorização explícita.
- A A14 vigente no Notion é a versão 3.4. A V1 tem origem em versão anterior do modelo; mudanças posteriores são registradas em migrations subsequentes. Não deduza o estado do banco compartilhado apenas pela presença das migrations no Git.

Não executar migrations no banco compartilhado apenas porque existem no repositório. Conferir histórico do Flyway, compatibilidade e dados existentes e seguir o procedimento autorizado descrito em `backend/README.md`.

## 5. Testes e CI

- Execução local/CI confirmada para o SHA `bb074d6e9ee13a64d0d1e75d1cc71594dba2d79c` (PR #22, branch `feature/backend-agenda`): **189 testes backend**, **0 falhas**, **0 erros**, **0 ignorados**; **32 testes específicos da Agenda** aprovados. Banco: **PostgreSQL 17.11/Testcontainers**. Validação OpenAPI aprovada (`redocly lint`, 0 erros, 8 warnings preexistentes).
- CI do PR #22 — execução **#121** (21/11/2026), disparada após o commit documental `3bdeb0740985a5da15259a56d59fef58a8d7c048`: `Build and test backend (PostgreSQL 17.11)` **pass** e `Validate OpenAPI contract` **pass**. O job de backend executou **189 testes, 0 falhas, 0 erros e 0 ignorados**, incluindo 32 testes específicos da Agenda (`AgendaApiTest` 18, `AgendaFinanceiroIntegrationTest` 11, `AgendaRollbackIntegrationTest` 3). O job GitGuardian não consta nessa execução; não há aprovação desse scanner a registrar para ela.
- O PR #17 registrou anteriormente 39/39 testes direcionados do Financeiro e 157/157 testes da suíte backend aprovados localmente; esses números são históricos e não substituem a execução atual do PR #22.
- As validações citadas não cobrem funcionalidades ainda não implementadas. Novos módulos/fluxos transversais exigirão seus próprios testes.
- O contrato OpenAPI é a especificação HTTP; não prova, por si só, a existência de todos os endpoints fora do escopo implementado.

## 6. Próximas entregas técnicas

1. Fechar os casos transversais remanescentes entre Aluno, Agenda e Financeiro, especialmente inativação/reativação e histórico de aulas.
2. Completar operações pendentes do backend, incluindo edição do perfil do professor e fluxos de conta, conforme escopo do MVP.
3. Desenvolver as telas/jornadas funcionais do frontend consumindo o contrato OpenAPI.
4. Implementar página pública, prévia/publicação e analytics.
5. Integrar provedor real de e-mail e concluir os ajustes de segurança necessários à topologia escolhida.
6. Executar testes ponta a ponta, regressão, acessibilidade e validação com o professor após a integração funcional. A preparação de Docker/CD pode avançar em paralelo quando os componentes necessários estiverem estáveis.
7. Desenvolver a conteinerização Docker (imagens, configuração e execução reproduzível; Compose para os serviços necessários ao desenvolvimento/testes).
8. Desenvolver CD: empacotamento/publicação versionada dos artefatos e pipeline de entrega com aprovação manual para produção. Não efetuar deploy de produção antecipado.
9. Na etapa de apresentação/entrega, configurar o ambiente final, autorizar e executar o deploy de produção, validar health checks e documentar rollback.
10. Revisar e, mediante autorização explícita, aplicar V5 no Supabase Dev.

## 7. Entrega, Docker, CD e deploy

- Docker é uma entrega de engenharia durante o desenvolvimento: criar imagens reproduzíveis para os componentes necessários e uma configuração Compose para desenvolvimento/testes, sem incluir segredos nas imagens ou no repositório.
- CD (Continuous Delivery) deve automatizar a preparação, versionamento e disponibilização dos artefatos. A publicação de uma versão pronta pode ser automatizada, mas o deploy em produção deve permanecer protegido por aprovação/acionamento manual.
- **Decisão de entrega:** o deploy de produção será realizado somente na preparação para a apresentação e entrega do PI. Até lá, priorizar execução local/dev, CI, testes, Docker e preparação da pipeline; não antecipar publicação em produção.
- O provedor e a topologia de hospedagem permanecem a definir; esta decisão posterga o momento do deploy, não escolhe um fornecedor.

## 8. Fontes

- [README do backend](../../backend/README.md)
- [Contrato OpenAPI](../api/openapi.yaml)
- [Ordem de desenvolvimento](DEVELOPMENT-ORDER.md)
- [Arquitetura do backend](../architecture/BACKEND-ARCHITECTURE.md)
- [SPEC Financeiro](../specs/financeiro.md)
- [SPEC Agenda](../specs/agenda.md)
- [PR #17](https://github.com/IsaqueCarlos28/Compasso/pull/17)
- [PR #18](https://github.com/IsaqueCarlos28/Compasso/pull/18)
