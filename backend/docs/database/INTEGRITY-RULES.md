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

Enquanto o módulo Agenda não expuser entidade/repositório/serviço de Aula para integração no código da aplicação, o bloqueio explícito da aula na camada de aplicação pode não estar disponível em todos os fluxos (ex.: geração pública de cobrança por aula). Nesses casos, as triggers do banco continuam validando vínculos/consistência e adquirindo bloqueios necessários durante a operação de pagamento; a integração futura deve completar o bloqueio/aplicação explícita na ordem definida.

Na remarcação, a aplicação deve atualizar a aula e a cobrança pendente na mesma transação. A trigger adiada verifica a consistência no commit; se uma das atualizações faltar ou terminar com datas divergentes, toda a transação é revertida.

Na operação de cancelamento da aula, a aplicação deve atualizar o status da aula e cancelar a cobrança pendente na mesma transação.

Esses bloqueios duram até o fim da transação. Não devem ser mantidos enquanto a aplicação aguarda interação do usuário ou realiza chamadas externas.

## Escopo

Estas regras não implementam agrupamento operacional de alunos, cobrança coletiva, rateio de valores ou bloqueio de sobreposição de períodos. Cada aluno continua sendo administrado individualmente no MVP.
