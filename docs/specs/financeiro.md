# SPEC ÔÇö Financeiro

**Status:** primeira vers├úo consolidada.  
**M├│dulo:** `financeiro`  
**Rastreabilidade:** RF22ÔÇôRF25, RF42, RF57ÔÇôRF60; RN03, RN12, RN17, RN20ÔÇôRN30; A14; D-012.

## 1. Objetivo e responsabilidade

Administrar planos e cobran├ºas como controle administrativo. O Compasso n├úo processa pagamentos, n├úo guarda dados de cart├úo e n├úo realiza estornos.

## 2. Funcionalidades do MVP

- Criar, consultar, editar quando permitido e encerrar planos.
- Gerar cobran├ºas mensais e por aula.
- Calcular situa├º├úo de atraso.
- Listar cobran├ºas pendentes, pagas e canceladas.
- Registrar baixa integral e forma de pagamento opcional.
- Cancelar cobran├ºa pendente.
- Exportar CSV mensal de cobran├ºas pagas.
- Agendamento di├írio de cobran├ºas mensais.

## 3. Regras de neg├│cio

- Um plano ativo por aluno (RN20).
- Somente periodicidade mensal ou por aula (RN20, D-012).
- Mensal: valor fixo, adiantado, cobran├ºa no in├¡cio do ciclo; vencimento de 1 a 28.
- Ciclo individual ancorado na data original do plano; ajustar fim de m├¬s quando o dia n├úo existir. Per├¡odo termina no dia anterior ao pr├│ximo ciclo.
- Primeiro vencimento mensal n├úo pode anteceder o in├¡cio do plano.
- Por aula: aula agendada gera cobran├ºa; vencimento ├® a data local da aula acrescida do prazo em dias; zero significa vencer no dia.
- Atraso come├ºa no dia seguinte ao vencimento, em `America/Sao_Paulo`. N├úo h├í multa, juros ou suspens├úo de aulas.
- N├úo gerar cobran├ºa para per├¡odo j├í ocupado por cobran├ºa ativa do mesmo aluno; avisar professor (RN29).
- Baixa ├® integral, registra data de recebimento e forma opcional. N├úo existe pagamento parcial.
- Cobran├ºa paga ├® final e n├úo pode ser cancelada/estornada.
- Cobran├ºa cancelada ├® estado final e imut├ível.
- Plano ativo sem nenhuma cobran├ºa pode ter configura├º├Áes financeiras alteradas, incluindo periodicidade, valor, in├¡cio, dia de vencimento e prazo. Depois da primeira cobran├ºa (inclusive cancelada), todos esses campos ficam protegidos.
- Plano encerrado n├úo pode ser reativado; data de encerramento pode ser corrigida conforme regra aprovada.
- Para alterar condi├º├Áes protegidas, encerrar plano anterior e criar outro. Hist├│rico de cobran├ºas permanece.
- Inativar aluno encerra plano e cancela apenas cobran├ºas pendentes vinculadas a aulas futuras canceladas; demais cobran├ºas permanecem.
- Exporta├º├úo mensal inclui somente cobran├ºas pagas.
- N├úo processar pagamento, n├úo oferecer parcial, estorno ou integra├º├úo banc├íria.
- N├úo existe cria├º├úo manual/avulsa de cobran├ºa no MVP (D-012). Toda cobran├ºa nasce de um caso de uso previsto: gera├º├úo mensal do plano ou agendamento de aula em plano por aula. O professor pode consultar, baixar ou cancelar cobran├ºas existentes.
- **Idempot├¬ncia de gera├º├úo (PostgreSQL-safe):** gera├º├úo mensal e por aula utilizam inser├º├úo at├┤mica `INSERT ... ON CONFLICT DO NOTHING` para conflitos de unicidade esperados, evitando abortar a transa├º├úo. Chamadas repetidas/concorrentes n├úo duplicam cobran├ºas. Viola├º├Áes de outras constraints (FK, triggers, regras de neg├│cio no banco) propagam como erro.

## 4. Modelo e persist├¬ncia

A14 v3.4 e migration:
- `PLANO_PAGAMENTO` e `PAGAMENTO`.
- `vw_pagamento_situacao` calcula atraso; atraso n├úo ├® persistido como estado separado.
- Chaves compostas garantem mesmo aluno/professor/plano/aula.
- `compasso_runtime` n├úo possui DELETE em plano/cobran├ºa; preservar hist├│rico.
- PostgreSQL protege invariantes estruturais e integridade relacional.
- Respeitar constraints, locks e regras registradas em `backend/docs/database/INTEGRITY-RULES.md`.

## 5. API

Contrato em `docs/api/openapi.yaml`:
- `GET/POST /alunos/{alunoId}/planos`
- `GET/PATCH /planos/{planoId}` ÔÇö o PATCH aceita periodicidade, valor, in├¡cio, dia de vencimento e prazo somente enquanto o plano estiver ativo e sem cobran├ºas.
- `POST /planos/{planoId}/encerramento`
- `GET /cobrancas`
- `GET /cobrancas/{cobrancaId}`
- `POST /cobrancas/{cobrancaId}/baixa`
- `POST /cobrancas/{cobrancaId}/cancelamento`
- `POST /cobrancas/exportacao` com corpo `{ "mes": "YYYY-MM", "senha": "..." }`

## 6. Valida├º├Áes e erros

- Valor n├úo negativo conforme A14; moeda representada em decimal JSON e mapeada para tipo decimal no Java, nunca ponto flutuante bin├írio para c├ílculo financeiro.
- Dia de vencimento mensal: 1ÔÇô28.
- Prazo por aula: inteiro >= 0.
- Campos espec├¡ficos de periodicidade devem ser coerentes: mensal usa diaVencimento; por aula usa prazoVencimentoDias.
- Baixa s├│ para pendente; valor integral; data v├ílida.
- N├úo permitir cancelar paga ou alterar cobran├ºa cancelada.
- N├úo permitir editar campos financeiros protegidos do plano ap├│s gera├º├úo de cobran├ºa.
- Conflitos de per├¡odo/plano ativo/estado geram 409.
- Rejeitar propriedades desconhecidas; erros RFC 9457.

## 7. Seguran├ºa e isolamento

- Todas as rotas administrativas exigem sess├úo.
- Escopo por professor vem da sess├úo; 404 para recursos de outro professor.
- CSV requer professor autenticado; exporta├º├úo de dados do titular/aluno segue confirma├º├úo de senha quando exigida por RF39/RF44.
- Nunca retornar dados de outro professor ou detalhes internos do banco.

## 8. Transa├º├Áes e depend├¬ncias

- Financeiro pode depender de professor/aluno; n├úo depende de agenda.
- Agenda chama Financeiro por Service p├║blico para opera├º├Áes por aula.
- Casos transversais em application coordenam cria├º├úo de plano + primeira cobran├ºa, inativa├º├úo e opera├º├Áes indivis├¡veis.
- Gera├º├úo mensal por `@Scheduled` di├írio em `America/Sao_Paulo`, que delega para application; recuperar per├¡odos n├úo processados ap├│s indisponibilidade.
- Constraints PostgreSQL evitam duplicidade; locks em ordem plano ÔåÆ aula ÔåÆ cobran├ºa.
- N├úo manter transa├º├úo aberta durante envio de e-mail ou chamadas externas.
- Sem Quartz, fila, Outbox ou infraestrutura distribu├¡da no MVP.

## 9. Testes e crit├®rios de aceite

- Um plano ativo por aluno.
- Ciclo mensal individual e ajuste de fim de m├¬s corretos.
- Vencimento mensal limitado ao in├¡cio do plano quando aplic├ível.
- Por aula: prazo 0 vence no dia da aula local.
- Atraso inicia no dia seguinte no fuso S├úo Paulo.
- Cobran├ºa de per├¡odo j├í ocupado n├úo ├® duplicada.
- Baixa integral registra data e forma opcional.
- Paga e cancelada respeitam imutabilidade.
- Plano protege campos financeiros ap├│s primeira cobran├ºa.
- Encerrado n├úo reativa.
- Remarca├º├úo/cancelamento de aula atualiza cobran├ºa em transa├º├úo ├║nica.
- CSV inclui somente pagas do m├¬s solicitado.
- Testar concorr├¬ncia e constraints com PostgreSQL Testcontainers, n├úo H2.

## 10. Pend├¬ncias

- Cria├º├úo manual de cobran├ºa est├í fora do MVP; n├úo reintroduzir `POST /cobrancas` sem revis├úo expl├¡cita do escopo D-012.
- Gera├º├úo autom├ítica mensal implementada via `@Scheduled` di├írio em `America/Sao_Paulo`, delegando para `GeracaoCobrancaService`. Recupera├º├úo de ciclos n├úo processados ap├│s indisponibilidade.
- Servi├ºo p├║blico `GeracaoCobrancaService` dispon├¡vel para integra├º├úo futura com Agenda (sem integra├º├úo neste PR).
- Colunas do CSV definidas (nesta ordem): Aluno, Valor, Vencimento, Recebimento, Per├¡odo inicial, Per├¡odo final, Forma de pagamento, Descri├º├úo. Cabe├ºalho com grafia exata, UTF-8 com BOM, separador v├¡rgula, CRLF e escaping RFC 4180 com neutraliza├º├úo de f├│rmulas.
- Exporta├º├úo via `POST /api/v1/cobrancas/exportacao` com m├¬s e senha no corpo da requisi├º├úo.
- M├¬s da exporta├º├úo baseado em `data_pagamento` (m├¬s de recebimento).
- CSV com BOM UTF-8, v├¡rgula, CRLF, escaping RFC 4180 e prote├º├úo contra CSV Injection.
- Precis├úo monet├íria: `NUMERIC(10,2)`, valor zero permitido, valores futuros de recebimento proibidos.
- Ordem de bloqueios: Plano ÔåÆ Aula ÔåÆ Cobran├ºa (conforme INTEGRITY-RULES.md).
- ├ìndice ├║nico parcial `uq_plano_ativo_por_aluno` garante um plano ativo por aluno.
- ├ìndice ├║nico parcial `uq_pagamento_aula_ativo` garante uma cobran├ºa ativa por aula; `uq_pagamento_aluno_periodo_ativo` protege cobran├ºas mensais ativas por per├¡odo do aluno.
- ├ìndice ├║nico parcial `uq_pagamento_plano_periodo_inicio_mensal (plano_id, periodo_inicio) WHERE aula_id IS NULL` (V5) torna expl├¡cita a unicidade estrutural de cobran├ºas mensais por plano/in├¡cio de per├¡odo (idempot├¬ncia de gera├º├úo), complementando `uq_pagamento_aluno_periodo_ativo` (que continua protegendo sobreposi├º├úo por aluno/per├¡odo).
- **Garantias de Aula (5┬¬ rodada):** gera├º├úo por aula insere com plano bloqueado e idempot├¬ncia at├┤mica; consist├¬ncia/v├¡nculo/status da aula s├úo validados no banco por `validar_e_proteger_pagamento` (lock/valida├º├úo de aula na trigger). Baixa/cancelamento bloqueiam plano e cobran├ºa na aplica├º├úo e dependem da mesma trigger para revalidar/serializar regras de cobran├ºa vinculada ├á aula no `UPDATE`. Sem integra├º├úo Java da Agenda, n├úo h├í lock/consulta expl├¡cita de Aula na aplica├º├úo nesses servi├ºos (ordem completa PlanoÔåÆAulaÔåÆCobran├ºa n├úo ├® aplicada integralmente no c├│digo); opera├º├Áes concorrentes entre Agenda e Financeiro permanecem dependentes das triggers/transa├º├Áes do banco e da futura integra├º├úo Agenda para coordena├º├úo expl├¡cita. Detalhes em `backend/docs/database/INTEGRITY-RULES.md`.
- **PATCH de plano (merge patch):** propriedade ausente preserva valor; campos n├úo limp├íveis (`periodicidade`, `valor`, `inicioEm`) rejeitam `null`; `diaVencimento`/`prazoVencimentoDias` podem ser limpos com `null` quando compat├¡vel com o estado final da periodicidade/valida├º├úo. Altera├º├Áes permitidas apenas para plano ativo sem cobran├ºas.
