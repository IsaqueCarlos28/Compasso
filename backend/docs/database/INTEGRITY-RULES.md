# Regras de integridade de planos, aulas e cobranças

As regras abaixo são aplicadas pelo PostgreSQL nas migrations Flyway. A aplicação continua responsável pelas operações de negócio; as triggers verificam se os dados persistidos respeitam as regras.

## Planos

- Um plano ativo sem cobranças pode ter suas configurações financeiras alteradas.
- Depois que qualquer cobrança for criada, as configurações originais ficam protegidas.
- Um plano encerrado não pode ser reativado; a data de encerramento pode ser corrigida sem reabrir o plano.
- Para mudar as condições financeiras, a aplicação encerra o plano anterior e cria outro. As cobranças existentes continuam vinculadas ao plano original.

São configurações protegidas: periodicidade, valor, dia de vencimento, prazo de vencimento e data de início.

## Exclusão de registros

- O papel `compasso_runtime` não pode excluir planos nem cobranças. Planos encerrados e cobranças canceladas permanecem como registros históricos; operações de negócio usam os estados previstos, sem apagar esses registros.

## Cobranças

- A cobrança deve pertencer ao mesmo aluno, professor e plano.
- O valor deve ser igual ao valor registrado no plano de origem.
- Plano mensal: a cobrança não pode apontar para uma aula; período e vencimento devem corresponder ao ciclo individual ancorado no início original do plano.
- Plano por aula: a cobrança precisa apontar para uma aula do mesmo aluno e professor; período e vencimento são calculados a partir da data local da aula em `America/Sao_Paulo`.
- Uma cobrança paga é final. Apenas descrição e forma de pagamento podem ser alteradas.
- Uma cobrança cancelada é totalmente imutável.
- Uma cobrança pendente de aula pode acompanhar uma remarcação, mas a aula e a cobrança devem ser atualizadas na mesma transação.
- Cancelar uma aula com cobrança pendente exige cancelar a cobrança na mesma transação.
- Cobranças pagas não acompanham remarcações posteriores.

O banco não cria, cancela ou remarca cobranças automaticamente. Essas operações continuam sendo responsabilidade da aplicação.

## Ordem de bloqueios nas transações

Para reduzir o risco de deadlocks, a aplicação deve seguir a mesma ordem ao trabalhar com uma cobrança:

1. Bloquear o plano com `SELECT ... FOR UPDATE`.
2. Se a cobrança estiver vinculada a uma aula, bloquear a aula com `SELECT ... FOR UPDATE`.
3. Se a cobrança já existir, bloquear a cobrança com `SELECT ... FOR UPDATE`.
4. Executar as alterações necessárias dentro da mesma transação.

### Garantias envolvendo Aula por fluxo (estado atual)

- **Geração de cobrança por aula (`INSERT` em `pagamento`):** a aplicação bloqueia o plano e insere de forma atômica/idempotente (`ON CONFLICT DO NOTHING`). Sem integração Java da Agenda, não há lock/consulta explícita de Aula na aplicação; porém `validar_e_proteger_pagamento` (V2, trigger `BEFORE INSERT/UPDATE` em `pagamento`) executa `SELECT ... FOR UPDATE` na aula vinculada e valida pertencimento (aluno/professor), plano ativo/origem, status da aula (não cancelada), período e vencimento. Isso impede inserir cobrança inconsistente com a aula no momento da operação e serializa contra alterações concorrentes na mesma linha de aula/pagamento no banco. **Limitação:** sem integração Agenda, a aplicação não aplica explicitamente a ordem completa Plano→Aula→Cobrança antes do insert (o lock de aula ocorre dentro da trigger). Cenários de coordenação mais amplos entre operações de Agenda e geração por aula devem ser validados quando houver integração/serviço de Agenda.
- **Baixa e cancelamento de cobrança vinculada a aula (`UPDATE` de status em `pagamento`):** a aplicação adquire locks de plano e cobrança (nessa ordem) e revalida estado. Ao persistir a alteração de status, `validar_e_proteger_pagamento` volta a bloquear a aula (`FOR UPDATE`) e validar que a aula permanece consistente/não cancelada para o vínculo financeiro, fornecendo garantia no banco para a operação financeira. `proteger_aula_com_cobrancas` (V2) restringe mutações na aula quando há cobranças ativas e exige coordenação transacional adequada para cancelamento/remarcação com cobrança pendente (regra de aplicação/Agenda). **Limitação:** sem integração Agenda na aplicação, não há lock explícito de Aula no serviço financeiro antes da cobrança; a proteção depende das triggers/locks do PostgreSQL e de que operações de Agenda respeitem as regras/transações definidas.
- **Operações de Agenda (cancelamento/remarcação de aula):** dependem da implementação/integração do módulo Agenda; este PR não integra Agenda de forma ampla.

Na remarcação, a aplicação deve atualizar a aula e a cobrança pendente na mesma transação. A trigger adiada verifica a consistência no commit; se uma das atualizações faltar ou terminar com datas divergentes, toda a transação é revertida.

Na operação de cancelamento da aula, a aplicação deve atualizar o status da aula e cancelar a cobrança pendente na mesma transação.

Esses bloqueios duram até o fim da transação. Não devem ser mantidos enquanto a aplicação aguarda interação do usuário ou realiza chamadas externas.

### Idempotência e unicidade estrutural de cobranças

- **Mensal:** geração idempotente via inserção atômica `INSERT ... ON CONFLICT DO NOTHING` sobre `uq_pagamento_plano_periodo_inicio_mensal (plano_id, periodo_inicio) WHERE aula_id IS NULL` (V5), que torna explícita a unicidade por plano/início de período para cobranças mensais (qualquer status). `uq_pagamento_aluno_periodo_ativo` (V1, ativa e sem aula, por aluno/período) permanece como proteção complementar contra sobreposição no escopo do aluno.
- **Por aula:** idempotência para cobranças ativas por `uq_pagamento_aula_ativo (aula_id) WHERE status IN ('pendente','pago')` com inserção atômica; cobranças já existentes para a aula (inclusive canceladas) são tratadas como não geráveis novamente no serviço. Conflitos/violações de integridade não relacionados à idempotência esperada não são convertidos em sucesso.

## Escopo

Estas regras não implementam agrupamento operacional de alunos, cobrança coletiva, rateio de valores ou bloqueio de sobreposição de períodos. Cada aluno continua sendo administrado individualmente no MVP.
