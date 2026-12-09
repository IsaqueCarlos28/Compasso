# SPEC — Financeiro

**Status:** modelo de contratação aluno–modalidade e regras de cobrança integrados à `main`. A evolução estrutural foi introduzida na V8.1; V9 acrescenta o valor de referência do catálogo; V10 e V11 registram correções adicionais de integridade/semântica de aulas e vencimento mensal. O modelo V1–V7 é legado. A suíte de backend e a CI fornecem evidência automatizada no PostgreSQL 17.11; a última execução de Backend CI observada nesta revisão passou no SHA `625a018b` (08/12/2026). A presença das migrations na `main` não comprova aplicação em banco remoto. Consulte `docs/development/GATE-2-INTEGRATION-RECORD.md` para evidências históricas de homologação.  
**Módulo:** `financeiro`  
**Rastreabilidade:** RF22–RF25, RF42, RF57–RF60; RN03, RN12, RN17, RN20–RN30; A14; D-012.

## 1. Objetivo e responsabilidade

Administrar planos e cobranças como controle administrativo. O Compasso não processa pagamentos, não guarda dados de cartão e não realiza estornos.

## 2. Funcionalidades do MVP

- Criar, consultar, editar quando permitido e encerrar planos.
- Gerar cobranças mensais e por aula.
- Calcular situação de atraso.
- Listar cobranças pendentes, pagas e canceladas.
- Registrar baixa integral e forma de pagamento opcional.
- Cancelar cobrança pendente.
- Exportar CSV mensal de cobranças pagas.
- Agendamento diário de cobranças mensais.

## 3. Regras de negócio

- **Regra-alvo aprovada e implementada na V8:** um plano ativo por combinação aluno–modalidade; modalidades diferentes podem coexistir, mas não haverá dois planos ativos da mesma modalidade para o mesmo aluno. O modelo legado V1–V7 (um plano ativo por aluno) foi substituído pelo índice parcial `uq_plano_ativo_por_aluno_modalidade`.
- Aluno inativo não pode receber novos planos. A validação ocorre no backend, independentemente do frontend.
- Somente periodicidade mensal ou por aula (RN20, D-012).
- Mensal: valor fixo, adiantado, cobrança no início do ciclo; vencimento de 1 a 28.
- Ciclo individual ancorado na data original do plano; ajustar fim de mês quando o dia não existir. Período termina no dia anterior ao próximo ciclo.
- Vencimento mensal: primeira data com o dia configurado igual ou posterior ao início do ciclo (`periodoInicio`). Se o dia configurado, no mês do início do ciclo, cair antes do início do ciclo, usa-se o mesmo dia no mês seguinte, com ajuste de fim de mês. Assim a cobrança mensal nunca é gerada já vencida e o primeiro vencimento não antecede o início do plano. A regra vale para cobranças geradas depois da mudança; cobranças já geradas são imutáveis e não são recalculadas.
- **Cobranças previstas (visualização):** a interface mostra os próximos ciclos mensais da contratação como "cobranças previstas", sem gerá-los. Previsão não é cobrança: não grava registro, não protege os campos do plano, não ocupa período e não permite baixa nem cancelamento. A geração continua exclusivamente pela rotina diária. Período e vencimento previstos usam a mesma regra de ciclos e vencimento da geração; o frontend não recalcula ciclos. A previsão parte do ciclo vigente (o que contém hoje) ou do primeiro ciclo, se o plano começa no futuro; ciclos históricos não entram, mesmo sem cobrança. A busca examina no máximo 24 ciclos a partir daí, em uma única consulta de cobranças existentes, e devolve o que encontrar, sem completar artificialmente a quantidade. Plano por aula não tem previsão (a cobrança nasce no agendamento da aula).
- Por aula: aula agendada gera cobrança; vencimento é a data local da aula acrescida do prazo em dias; zero significa vencer no dia.
- Atraso começa no dia seguinte ao vencimento, em `America/Sao_Paulo`. Não há multa, juros ou suspensão de aulas.
- Não gerar cobrança duplicada para o mesmo plano e período; modalidades diferentes do mesmo aluno podem gerar cobranças próprias no mesmo período. Avisar o professor quando a regra de idempotência impedir nova cobrança (RN29).
- Baixa é integral, registra data de recebimento e forma opcional. Não existe pagamento parcial.
- Cobrança paga é final e não pode ser cancelada/estornada.
- Cobrança cancelada é estado final e imutável para operações financeiras. Exceção RF40: a V7 permite limpar somente `descricao` durante anonimização, sem alterar os demais campos; não permite reabrir ou reemitir a cobrança.
- **Cobrança mensal cancelada (aprovado):** uma cobrança mensal cancelada permanece como registro histórico final e imutável. O gerador automático não pode criar outra cobrança para o mesmo `plano_id` e `periodo_inicio`, mesmo que a cobrança existente esteja cancelada. A existência deve ser considerada independentemente do status. A reemissão, caso seja necessária futuramente, deverá ser um caso de uso explícito e auditável, fora do gerador automático.
- Plano ativo sem cobranças pode ter frequência, valor, duração, início, dia de vencimento e prazo alterados. Após a primeira cobrança, inclusive cancelada, esses campos ficam protegidos. Defaults de modalidade só preenchem a criação e nunca atualizam plano existente.
- Plano encerrado não pode ser reativado; data de encerramento pode ser corrigida conforme regra aprovada.
- **Encerramento de plano com início futuro:** o encerramento produz efeito imediato. Como `encerrado_em` não pode anteceder `inicio_em` (`ck_plano_encerramento`) e a atividade do plano é definida por `encerrado_em IS NULL`, registrar `encerrado_em = inicio_em` quando o plano ainda não começou. O plano passa imediatamente ao estado encerrado, deixa de ocupar o slot ativo daquela combinação aluno–modalidade e não participa de gerações mensais posteriores; não existe cancelamento agendado para a data futura. No encerramento da conta, aplicar primeiro os efeitos de inativação previstos no RF15 e então encerrar o plano. Essa regra representa o encerramento de um plano que nunca chegou a se tornar efetivo.
- **Encerramento com aulas futuras (regra aprovada em 02/12/2026):** o encerramento é bloqueado com HTTP `409 Conflict` enquanto existirem aulas futuras não canceladas vinculadas à contratação. O professor deve cancelar ou remarcar essas aulas antes de encerrar. O sistema nunca cancela, transfere, recria ou altera aulas automaticamente, nem transfere cobranças automaticamente. Cobranças já geradas permanecem vinculadas ao plano encerrado e continuam disponíveis para baixa ou cancelamento conforme seu status. A justificativa é evitar perda silenciosa de aulas e cobranças: a decisão sobre o destino dessas aulas permanece explícita com o professor, não implícita no encerramento. Na interface, a ação de encerrar fica bloqueada com mensagem que informa a existência de aulas futuras não canceladas vinculadas à contratação e orienta o cancelamento ou a remarcação antes de nova tentativa. O contrato não exige contagem de aulas na resposta `409`; o `Problem` genérico permanece suficiente.
- **Troca de contratação:** para alterar condições protegidas, encerrar a contratação anterior e criar outra. A nova contratação vale a partir do seu próprio `inicioEm`, nunca de forma retroativa; o período da contratação encerrada não é reescrito. Se o novo `inicioEm` cair em período mensal já cobrado para o mesmo aluno e modalidade, a criação é bloqueada com HTTP `409 Conflict` (ver regra de proteção entre planos). Não há transferência automática de aulas ou cobranças para a nova contratação e não existe operação atômica de troca no MVP: encerramento e criação são operações distintas. Se a criação falhar após o encerramento, o aluno permanece sem contratação ativa daquela modalidade e a UI deve informar claramente a falha e permitir nova tentativa, sem alterar aulas ou cobranças existentes.
- **Cobrança e modalidade:** toda cobrança pertence a um plano e o backend retorna `modalidadeNome` derivado da modalidade desse plano. O frontend nunca infere a modalidade a partir de IDs, do nome da cobrança ou de chamadas adicionais. O nome é dado não pessoal e permanece após a anonimização do aluno; não é um snapshot histórico: reflete o nome atual da modalidade. Alterar o nome da modalidade pode alterar a exibição de cobranças históricas, mas não altera valores, períodos, vencimentos, status ou vínculos.
- **Proteção contra cobrança mensal duplicada entre planos:** a idempotência de geração mensal continua por `(plano_id, periodo_inicio)` e impede duplicidade dentro do mesmo plano. Como a troca cria um novo `plano_id`, essa chave não detecta sozinha uma cobrança já gerada para o mesmo aluno e modalidade em outro plano. Por isso, a criação de nova contratação deve validar, no backend, se o `inicioEm` informado cai em período mensal já cobrado para o mesmo aluno e modalidade, considerando a contratação anterior e as cobranças mensais efetivamente geradas; a existência é considerada conforme a regra de idempotência vigente, independentemente do status da cobrança. Havendo conflito, retornar HTTP `409 Conflict` com mensagem explicativa e não criar a contratação. O sistema não cria cobrança retroativa, não reemite cobrança, não aplica prorrata, crédito ou estorno e não altera cobranças históricas. A verificação deve ser segura sob concorrência; o mecanismo exato (consulta, lock ou constraint) é decisão de implementação. Ambiguidades sobre o limite exato do período mensal ou sobre sobreposição parcial devem ser registradas como questão técnica de implementação, sem reabrir a decisão de produto.
- Inativar aluno encerra todas as contratações ativas e cancela apenas cobranças pendentes vinculadas a aulas futuras canceladas; demais cobranças permanecem.
- Exportação mensal inclui somente cobranças pagas.
- Não processar pagamento, não oferecer parcial, estorno ou integração bancária.
- Não existe criação manual/avulsa de cobrança no MVP (D-012). Toda cobrança nasce de um caso de uso previsto: geração mensal do plano ou agendamento de aula em plano por aula. O professor pode consultar, baixar ou cancelar cobranças existentes.
- **Idempotência de geração (PostgreSQL-safe):** geração mensal e por aula utilizam inserção atômica `INSERT ... ON CONFLICT DO NOTHING` para conflitos de unicidade esperados, evitando abortar a transação. Chamadas repetidas/concorrentes não duplicam cobranças. Violações de outras constraints (FK, triggers, regras de negócio no banco) propagam como erro.

## 4. Modelo e persistência

A14 v3.5 e migrations Flyway V1–V9 (V8 é o modelo vigente):
- **Modelo vigente (V8–V9):** `PLANO_PAGAMENTO` identifica a modalidade e armazena valor, duração e frequência acordados; a unicidade é um plano ativo por `(aluno_id, modalidade_id)` (`uq_plano_ativo_por_aluno_modalidade`). `PAGAMENTO` permanece ligado ao plano específico e a aula referencia obrigatoriamente `plano_id`.
- **Modelo legado (V1–V7, substituído pela V8):** `PLANO_PAGAMENTO` não identificava modalidade e a unicidade era um plano ativo por aluno (`aluno_id`). Registro histórico preservado; não descreve mais o schema vigente.
- **Modalidade na cobrança:** `modalidadeNome` é derivado da modalidade do plano associado no momento da consulta, por join/projeção no backend. Não criar coluna de snapshot nesta entrega e não inferir o nome no frontend. O campo é preservado após a anonimização do aluno, pois não é dado pessoal.
- `GET /alunos/{alunoId}/planos` retorna todas as contratações do aluno, ativas e encerradas, com a mesma ordenação total e determinística de `planosResumo` (SPEC Aluno), incluindo o desempate final por `planoId`. A listagem de alunos usa `planosResumo`, não este endpoint por aluno.
- `vw_pagamento_situacao` calcula atraso; atraso não é persistido como estado separado.
- Chaves compostas garantem mesmo aluno/professor/plano/aula.
- `compasso_runtime` não possui DELETE em plano/cobrança; preservar histórico.
- PostgreSQL protege invariantes estruturais e integridade relacional.
- Respeitar constraints, locks e regras registradas em `backend/docs/database/INTEGRITY-RULES.md`.

## 5. API

Contrato em `docs/api/openapi.yaml`:
- `GET/POST /alunos/{alunoId}/planos` — o GET retorna contratações ativas e encerradas; o POST cria uma contratação ativa por modalidade, com `inicioEm` não retroativo e sem alterar aulas/cobranças existentes. Retorna 409 quando já existe contratação ativa da mesma modalidade ou quando o `inicioEm` cai em período mensal já cobrado para o mesmo aluno e modalidade.
- `GET /planos/{planoId}/cobrancas-previstas?quantidade=3` — previsão somente leitura dos próximos ciclos mensais ainda sem cobrança gerada (`periodoInicio`, `periodoFim`, `vencimentoEm`, `valor`); `quantidade` de 1 a 12, padrão 3. Lista vazia para plano por aula ou encerrado. Não grava nada.
- `GET/PATCH /planos/{planoId}` — o PATCH aceita frequência, valor, duração, início, dia de vencimento e prazo somente enquanto o plano estiver ativo e sem cobranças.
- `POST /planos/{planoId}/encerramento` — encerramento imediato; bloqueado com 409 enquanto houver aulas futuras não canceladas. Não altera aulas ou cobranças existentes.
- `GET /cobrancas` — cada item inclui `alunoNome` e `modalidadeNome`; `modalidadeNome` é derivado do plano e nunca inferido pelo frontend.
- `GET /cobrancas/resumo?mes=YYYY-MM`
- `GET /cobrancas/{cobrancaId}`
- `POST /cobrancas/{cobrancaId}/baixa`
- `POST /cobrancas/{cobrancaId}/cancelamento`
- `POST /cobrancas/exportacao` com corpo `{ "mes": "YYYY-MM", "senha": "..." }`

### 5.1 Agregação financeira mensal

A visão P28 usa duas referências temporais independentes:

- **Total recebido:** somar o valor das cobranças com status `PAGO` cuja `data_pagamento` esteja dentro do mês solicitado.
- **Distribuição por vencimento:** selecionar cobranças cujo `vencimento_em` esteja dentro do mês solicitado e retornar, para cada situação atual (`PAGO`, `PENDENTE` e `EM_ATRASO`), quantidade e valor total. `EM_ATRASO` é situação derivada pelo Backend conforme `America/Sao_Paulo`.
- **Canceladas:** excluir cobranças `CANCELADO` tanto do total recebido quanto da distribuição por vencimento.
- **Indicador G01/P21:** retornar a quantidade de todas as cobranças atualmente em atraso do professor, sem restringir pelo mês solicitado. Esse indicador é independente da distribuição mensal de P28.

A consulta é agregada no Backend e escopada pelo professor autenticado. O Frontend não pode calcular os valores a partir de `/cobrancas` paginado nem buscar todas as páginas. O contrato definitivo está em `docs/api/openapi.yaml` (`GET /cobrancas/resumo`, schema `CobrancaResumoMensal`). Índice composto só deve ser adicionado com evidência de consulta/plano de execução; não criar índice especulativo.

## 6. Validações e erros

- Valor não negativo conforme A14; moeda representada em decimal JSON e mapeada para tipo decimal no Java, nunca ponto flutuante binário para cálculo financeiro.
- Dia de vencimento mensal: 1–28.
- Prazo por aula: inteiro >= 0.
- Campos específicos de periodicidade devem ser coerentes: mensal usa diaVencimento; por aula usa prazoVencimentoDias.
- Baixa só para pendente; valor integral; data válida.
- Não permitir cancelar paga ou alterar cobrança cancelada.
- Não permitir editar campos financeiros protegidos do plano após geração de cobrança.
- Conflitos de período/plano ativo/estado geram 409.
- `modalidadeNome` é somente leitura na resposta; rejeitar tentativa de enviá-lo em criação/edição de plano ou cobrança.
- Encerramento com aulas futuras não canceladas retorna 409 e não altera nada.
- Nova contratação da mesma modalidade com outra ativa retorna 409; `inicioEm` retroativo é rejeitado; `inicioEm` que caia em período mensal já cobrado para o mesmo aluno e modalidade retorna 409.
- Rejeitar propriedades desconhecidas; erros RFC 9457.

## 7. Segurança e isolamento

- Todas as rotas administrativas exigem sessão.
- Escopo por professor vem da sessão; 404 para recursos de outro professor.
- CSV requer professor autenticado; exportação de dados do titular/aluno segue confirmação de senha quando exigida por RF39/RF44.
- Nunca retornar dados de outro professor ou detalhes internos do banco.

## 8. Transações e dependências

- **Direção arquitetural e dependências:** Financeiro pode depender de professor/aluno; não depende de agenda. A integração é feita pela Agenda, que invoca o Financeiro somente por Service público para operações relacionadas a aulas; o Financeiro não importa classes do módulo Agenda.
- **Integração com Agenda (implementada):** o Financeiro expõe `GeracaoCobrancaService` com operações usadas pela Agenda: previsão de cobranças por aula, consulta da cobrança da aula, bloqueio do plano explicitamente associado à aula, ajuste de cobrança pendente e cancelamento de cobrança pendente por aula. A Agenda é responsável por validar o estado da aula, calcular as datas finais e coordenar a transação; o Financeiro valida o vínculo e as regras financeiras após os locks. O Financeiro adquire primeiro o lock do plano; em seguida, a Agenda bloqueia a linha de Aula (`AulaRepository` com lock pessimista), e o Financeiro adquire o lock da cobrança quando necessário. A ordem efetiva é Plano → Aula → Cobrança.
- **Operações transversais implementadas:** criação/gestão de plano e operações financeiras indivisíveis continuam coordenadas no próprio contexto. Remarcação e cancelamento de aula com suas cobranças são coordenados pela Agenda na mesma transação, respeitando as garantias das triggers.
- **Geração mensal:** `GeracaoCobrancaAgendador` executa diariamente às 06:00 em `America/Sao_Paulo` e chama diretamente `GeracaoCobrancaService.gerarCobrancasMensais()` no módulo Financeiro. Não há UseCase `application` intermediário nesse fluxo. O serviço recupera períodos não processados após indisponibilidade.
- **Concorrência e integridade:** constraints PostgreSQL evitam duplicidade. Nos fluxos por aula, a Agenda coordena os locks de conta/aluno quando aplicável e a integração Agenda↔Financeiro observa a ordem financeira **Plano → Aula → Cobrança**, com responsabilidades distribuídas entre `AgendaService` e `GeracaoCobrancaService`. Cobranças mensais não envolvem lock de Aula. As triggers do PostgreSQL (`validar_e_proteger_pagamento`/`trg_pagamento_validar_integridade` e `verificar_integridade_aula_pagamento`/`trg_aula_integridade_pagamento`) impõem as garantias descritas em `backend/docs/database/INTEGRITY-RULES.md`.
- Não manter transação aberta durante envio de e-mail ou chamadas externas.
- Sem Quartz, fila, Outbox ou infraestrutura distribuída no MVP.

## 9. Testes e critérios de aceite

- Um plano ativo por aluno–modalidade; permitir modalidades distintas simultâneas e rejeitar duplicidade ativa da mesma modalidade.
- Ciclo mensal individual e ajuste de fim de mês corretos.
- Previsão de cobranças: não grava cobrança, pula ciclos já gerados (em qualquer situação), coincide com o que a rotina gera depois, começa no ciclo vigente sem ciclos históricos, tem busca limitada a 24 ciclos, é vazia para plano por aula ou encerrado, rejeita `quantidade` fora de 1–12 e não expõe plano de outro professor (404).
- Vencimento mensal nunca anterior ao início do ciclo: início 15/01 e dia 5 vence 05/02 (ciclo 15/02 vence 05/03); início 15/01 e dia 20 vence 20/01; início 31/01 e dia 28 vence 28/02 (ciclo 31/03 vence 28/04); início 10/12 e dia 5 vence 05/01.
- Por aula: prazo 0 vence no dia da aula local.
- Atraso inicia no dia seguinte no fuso São Paulo.
- Cobrança de período já ocupado não é duplicada dentro do mesmo plano; nova contratação com `inicioEm` em período mensal já cobrado para o mesmo aluno e modalidade retorna 409.
- Cobrança mensal cancelada não é recriada automaticamente para o mesmo plano e início de período.
- Baixa integral registra data e forma opcional.
- Paga e cancelada respeitam imutabilidade.
- Plano protege campos financeiros após primeira cobrança.
- Encerrado não reativa.
- Encerramento com aula futura não cancelada retorna 409 e não altera aulas, cobranças ou a contratação.
- Encerramento não cancela, transfere ou recria aulas/cobranças; cobranças antigas permanecem no plano encerrado e disponíveis conforme status.
- Nova contratação vale a partir do próprio `inicioEm`, não é retroativa e não reescreve o período da contratação encerrada; `inicioEm` em período mensal já cobrado para o mesmo aluno e modalidade retorna 409.
- Cobrança retorna `modalidadeNome` derivado do plano; aluno anonimizado mantém o nome da modalidade.
- Aluno com duas modalidades ativas tem duas contratações; a lista de alunos reflete ambas em `planosResumo` e a tentativa de repetir a mesma modalidade retorna 409.
- Troca de contratação não é atômica: falha na criação após o encerramento deixa o aluno sem contratação ativa e não altera aulas/cobranças; a UI permite nova tentativa.
- Remarcação/cancelamento de aula atualiza cobrança em transação única.
- CSV inclui somente pagas do mês solicitado.
- Testar concorrência e constraints com PostgreSQL Testcontainers, não H2.

## 10. Estado técnico e pendências

Os itens abaixo separam o que está implementado das limitações reais do MVP. Detalhes de contrato permanecem no OpenAPI; garantias de banco, em `backend/docs/database/INTEGRITY-RULES.md`.

### Implementado

- Geração mensal diária às 06:00 (`America/Sao_Paulo`) por `GeracaoCobrancaAgendador`, chamando diretamente `GeracaoCobrancaService`; recuperação de ciclos não processados e processamento por plano em transação independente.
- Integração pública Agenda → Financeiro via `GeracaoCobrancaService` para previsão, consulta, bloqueio de plano, ajuste e cancelamento de cobrança pendente por aula. A Agenda coordena a transação de remarcação/cancelamento.
- Exportação `POST /api/v1/cobrancas/exportacao`, baseada no mês de `data_pagamento`, com confirmação por senha e CSV UTF-8 com BOM, vírgula, CRLF, escaping RFC 4180 e neutralização de fórmulas. Colunas, na ordem: Aluno, Valor, Vencimento, Recebimento, Período inicial, Período final, Forma de pagamento, Descrição.
- Precisão monetária em `NUMERIC(10,2)`; valor zero permitido; data futura de recebimento recusada.
- Integridade PostgreSQL: triggers V2 para coerência de plano/aula/cobrança; V7 permite apenas a limpeza da descrição de cobrança cancelada durante RF40; unicidade de plano ativo e cobrança ativa por aula; V5 para unicidade mensal por `(plano_id, periodo_inicio)` em todos os status, inclusive cancelado. A cobrança mensal cancelada permanece histórica e impede recriação automática; eventual reemissão explícita/auditável não está implementada.
- PATCH de plano com semântica merge patch; campos financeiros só podem ser alterados enquanto o plano estiver ativo e sem cobranças.
- Conflito de plano ativo traduzido para 409 específico; demais violações de integridade não são mascaradas como esse conflito.

### Pendências reais / fora do MVP

- Criação manual/avulsa de cobrança continua fora do MVP; não adicionar `POST /cobrancas` sem revisão explícita de D-012.
- Reemissão manual e auditável de cobrança mensal cancelada não está implementada; não confundir com geração automática.
- A execução real do cron às 06:00 no runtime ativo não foi observada nesta revisão. Os testes da lógica e da recuperação não substituem evidência de execução no ambiente hospedado.
- A divergência arquitetural sobre colocar a orquestração da geração mensal em `application` permanece: o código atual mantém `GeracaoCobrancaAgendador` → `GeracaoCobrancaService` diretamente. Esta SPEC documenta o comportamento implementado sem declarar que a decisão arquitetural foi alterada; SDA-002/SDA-004 e a arquitetura devem ser avaliadas pelo responsável se a intenção for mudar essa direção.
- **Regras de contratação implementadas (02/12/2026):** o bloqueio de encerramento com aulas futuras, o bloqueio de nova contratação com `inicioEm` em período mensal já cobrado para o mesmo aluno e modalidade e a não atomicidade da troca estão implementados no backend, no contrato OpenAPI e na UI, com cobertura de testes (inclusive concorrência). A troca continua não atômica por decisão de produto: encerramento e criação são operações distintas. Não implementar prorrata, crédito, estorno, transferência automática de aulas/cobranças ou troca atômica.


## 15. Evolução aprovada — contratos por modalidade (01/12/2026)

**Status:** decisão de domínio aprovada e executada pela V8/V9 (banco, backend, OpenAPI e frontend). Esta seção permanece como registro histórico da decisão de 01/12/2026; as regras descritas nas seções anteriores já refletem o modelo implementado.

- Um aluno poderá manter mais de uma contratação ativa simultaneamente, desde que cada uma corresponda a uma modalidade diferente. A regra-alvo será um plano ativo por combinação aluno–modalidade, substituindo a unicidade atual de um plano ativo por aluno.
- O plano representa contratação aluno–modalidade. Valor, duração e frequência são condições acordadas, sugeridas pelos defaults da modalidade, mas editáveis antes da confirmação e persistidas no plano.
- Alterar valor de referência, duração padrão ou frequência padrão da modalidade não altera planos/contratações existentes nem cobranças já geradas. Para alterar condições protegidas, permanecem as regras atuais: encerrar o plano anterior e criar outro, preservando o histórico.
- A Agenda deve identificar o plano/contratação específico associado à aula. A modalidade é derivada desse plano e não é enviada separadamente na criação/edição. O Financeiro gera cobranças por aula usando o plano explicitamente associado, sem procurar um único plano ativo genérico do aluno.
- A cobrança retorna `modalidadeNome` derivado do plano, para exibição e exportação, sem inferência no frontend. O campo não é dado pessoal e permanece após a anonimização do aluno.
- O encerramento de contratação é imediato e não altera aulas ou cobranças existentes. Regra aprovada: bloquear com 409 o encerramento enquanto houver aulas futuras não canceladas; o professor deve cancelar ou remarcar antes. A nova contratação vale a partir do próprio `inicioEm` e não é retroativa; se esse início cair em período mensal já cobrado para o mesmo aluno e modalidade, a criação é bloqueada com 409. A troca não é atômica no MVP e não transfere aulas/cobranças; se a criação falhar após o encerramento, a UI informa a falha e permite nova tentativa.
- Permanecem válidas as frequências atualmente suportadas: MENSAL e POR_AULA. Frequência SEMANAL ainda não integra o contrato: definir duração do ciclo, âncora, vencimento, geração, idempotência e comportamento de meses/calendário antes de incluí-la.
- A migração revisou a constraint/índice de unicidade de plano ativo para aluno–modalidade e adicionou os vínculos necessários entre PLANO, MODALIDADE_AULA e AULA (V8), sem backfill porque os registros atuais foram autorizados para descarte.
- As regras de preservação de valores, períodos, vencimentos e histórico continuam valendo para cobranças geradas após a migração; alterar defaults da modalidade não recalcula cobranças futuras já registradas.
