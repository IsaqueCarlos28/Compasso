# SPEC — Agenda

**Status:** implementação base, bloqueio de sobreposição e vínculo obrigatório da aula à contratação (`planoId`) integrados à `main`. A estrutura do vínculo e as regras de integridade foram introduzidas na V8.1; V10 reforça `fim_em NOT NULL` e V11 alinha a validação do vencimento mensal associada às cobranças por aula/mensais. A suíte de backend usa Testcontainers/PostgreSQL; os testes E2E de frontend com API mockada não substituem a homologação integrada, cujo registro histórico está em `docs/development/GATE-2-INTEGRATION-RECORD.md`.  
**Módulo:** `agenda`  
**Rastreabilidade:** RF16–RF21, RF61; RN01–RN14; A14; D-012.

## 0. Status de implementação

- Endpoints da seção 5 implementados em `AgendaController`, com regras em `AgendaService`.
- A tabela `AULA` já existia nas migrations V1/V2; o vínculo obrigatório a `plano_id` e as garantias relacionais correspondentes foram incorporados posteriormente na V8.1, sem criar uma nova tabela de agenda.
- Recorrência semanal materializa aulas independentes. Limite técnico de segurança: **520 ocorrências por comando** (`10 anos` de semanas), aplicado para evitar séries ilimitadas por erro de entrada. Não é limite de produto.
- Integração com Financeiro feita exclusivamente via `GeracaoCobrancaService` (previsão, consulta, lock de plano, ajuste e cancelamento de cobrança pendente por aula).
- `PATCH /aulas/{aulaId}/status` aceita `AGENDADA`, `DADA` e `FALTA`, permitindo transições reversíveis entre esses estados conforme RN06/D-006; `CANCELADA` permanece definitiva e exclusiva do endpoint de cancelamento. Transições de status não alteram cobranças.
- `AgendaService` também depende diretamente de `pagina_publica.service.ModalidadeAulaService` para validar a modalidade da aula. Essa dependência não aparece na matriz atual da SDA-001 e deve permanecer registrada como divergência arquitetural a avaliar.

## 1. Objetivo e responsabilidade

Administrar aulas individuais na agenda, incluindo criação, recorrência semanal, consulta, edição, remarcação, cancelamento e status. Uma aula pertence a um aluno. Aulas em grupo não fazem parte do MVP.

## 2. Funcionalidades do MVP

- Criar e consultar aulas.
- Pré-visualizar a criação e cobranças previstas antes de confirmar.
- Criar série semanal até uma data final.
- A apresentação combina calendário e lista paginada de aulas. O calendário representa o intervalo visível; a lista possui paginação independente, com tamanho padrão de 20 aulas por página. Ambos respeitam os mesmos filtros e devem manter consistência de ordenação e contexto. A API fornece dados por intervalo e paginação.
- Editar aula agendada.
- Remarcar a mesma aula por formulário.
- Pré-visualizar os efeitos financeiros do cancelamento.
- Cancelar definitivamente.
- Registrar dada/falta e alternar/desfazer esses dois estados conforme regras.
- Criar reposição como nova aula, sem vínculo com a aula original.

## 3. Regras de negócio

- A duração sugerida da aula vem de `duracaoMinutos` da contratação (`planoId`); o fim é sugerido pelo início + duração acordada e permanece editável. Ao criar a contratação, a modalidade fornece o default de duração, que o professor pode alterar. Alterar o default da modalidade não modifica contratações nem aulas existentes.
- **Modelo implementado (V8.1):** cada aula pertence a um aluno e identifica a contratação aplicável por `planoId`. O cliente identifica a contratação somente por `planoId`; o backend deriva `modalidadeId`, `modalidadeNome`, valor e duração da contratação. A coerência plano–aluno–professor–modalidade é garantida por integridade composta no banco, não apenas por validação Java. O plano determina condições comerciais; a aula não recalcula preço/duração consultando defaults atuais. Um professor não pode manter aulas com intervalos sobrepostos, mesmo para alunos diferentes (RN02 revisada em 01/12/2026). Horários adjacentes são permitidos quando uma aula termina exatamente no início da outra.
- **Vínculo imutável:** após a criação, `planoId` e a modalidade derivada não podem ser alterados por `PATCH /aulas/{aulaId}` nem pela remarcação. Para trocar a contratação de uma aula, cancele a aula e crie outra, respeitando as regras financeiras de cancelamento. Não existe transferência de aula entre contratações.
- **Criação e estados:** a contratação informada deve estar ativa, pertencer ao aluno e ao professor autenticado, e sua modalidade deve estar ativa para novas aulas. Aluno inativo, contratação encerrada ou modalidade inativa impedem nova aula; aulas e contratos históricos permanecem consultáveis após desativação/encerramento.
- **Encerramento da contratação:** a Agenda não cancela nem transfere aulas automaticamente. Regra aprovada: o encerramento é bloqueado com HTTP `409 Conflict` enquanto existirem aulas futuras não canceladas vinculadas à contratação; o professor deve cancelá-las ou remarcá-las antes. O sistema não transfere, recria ou cancela aulas ou cobranças automaticamente. Na interface, a ação de encerrar informa a existência de aulas futuras não canceladas vinculadas à contratação e orienta o cancelamento ou a remarcação antes de nova tentativa. O contrato não exige contagem de aulas na resposta `409`.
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
- `AULA` pertence ao professor, aluno e modalidade por chaves estrangeiras compostas e terá `plano_id` obrigatório. A migration deve criar uma chave candidata composta no plano que inclua seu identificador e o contexto professor/aluno/modalidade, e uma FK composta equivalente na aula; assim, `plano_id` e `modalidade_id` não podem divergir. Não confiar apenas na validação da aplicação.
- O contrato de criação (`AulaCreate`) recebe apenas `alunoId`, `planoId`, `inicioEm`, `fimEm`, `observacoes` e `repetirSemanalmente`; não recebe `modalidadeId`. O contrato de edição (`AulaPatch`) aceita apenas horário e observações; não aceita `planoId` nem `modalidadeId`. A resposta `Aula` inclui `planoId`, `modalidadeId` e `modalidadeNome` derivados da contratação.
- Estados de negócio incluem agendada, dada, falta e cancelada; mapear para enums HTTP `AGENDADA`, `DADA`, `FALTA`, `CANCELADA`.
- V1 possui trigger `trg_aula_cancelada_final`, que impede transição de CANCELADA para outro status. Esta trigger é proteção de integridade no PostgreSQL, não implementação do caso de uso. A aplicação continua responsável por validar e executar o cancelamento.
- Não criar tabela de recorrência como entidade permanente sem necessidade: recorrência é comando de criação que materializa aulas independentes.

## 5. API

Contrato em `docs/api/openapi.yaml`:
- `GET /aulas` por intervalo, aluno e status, com paginação `page`/`size` e ordenação `sort` já previstas no OpenAPI. A lista usa `size=20` por padrão; respeita o máximo contratual de 100. O calendário consulta o intervalo visível e pode percorrer páginas adicionais somente com limite explícito para evitar carregamento ilimitado.
- `POST /aulas/previa` calcula quantidade de aulas e cobranças previstas sem persistir nada; para plano por aula, apresenta valores e vencimentos antes da confirmação.
- `POST /aulas` cria aula única ou série semanal a partir de `planoId`, deriva a modalidade da contratação e recalcula/valida os dados da prévia antes de persistir. Não aceita `modalidadeId` no corpo.
- `GET /aulas/{aulaId}` retorna a aula com `planoId`, `modalidadeId` e `modalidadeNome`.
- `PATCH /aulas/{aulaId}` edita apenas horário e observações; `planoId` e a modalidade são imutáveis.
- `POST /aulas/{aulaId}/remarcacao` move a mesma aula e preserva o vínculo com a contratação.
- `GET /aulas/{aulaId}/cancelamento/previa` informa se há cobrança vinculada e o impacto financeiro, sem mutação.
- `POST /aulas/{aulaId}/cancelamento` executa o cancelamento após confirmação.
- `PATCH /aulas/{aulaId}/status` aceita `AGENDADA`, `DADA` e `FALTA`; cancelamento é realizado pela operação específica.

Não existe endpoint para reabrir aula cancelada nem para alterar toda uma série já criada.

## 6. Validações e erros

- Início anterior ao fim; duração positiva.
- Aluno e contratação pertencem ao professor autenticado; `planoId` é obrigatório e deve pertencer ao mesmo aluno. A modalidade é derivada da contratação e não é aceita no payload de criação/edição. A coerência também é garantida no PostgreSQL.
- A contratação deve estar ativa e a modalidade da contratação ativa para novas aulas; contratação encerrada ou modalidade inativa retornam conflito. Aulas e contratos históricos permanecem consultáveis.
- `planoId` e `modalidadeId` são imutáveis após a criação; tentativa de enviá-los em `PATCH` ou de trocá-los na remarcação é rejeitada (400/409). Para trocar, cancele a aula e crie outra.
- Encerramento de contratação com aulas futuras não canceladas é bloqueado (409) e não altera a aula nem a cobrança.
- Série semanal exige data final válida e quantidade positiva; limite técnico de segurança de 520 ocorrências por comando (aprox. 10 anos de semanas), implementado como proteção operacional (não regra de produto).
- Aula cancelada não aceita edição/remarcação nem alteração de status.
- O endpoint de status aceita `AGENDADA`, `DADA` e `FALTA`, permitindo transições reversíveis entre esses estados; `DADA` e `FALTA` só podem ser atribuídos a partir do horário de início. Retornar para `AGENDADA` não altera cobranças nem gera nova cobrança.
- O cancelamento sempre usa o caso de uso específico, que aplica a mesma confirmação e os efeitos financeiros do RF20/RF21.
- `CANCELADA` é definitiva e não pode ser reaberta por alteração de status.
- 404 para aula de outro professor; 409 para transição inválida ou conflito de horário; 400 para estrutura/formato inválido.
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
- Aula é criada somente com `planoId` de contratação ativa do aluno; a modalidade, o valor e a duração são derivados da contratação e não aceitos no payload.
- `PATCH` e remarcação preservam `planoId`/`modalidadeId`; tentativa de alterar o vínculo é rejeitada.
- Troca de contratação exige cancelar a aula e criar outra; não há transferência automática.
- Encerramento de contratação com aula futura não cancelada é bloqueado; a aula e a cobrança permanecem inalteradas.
- Não permitir sobreposição de aulas do mesmo professor. A validação deve cobrir criação, edição de horário, remarcação, reposição e todas as ocorrências de uma série; aulas canceladas não bloqueiam horários.
- Calendário e lista paginada apresentam dados coerentes para o mesmo intervalo e filtros; a lista inicia com 20 aulas por página, mantém ordenação estável e navegação entre páginas, enquanto o calendário respeita limite explícito de carregamento.
- Prévia de aula única/série apresenta quantidade e, para plano por aula, valores e vencimentos previstos sem persistência.
- Prévia de cancelamento informa impacto sobre cobrança pendente ou paga sem mutação.
- A criação efetiva recalcula os valores e vencimentos; não confia cegamente na prévia.
- Série semanal cria contagem correta e ocorrências independentes; qualquer conflito com aula existente ou entre ocorrências da própria série rejeita a série inteira, sem persistência parcial.
- Criação/edição/remarcação concorrentes não podem gravar duas aulas sobrepostas para o mesmo professor; validar no backend de forma segura contra corrida.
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

- **Concluído:** a regra RN02 de bloqueio de sobreposição foi implementada na reestruturação (OpenAPI, backend, prévia, persistência segura sob concorrência com lock pessimista e testes de integração).
- **Concluído:** a validação de modalidade está alinhada ao novo estado interno: somente modalidades ativas podem ser usadas em novas contratações; aulas novas apontam para uma contratação válida do aluno e da modalidade. Aulas existentes e contratos históricos permanecem consultáveis mesmo após desativação.
- **Resolvido (07/12/2026):** o schema `Aula` do OpenAPI e `AulaResponse` agora descrevem a mesma estrutura, incluindo `planoId` e `modalidadeNome`. O nome é derivado da modalidade da contratação em uma única consulta por página (sem N+1) e, como em cobranças, reflete o nome atual do catálogo (não é snapshot histórico); permanece disponível após desativação da modalidade e anonimização do aluno. O frontend tipa ambos como obrigatórios.
- **Resolvido no contrato-alvo:** a criação de aula identifica a contratação apenas por `planoId`; `modalidadeId` e `modalidadeNome` são derivados e imutáveis após a criação. `AulaPatch` não expõe `planoId` nem `modalidadeId`; `modalidadeId` em PATCH é rejeitado com 400. Para trocar a contratação, cancelar a aula e criar outra. A migration cria o vínculo obrigatório diretamente no novo modelo; não haverá backfill de aulas/planos legados, pois todos os registros atuais do banco serão descartados conforme autorização documentada no plano de reestruturação.
- **Regra aprovada de encerramento:** o destino das aulas futuras ao encerrar/trocar uma contratação é definido: o encerramento é bloqueado com 409 enquanto houver aulas futuras não canceladas, e o sistema nunca transfere ou cancela aulas automaticamente. O professor deve cancelar ou remarcar antes. A Agenda não implementa transferência automática de aulas entre contratações.
- A regra de não sobreposição vale para todos os registros criados após a migração: novas criações e alterações de horário devem respeitá-la. Não haverá aulas antigas no banco a preservar durante essa transição.
- Não há pendências específicas adicionais do escopo original da Agenda identificadas nesta atualização. A integração de inativação/reativação de alunos e histórico de aulas deve permanecer alinhada às SPECs de aluno e financeiro e ao contrato OpenAPI.
