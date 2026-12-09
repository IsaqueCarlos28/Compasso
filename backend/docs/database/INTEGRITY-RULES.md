# Regras de integridade de planos, aulas e cobranças

As regras abaixo descrevem as garantias aplicadas pelo PostgreSQL nas migrations Flyway. A aplicação continua responsável pelas operações de negócio; as triggers verificam se os dados persistidos respeitam as regras. **Status:** regras estruturais vigentes no schema versionado da `main` (V1–V11, incluindo V8.1). Esta descrição acompanha as migrations do repositório e a validação automatizada com PostgreSQL 17.11; não comprova que V8.1–V11 estejam aplicadas no Supabase remoto. A última auditoria direta documentada do Supabase Dev (24/11/2026) observou V1–V7.

## Planos

- Um plano ativo sem cobranças pode ter suas configurações financeiras alteradas.
- Depois que qualquer cobrança for criada, as configurações originais ficam protegidas.
- Um plano encerrado não pode ser reativado; a data de encerramento pode ser corrigida sem reabrir o plano.
- Para mudar as condições financeiras, a aplicação encerra o plano anterior e cria outro. As cobranças existentes continuam vinculadas ao plano original.

No modelo legado V1–V7, as configurações protegidas do plano eram periodicidade, valor, dia de vencimento, prazo de vencimento e data de início. No modelo vigente introduzido pela V8.1, são frequência de cobrança, valor, duração, dia de vencimento, prazo e início; a modalidade da contratação é imutável desde sua criação.

## Exclusão de registros

- O papel `compasso_runtime` não pode excluir planos nem cobranças. Planos encerrados e cobranças canceladas permanecem como registros históricos; operações de negócio usam os estados previstos, sem apagar esses registros.

## Cobranças

- A cobrança deve pertencer ao mesmo aluno, professor e plano.
- O valor deve ser igual ao valor registrado no plano de origem.
- Plano mensal: a cobrança não pode apontar para uma aula; período e vencimento devem corresponder ao ciclo individual ancorado no início original do plano. O vencimento é a primeira data com o dia configurado igual ou posterior ao início do ciclo; se o dia cair antes, usa o mesmo dia no mês seguinte, com ajuste de fim de mês (V11).
- Plano por aula: a cobrança precisa apontar para uma aula do mesmo aluno e professor; período e vencimento são calculados a partir da data local da aula em `America/Sao_Paulo`.
- Uma cobrança paga é final. Apenas descrição e forma de pagamento podem ser alteradas.
- Uma cobrança cancelada é imutável para operações financeiras ordinárias. A única exceção é a anonimização RF40: a migration V7 permite limpar `descricao` (valor não nulo → `NULL`) sem alterar status, vínculos, valor, datas, forma de pagamento ou qualquer outro dado financeiro. Essa exceção controlada não reabre nem modifica a cobrança. A V11 redefine a mesma função para alinhar a validação do vencimento mensal à regra vigente da aplicação, sem remover as demais invariantes.
- Uma cobrança pendente de aula pode acompanhar uma remarcação, mas a aula e a cobrança devem ser atualizadas na mesma transação.
- Cancelar uma aula com cobrança pendente exige cancelar a cobrança na mesma transação.
- Cobranças pagas não acompanham remarcações posteriores.

O banco não cria, cancela ou remarca cobranças automaticamente. Essas operações continuam sendo responsabilidade da aplicação.

## Modelo vigente introduzido pela V8.1

- Um aluno pode manter planos ativos para modalidades diferentes, mas somente um plano ativo por combinação `(aluno_id, modalidade_id)`.
- Cada plano referencia uma modalidade do mesmo professor e armazena frequência, valor e duração acordados. Alterações nos defaults da modalidade não propagam para o plano.
- Cada aula exige `plano_id` e `modalidade_id`; uma FK composta garante que plano, aluno, professor e modalidade correspondam exatamente.
- Uma cobrança vinculada a aula deve usar o mesmo plano referenciado pela aula. A FK composta de pagamento para aula e a trigger de validação reforçam essa regra.
- A unicidade mensal passa a ser por plano e início do período (`uq_pagamento_plano_periodo_inicio_mensal`, V5). O índice antigo por aluno/período (`uq_pagamento_aluno_periodo_ativo`) é removido para permitir cobranças simultâneas de modalidades diferentes.
- Cópias de serviços da Página pública pertencem somente a `perfil_publico`; não guardam ID/FK da modalidade interna. Os tipos `PARTICULAR`/`GRUPO` ficam em tabela filha e cada cópia deve possuir ao menos um tipo.
- A V8.1 preserva `flyway_schema_history`, os papéis `compasso_runtime`/`compasso_migrator`, seus grants, schema e objetos estruturais, embora reinicialize intencionalmente os dados das tabelas de aplicação listadas na própria migration.

## Triggers e garantias reais (V2, V7 e V11)

- **`validar_e_proteger_pagamento`** (`trg_pagamento_validar_integridade`, `BEFORE INSERT OR UPDATE ON pagamento`, por linha): valida consistência da cobrança com plano/aula/aluno/professor, valor, periodicidade, período e vencimento. Bloqueia o plano com `SELECT ... FOR UPDATE`; para cobrança por aula, bloqueia a aula vinculada com `SELECT ... FOR UPDATE` e valida status/pertencimento da aula e coerência de datas. Em `UPDATE`, aplica regras de imutabilidade/transição (ex.: cobrança cancelada imutável; cobrança paga com campos financeiros protegidos; restrições de alteração conforme tipo de plano/status). **Garante** integridade estrutural e serialização no acesso a plano/aula durante operações em `pagamento`. **Depende da aplicação** para orquestrar casos de uso, decidir transições permitidas e, quando exigido por operações de Agenda, atualizar aula e cobrança na mesma transação.
- **V7 — exceção de anonimização RF40:** substitui `validar_e_proteger_pagamento()` para permitir exclusivamente a limpeza de `descricao` em cobrança já cancelada, mantendo todos os demais campos protegidos. A alteração não libera transições de status, edição financeira ou reemissão.
- **`verificar_integridade_aula_pagamento`** (`trg_aula_integridade_pagamento`, constraint trigger `AFTER UPDATE OF inicio_em, status ON aula`, `DEFERRABLE INITIALLY DEFERRED`, por linha): verifica no **commit** o estado final. Se a aula ficou `cancelada`, não pode existir cobrança `pendente` vinculada. Se a aula foi remarcada (não cancelada), cobranças `pendentes` de plano `por_aula` devem ter período/vencimento compatíveis com a data local da aula e o prazo do plano. **Garante** que inconsistências finais aula↔cobrança pendente não sejam confirmadas. **Depende da aplicação/Agenda** para realizar, na mesma transação, as atualizações necessárias (ex.: cancelar cobrança pendente ao cancelar aula; ajustar cobrança pendente ao remarcar).

## Ordem de bloqueios nas transações

Para reduzir o risco de deadlocks, os fluxos que alteram conta/aluno e cobrança seguem a ordem global **Conta → Aluno → Plano → Aula → Cobrança**. Quando o fluxo não exige lock de conta/aluno, aplica-se a sequência financeira **Plano → Aula → Cobrança**. A aplicação deve seguir a ordem pertinente ao caso de uso:

1. Bloquear o plano com `SELECT ... FOR UPDATE`.
2. Se a cobrança estiver vinculada a uma aula, bloquear a aula com `SELECT ... FOR UPDATE`.
3. Se a cobrança já existir, bloquear a cobrança com `SELECT ... FOR UPDATE`.
4. Executar as alterações necessárias dentro da mesma transação.

### Garantias envolvendo Aula por fluxo (estado atual)

- **Geração de cobrança por aula (`INSERT` em `pagamento`):** a Agenda solicita primeiro o lock do **Plano** ao Financeiro (`bloquearPlanoAtivoDoAluno`), cria a aula e chama `gerarCobrancaPorAula`; o Financeiro confirma o lock do plano, bloqueia a **Aula** (`AulaRepository`, `SELECT ... FOR UPDATE`) e insere a cobrança de forma atômica/idempotente (`ON CONFLICT DO NOTHING`). A ordem efetiva é Plano → Aula → Cobrança. **Garantia:** consistência do vínculo e serialização no banco, com `validar_e_proteger_pagamento` validando/bloqueando regras definitivas na inserção. As triggers do PostgreSQL permanecem responsáveis por garantias adicionais de integridade.
- **Baixa e cancelamento de cobrança vinculada a aula (`UPDATE` de status em `pagamento`):** o Financeiro adquire lock de **Plano**, lock de **Aula** quando aplicável e lock de **Cobrança**, revalidando estado/vínculo após os bloqueios. Ao persistir, `validar_e_proteger_pagamento` bloqueia a aula (`FOR UPDATE`) e revalida regras do vínculo financeiro; `verificar_integridade_aula_pagamento` impõe consistência final em alterações de aula (adiada ao commit). **Garantia:** validação/serialização no banco durante a atualização da cobrança; as triggers permanecem garantias definitivas para regras de vínculo e consistência final.
- **Cobranças mensais (sem aula):** não há etapa de bloqueio de Aula; aplica-se a ordem Plano → Cobrança quando aplicável.
- **Operações de Agenda (cancelamento/remarcação/edição de aula):** implementadas no módulo Agenda via `GeracaoCobrancaService`. Quando há cobrança relacionada, a Agenda solicita primeiro o lock do Plano ao Financeiro, depois bloqueia a Aula e por fim solicita ao Financeiro o lock/ajuste ou cancelamento da Cobrança. Aula e cobrança pendente são atualizadas na mesma transação. `verificar_integridade_aula_pagamento` impõe a consistência final no commit.

**Integração implementada:** o módulo Agenda consome o Service público do Financeiro (`GeracaoCobrancaService`) para previsão, consulta, bloqueio de plano, ajuste e cancelamento de cobrança pendente por aula. Nos fluxos de escrita que envolvem cobrança, a Agenda bloqueia conta/aluno quando aplicável, solicita primeiro ao Financeiro o lock do plano, depois bloqueia a aula e por fim solicita o lock/alteração da cobrança. A ordem efetiva é Plano → Aula → Cobrança; a responsabilidade é dividida entre Agenda (estado da aula) e Financeiro (plano/cobrança), dentro da mesma transação. O Financeiro não depende do módulo Agenda.

Na remarcação, o módulo Agenda atualiza a aula e a cobrança pendente na mesma transação. A trigger adiada `verificar_integridade_aula_pagamento` verifica a consistência no commit; se uma das atualizações faltar ou terminar com datas divergentes, toda a transação é revertida.

Na operação de cancelamento da aula, o módulo Agenda atualiza o status da aula e cancela a cobrança pendente na mesma transação.

Esses bloqueios duram até o fim da transação. Não devem ser mantidos enquanto a aplicação aguarda interação do usuário ou realiza chamadas externas.

### Idempotência e unicidade estrutural de cobranças

- **Mensal:** geração idempotente via inserção atômica `INSERT ... ON CONFLICT DO NOTHING` sobre `uq_pagamento_plano_periodo_inicio_mensal (plano_id, periodo_inicio) WHERE aula_id IS NULL` (V5), que torna explícita a unicidade por plano/início de período para cobranças mensais (**qualquer status, inclusive `cancelado`**). `uq_pagamento_aluno_periodo_ativo` (V1, ativa e sem aula, por aluno/período) permanece como proteção complementar contra sobreposição no escopo do aluno. **Regra aprovada:** uma cobrança mensal cancelada permanece como registro histórico final e imutável; o gerador automático não pode criar outra cobrança para o mesmo `plano_id` e `periodo_inicio`, mesmo que a cobrança existente esteja cancelada (existência considerada independentemente do status). A reemissão, caso seja necessária futuramente, deverá ser um caso de uso explícito e auditável, fora do gerador automático.
- **Por aula:** idempotência para cobranças ativas por `uq_pagamento_aula_ativo (aula_id) WHERE status IN ('pendente','pago')` com inserção atômica; cobranças já existentes para a aula (inclusive canceladas) são tratadas como não geráveis novamente no serviço. Conflitos/violações de integridade não relacionados à idempotência esperada não são convertidos em sucesso.

## Escopo

Estas regras não implementam agrupamento operacional de alunos, cobrança coletiva, rateio de valores ou bloqueio de sobreposição de períodos. Cada aluno continua sendo administrado individualmente no MVP.
