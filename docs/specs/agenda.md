# SPEC — Agenda

**Status:** implementação do Backend integrada à `main`; branch `feature/backend-agenda` e seus resultados são histórico de implementação, não estado atual.  
**Módulo:** `agenda`  
**Rastreabilidade:** RF16–RF21, RF61; RN01–RN14; A14; D-012.

## 0. Status de implementação

- Endpoints da seção 5 implementados em `AgendaController`, com regras em `AgendaService`.
- Persistência usa a tabela `AULA` existente (migrations V1/V2); nenhuma migration nova foi necessária.
- Recorrência semanal materializa aulas independentes. Limite técnico de segurança: **520 ocorrências por comando** (`10 anos` de semanas), aplicado para evitar séries ilimitadas por erro de entrada. Não é limite de produto.
- Integração com Financeiro feita exclusivamente via `GeracaoCobrancaService` (previsão, consulta, lock de plano, ajuste e cancelamento de cobrança pendente por aula).
- `PATCH /aulas/{aulaId}/status` aceita `AGENDADA`, `DADA` e `FALTA`, permitindo transições reversíveis entre esses estados conforme RN06/D-006; `CANCELADA` permanece definitiva e exclusiva do endpoint de cancelamento. Transições de status não alteram cobranças.
- `AgendaService` também depende diretamente de `pagina_publica.service.ModalidadeAulaService` para validar a modalidade da aula. Essa dependência não aparece na matriz atual da SDA-001 e deve permanecer registrada como divergência arquitetural a avaliar.

## 1. Objetivo e responsabilidade

Administrar aulas individuais na agenda, incluindo criação, recorrência semanal, consulta, edição, remarcação, cancelamento e status. Uma aula pertence a um aluno. Aulas em grupo são representadas por aulas individuais de alunos diferentes no mesmo horário.

## 2. Funcionalidades do MVP

- Criar e consultar aulas.
- Pré-visualizar a criação e cobranças previstas antes de confirmar.
- Criar série semanal até uma data final.
- Visões diária/semanal são responsabilidade da apresentação; API fornece dados por intervalo.
- Editar aula agendada.
- Remarcar a mesma aula por formulário.
- Pré-visualizar os efeitos financeiros do cancelamento.
- Cancelar definitivamente.
- Registrar dada/falta e alternar/desfazer esses dois estados conforme regras.
- Criar reposição como nova aula, sem vínculo com a aula original.

## 3. Regras de negócio

- Duração padrão 60 minutos; fim sugerido pelo início + 60 minutos e editável (RN01).
- Cada aula pertence a um aluno. Aulas no mesmo horário são permitidas; não implementar bloqueio de sobreposição (RN02).
- Local não é campo específico; professor registra em observações (RN04).
- Aluno inativo não pode receber novas aulas. A validação ocorre no backend, independentemente do frontend.
- Repetição cria uma aula por semana até a data final. Antes de confirmar, informar quantidade de aulas e, no plano por aula, quantidade de cobranças previstas (RF61).
- Depois de criadas, ocorrências são independentes: editar/remarcar/cancelar uma não altera as demais (RN05).
- Aula pode ser marcada dada/falta a partir do horário de início. Dada e falta podem ser trocadas entre si ou desfeitas (RN06).
- Falta é cobrada; mudança entre dada/falta não altera cobrança (RN08).
- Cancelamento é definitivo; não reabrir nem reagendar a mesma aula (RN10).
- Reposição é nova aula, sem vínculo com original. Para cancelamento avisado pelo aluno, regra de negócio prevê até 30 dias, mas sistema não valida o prazo. Quando professor cancela, ele é responsável por repor (RN11, RN13).
- Remarcação move a mesma aula; cobrança pendente vinculada acompanha nova data na mesma transação; cobrança paga não muda.
- Cancelar aula com cobrança pendente de plano por aula exige cancelamento da cobrança na mesma transação. Plano mensal não muda por cancelamento de aula.
- Ordem de locks para operações financeiras associadas: plano, aula, cobrança.

## 4. Modelo e persistência

A14:
- `AULA` pertence ao professor, aluno e modalidade por chaves estrangeiras compostas.
- Estados de negócio incluem agendada, dada, falta e cancelada; mapear para enums HTTP `AGENDADA`, `DADA`, `FALTA`, `CANCELADA`.
- V1 possui trigger `trg_aula_cancelada_final`, que impede transição de CANCELADA para outro status. Esta trigger é proteção de integridade no PostgreSQL, não implementação do caso de uso. A aplicação continua responsável por validar e executar o cancelamento.
- Não criar tabela de recorrência como entidade permanente sem necessidade: recorrência é comando de criação que materializa aulas independentes.

## 5. API

Contrato em `docs/api/openapi.yaml`:
- `GET /aulas` por intervalo, aluno e status.
- `POST /aulas/previa` calcula quantidade de aulas e cobranças previstas sem persistir nada; para plano por aula, apresenta valores e vencimentos antes da confirmação.
- `POST /aulas` cria aula única ou série semanal e recalcula/valida os dados da prévia antes de persistir.
- `GET /aulas/{aulaId}`.
- `PATCH /aulas/{aulaId}` edita aula.
- `POST /aulas/{aulaId}/remarcacao`.
- `GET /aulas/{aulaId}/cancelamento/previa` informa se há cobrança vinculada e o impacto financeiro, sem mutação.
- `POST /aulas/{aulaId}/cancelamento` executa o cancelamento após confirmação.
- `PATCH /aulas/{aulaId}/status` aceita `AGENDADA`, `DADA` e `FALTA`; cancelamento é realizado pela operação específica.

Não existe endpoint para reabrir aula cancelada nem para alterar toda uma série já criada.

## 6. Validações e erros

- Início anterior ao fim; duração positiva.
- Aluno e modalidade pertencem ao professor autenticado.
- Série semanal exige data final válida e quantidade positiva; limite técnico de segurança de 520 ocorrências por comando (aprox. 10 anos de semanas), implementado como proteção operacional (não regra de produto).
- Aula cancelada não aceita edição/remarcação nem alteração de status.
- O endpoint de status aceita `AGENDADA`, `DADA` e `FALTA`, permitindo transições reversíveis entre esses estados; `DADA` e `FALTA` só podem ser atribuídos a partir do horário de início. Retornar para `AGENDADA` não altera cobranças nem gera nova cobrança.
- O cancelamento sempre usa o caso de uso específico, que aplica a mesma confirmação e os efeitos financeiros do RF20/RF21.
- `CANCELADA` é definitiva e não pode ser reaberta por alteração de status.
- 404 para aula de outro professor; 409 para transição inválida; 400 para estrutura/formato inválido.
- Rejeitar propriedades desconhecidas.

## 7. Segurança e isolamento

Todas as operações exigem sessão. Consultas e mutações sempre escopadas ao professor da sessão. Nunca aceitar professorId como fonte de autorização.

## 8. Transações e dependências

- Agenda depende de professor, aluno, financeiro e `pagina_publica` por Services públicos. Em particular, `AgendaService` usa `ModalidadeAulaService` para validar modalidade; essa dependência Agenda → Página pública está presente no código, mas não está refletida na matriz da SDA-001 e requer avaliação arquitetural.
- Agenda pode acionar financeiro; financeiro não chama agenda.
- Criar série e respectivas cobranças por aula deve ser atômico quando uma falha inviabiliza o conjunto aprovado.
- Remarcar e atualizar cobrança pendente são uma transação.
- Cancelar aula e cobrança pendente correspondente são uma transação.
- Locks financeiros em ordem: plano → aula → cobrança; os fluxos de criação/inativação podem adquirir locks de conta/aluno antes dessa sequência, conforme o caso de uso.
- A trigger PostgreSQL é defesa adicional de integridade. Se ela rejeitar uma transição, traduzir para conflito de estado sem expor SQL/stack trace.

## 9. Testes e critérios de aceite

- Duração sugerida 60 min, editável.
- Aulas simultâneas são permitidas.
- Prévia de aula única/série apresenta quantidade e, para plano por aula, valores e vencimentos previstos sem persistência.
- Prévia de cancelamento informa impacto sobre cobrança pendente ou paga sem mutação.
- A criação efetiva recalcula os valores e vencimentos; não confia cegamente na prévia.
- Série semanal cria contagem correta e ocorrências independentes.
- Remarcação preserva ID da aula e atualiza somente cobrança pendente.
- Cobrança paga permanece inalterada.
- Cancelamento mantém histórico e cancela cobrança pendente por aula atomicamente.
- Trigger impede reabertura mesmo se atualização tentar contornar Service.
- Transições reversíveis AGENDADA/DADA/FALTA cobertas, incluindo desfazer para AGENDADA; DADA/FALTA só a partir do início; nenhuma transição de status altera cobranças e desfazer não gera nova cobrança.
- Concorrência remarcação x cancelamento coberta com assertivas rigorosas: sem 404 inesperado, cancelamento prevalece, aula termina CANCELADA e cobrança pendente cancelada.
- Rollback financeiro comprovado por integração (PostgreSQL/Testcontainers): falha na geração de série, no ajuste de remarcação e no cancelamento financeiro não deixa estado parcial.
- Reposição gera nova aula sem vínculo com origem.
- Isolamento entre professores testado.

## 10. Pendências

- Não há pendências específicas do escopo da Agenda identificadas nesta atualização. A integração de inativação/reativação de alunos e histórico de aulas deve permanecer alinhada às SPECs de aluno e financeiro e ao contrato OpenAPI.

## 11. Histórico de validação da entrega inicial

Os dados abaixo documentam a validação da entrega original da Agenda na PR #22. São evidências históricas daquela versão e não representam a suíte, o SHA ou o estado atual da `main`.

- SHA de referência: `bb074d6e9ee13a64d0d1e75d1cc71594dba2d79c` (PR #22, `feature/backend-agenda`).
- Local (PostgreSQL 17.11/Testcontainers): `AgendaApiTest` + `AgendaFinanceiroIntegrationTest` + `AgendaRollbackIntegrationTest` = **32 testes, 0 falhas, 0 erros, 0 ignorados**; suíte completa backend = **189 testes, 0 falhas, 0 erros, 0 ignorados**.
- OpenAPI: `npx --yes @redocly/cli@1.34.5 lint docs/api/openapi.yaml` — válido, 0 erros, 8 warnings preexistentes.
- CI PR #22 — execução **#121** (21/11/2026), após o commit documental `3bdeb0740985a5da15259a56d59fef58a8d7c048`: Build and test backend (PostgreSQL 17.11) **pass** e Validate OpenAPI contract **pass**. A suíte executou **189 testes, 0 falhas, 0 erros e 0 ignorados**, incluindo os 32 testes específicos da Agenda (18 API, 11 integração Agenda/Financeiro e 3 rollback). O job GitGuardian não consta nessa execução; não declarar aprovação desse scanner com base nela.
- Schema/enum verificados: `aula.status` usa `agendada`, `dada`, `falta`, `cancelada` (migrations V1/V2).

