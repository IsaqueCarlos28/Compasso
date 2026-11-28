# Plano de revisão documental do Backend

**Status:** Em execução — estrutura simplificada aplicada, SDAs versionadas, SPECs/arquitetura reconciliadas e três documentos redundantes retirados; conferência final e pendências de modelagem ainda abertas  
**Data:** 28/11/2026  
**Branch:** `docs/backend-documentation-review`  
**Base inicial:** `923711eaa09875ca921b73dde6713667a8994412`

## 1. Objetivo

Revisar e organizar a documentação do Backend do Compasso para que ela represente o estado real da implementação, seja simples de navegar e continue útil para manutenção e evolução do projeto.

O trabalho é documental. Não faz parte deste escopo alterar código-fonte, migrations, banco de dados, configurações de execução, workflows ou comportamento da aplicação.

A revisão será conduzida em conjunto no repositório e no Notion. O conteúdo existente será inspecionado antes de ser movido, reescrito, substituído ou removido.

## 2. Princípios

- Documentar o estado comprovado no código, nos testes, no OpenAPI e nas evidências de execução; não transformar planos antigos em afirmações sobre o estado atual.
- Distinguir requisitos e regras de negócio, decisões arquiteturais, detalhes técnicos e procedimentos operacionais.
- Evitar documentos duplicados, categorias e pastas criadas apenas por simetria, e relatórios de status que envelhecem rapidamente.
- Preservar decisões, justificativas e contexto histórico que ainda sejam úteis.
- Não apagar conteúdo único antes de identificar seu destino e confirmar que foi preservado.
- Manter documentos compartilhados do projeto em seus locais atuais quando fizer sentido; não mover conteúdo geral para dentro de `backend/`.
- Não alterar decisões arquiteturais durante uma revisão documental. Se uma decisão parecer desatualizada ou contrariada pela implementação, registrar a divergência e encaminhá-la para avaliação.
- Não executar deploy, migrations, operações em bancos ou outras ações operacionais como parte desta revisão.

## 3. Organização documental pretendida

A estrutura final deve aproveitar os diretórios que já existem. Não criar categorias, arquivos ou pastas apenas para refletir uma taxonomia idealizada. A proposta simplificada, após o inventário, é:

```text
Compasso/
├── README.md
├── AGENTS.md
├── backend/
│   ├── README.md
│   └── docs/
│       └── database/
│           ├── DATABASE-SETUP.md
│           ├── LOCAL-DATABASE.md
│           └── INTEGRITY-RULES.md
└── docs/
    ├── SETUP.md
    ├── api/
    │   ├── README.md
    │   └── openapi.yaml
    ├── architecture/
    │   └── BACKEND-ARCHITECTURE.md
    ├── development/
    ├── specs/
    │   ├── README.md
    │   ├── SPEC-TEMPLATE.md
    │   ├── usuario.md
    │   ├── professor.md
    │   ├── aluno.md
    │   ├── agenda.md
    │   ├── financeiro.md
    │   └── pagina-publica.md
    ├── sdas/
    │   ├── README.md
    │   └── SDA-001 a SDA-010
    ├── testing/
    └── security/
```

A árvore é um destino simplificado, não uma ordem de movimentação. Os diretórios compartilhados continuam em `docs/`; documentos técnicos de banco continuam em `backend/docs/database/`. A cópia `schema-reference.sql` não aparece na estrutura desejada enquanto sua utilidade não for comprovada, pois atualmente diverge das migrations e o setup já utiliza Flyway.

### 3.1 Specs e Tech Specs por módulo

Será utilizada uma única categoria de especificações em `docs/specs/`. Cada documento de módulo organiza duas perspectivas, mantendo-as distinguíveis:

1. **Especificação funcional:** propósito, responsabilidades, funcionalidades, regras de negócio, validações, restrições e relações com outros módulos.
2. **Especificação técnica:** modelo/persistência, API (com referência ao OpenAPI), camadas/serviços relevantes, transações, concorrência, segurança, dependências e testes.

As seis SPECs atuais já seguem em grande parte essa organização. O trabalho é revisar e corrigir conteúdo, status, rastreabilidade e lacunas, não reescrever tudo nem criar uma pasta paralela de Tech Specs. Não criar `shared.md` sem requisitos transversais concretos que não pertençam a um módulo.

### 3.2 Documentação do Backend e runbooks

- `backend/README.md`: entrada rápida para entender o Backend e encontrar os procedimentos corretos. Deve ser conciso e apontar para os guias detalhados.
- `docs/architecture/BACKEND-ARCHITECTURE.md`: arquitetura geral e organização interna. Permanece em `docs/architecture/`; não mover sem benefício demonstrado.
- `backend/docs/database/INTEGRITY-RULES.md`: invariantes, constraints, triggers, transações e locks do PostgreSQL. Permanece junto à documentação de banco.
- `docs/SETUP.md`: runbook de preparação e execução local do Backend.
- `backend/docs/database/DATABASE-SETUP.md` e `LOCAL-DATABASE.md`: procedimentos especializados para o Supabase Dev compartilhado e PostgreSQL local opcional. Manter separados porque são ambientes/procedimentos distintos, corrigindo referências de migrations.
- `docs/development/DEPLOYMENT-DOCKER-CD.md`: runbook compartilhado de infraestrutura Full Stack, sem duplicá-lo no README do Backend.

Não criar `backend/docs/RUNBOOK.md`: o inventário mostrou que `docs/SETUP.md` já cumpre essa função geral e os guias de banco cobrem os casos específicos. A revisão deve reduzir sobreposição entre esses documentos, não adicionar outro.

### 3.3 SDAs no repositório e no Notion

As dez SDAs continuarão no Notion e também serão versionadas em `docs/sdas/`, preservando identificadores, títulos, contexto, decisão, justificativa, consequências e status.

A revisão deverá:
- conferir SDA-001 a SDA-010 individualmente;
- comparar cada decisão com código, testes, contrato e configuração;
- registrar aplicação parcial, pendências e divergências sem reescrever a decisão para coincidir com o código;
- definir uma forma explícita de manter as cópias sincronizadas, sem divergência silenciosa.

D-015 e D-016 são decisões funcionais relacionadas, não SDAs; permanecem nos seus registros próprios no Notion e nas SPECs correspondentes.

### 3.4 Documentação compartilhada e artefatos independentes

- `docs/api/openapi.yaml` permanece como contrato formal da API.
- `docs/api/README.md` mantém convenções HTTP e semântica de API.
- `docs/testing/` e `docs/security/` permanecem como documentação compartilhada, sem duplicação em cada SPEC.
- `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, stack, CI e definição de pronto permanecem documentos gerais; atualizar links e orientações quando documentos referenciados forem removidos.
- Docker/CD/deploy full-stack permanece em `docs/development/`.
- SDAs são cópias versionadas no repo e no Notion; o Notion mantém planejamento, acompanhamento e histórico de discussão.

## 4. Inventário inicial e encaminhamento a verificar

Os encaminhamentos abaixo foram ajustados após a leitura dos arquivos e das referências. A execução ainda exige conferência final de links e de conteúdo antes de qualquer remoção.

| Documento/área atual | Encaminhamento |
|---|---|
| `backend/README.md` | Enxugar e manter como entrada rápida do Backend; direcionar procedimentos detalhados para os guias existentes. |
| `docs/SETUP.md` | Manter como runbook geral de setup/execução local; comparar e remover duplicações com o README do Backend. |
| `docs/architecture/BACKEND-ARCHITECTURE.md` | Manter no local atual e atualizar dependências, camada application, e-mail, sessão, scheduler e links. Não mover sem necessidade. |
| `backend/docs/database/INTEGRITY-RULES.md` | Manter na pasta de banco e atualizar contra migrations V1/V2/V5/V7, incluindo invariantes, triggers e locks. |
| `backend/docs/database/DATABASE-SETUP.md` | Manter como guia do Supabase Dev; conferir estado histórico, roles, V1–V7 e instruções de aplicação controlada. |
| `backend/docs/database/LOCAL-DATABASE.md` | Manter como alternativa local; corrigir a conferência pós-migration de V1/V2 para a cadeia completa V1–V7. |
| `backend/docs/database/schema-reference.sql` | Remover: snapshot A14 v3.3 divergente de V1–V7, sem referências ativas e sem função operacional necessária. Flyway é a única fonte de verdade; não criar outro snapshot substituto. |
| `docs/specs/*.md` | Manter as seis SPECs por módulo; revisar conteúdo funcional/técnico, dependências, status, pendências e rastreabilidade. Não criar `shared.md` sem conteúdo transversal real. |
| `docs/specs/SPEC-TEMPLATE.md` e README | Manter; explicitar no README a organização funcional/técnica já usada e atualizar fontes de referência, incluindo SDAs versionadas. |
| SDA-001 a SDA-010 no Notion | Reproduzir em `docs/sdas/`, auditar estado de aplicação e manter cópias sincronizadas. |
| `docs/development/IMPLEMENTATION-STATUS.md` | **Removido após migração.** Fatos duráveis foram distribuídos entre README, SPECs, arquitetura, CI-SETUP, DEPLOYMENT e Notion. |
| `docs/development/DEVELOPMENT-ORDER.md` | **Removido após reconciliação.** A sequência histórica do MVP estava concluída; orientação operacional futura permanece em DEPLOYMENT-DOCKER-CD e nas SPECs/arquitetura. |
| `docs/development/INFRASTRUCTURE-PLAN-AUDIT.md` | **Removido após consolidação.** Achados, evidências dos runs e limites foram incorporados a CI-SETUP, DEPLOYMENT-DOCKER-CD e Notion. |
| `docs/development/FASE-2-PLANO-EXECUCAO-TEMPORARIO.md` | Remover: era exclusivamente um plano temporário. Requisitos e decisões úteis já estão nas SPECs, arquitetura, SDAs e runbooks; estados e evidências de execução não serão duplicados em retrospectiva. |
| `docs/development/DEPLOYMENT-DOCKER-CD.md` | Manter como documentação compartilhada de infraestrutura; atualizar estado de PRs e separar preparação de deploy real. |
| `docs/testing/E2E-AUDIT-*.md` | Preservar como evidência histórica; não tratar como status ativo nem apagar por serem antigos. |
| `docs/architecture/README.md` | Incorporar orientação útil ao documento principal e remover o índice apenas se ficar redundante. |
| `docs/security/SECURITY-CHECKLIST.md` | Manter como checklist compartilhado e conferir pressupostos/procedimentos atuais. |
| `docs/development/TECH-STACK.md`, `CI-SETUP.md`, `DEFINITION-OF-DONE.md` | Manter como documentos gerais; atualizar fatos e links onde estiverem desatualizados. |

A remoção do snapshot SQL e do plano temporário da Fase 2 foi autorizada na revisão de 28/11/2026. O conteúdo normativo útil do plano foi conferido contra as fontes canônicas; não será criado documento histórico substituto. Flyway permanece como única fonte de verdade do schema.

## 5. Revisão do Notion

Revisar as páginas existentes relacionadas ao Backend sem reorganizar o workspace de forma ampla:

- plano de preparação e desenvolvimento do Backend;
- estado atual e andamento;
- lista de pendências;
- decisões e registros SDA-001 a SDA-010;
- log e registros de decisões relacionados que possam conter pendências ou contexto ainda válido.

A revisão deverá:
1. confrontar tarefas e estados com PRs, commits, código, testes e documentação atuais;
2. marcar entregas comprovadamente concluídas e encerrar a trilha de preparação do Backend quando as condições estiverem satisfeitas;
3. preservar registros históricos, distinguindo-os claramente do estado vigente;
4. reavaliar pendências antigas sem excluí-las por suposição;
5. manter pendências futuras reais, incluindo validações operacionais que ainda não tenham evidência;
6. refletir no Notion a estrutura documental adotada no repositório e os links correspondentes.

Não alterar ou apagar decisões aprovadas sem processo explícito de revisão da decisão.

## 6. Etapas de execução

### Etapa 1 — Baseline e inventário completo

- Confirmar a branch/base e o estado do repositório.
- Listar os documentos atuais e suas referências cruzadas.
- Ler os documentos candidatos a manutenção, consolidação, migração ou exclusão.
- Identificar links quebrados, conteúdo duplicado e informações sem fonte atual.
- Consultar as páginas relevantes do Notion e registrar conflitos com o repositório.

**Saída:** inventário revisado com destino proposto por arquivo e lista de divergências, sem exclusões.

### Etapa 2 — Conferência técnica e funcional

- Conferir os módulos e fluxos com o código atual.
- Conferir persistência e integridade com migrations V1–V7, entidades, repositories, constraints e testes.
- Conferir endpoints, DTOs, validações e respostas com o OpenAPI vigente.
- Conferir segurança, sessão, e-mail, scheduler, exportação e encerramento de conta com implementação e testes.
- Separar comportamento implementado, comportamento especificado, decisão aprovada e validação operacional ainda pendente.

**Saída:** matriz de evidências e correções necessárias, sem declarar como concluído o que não foi verificado.

### Etapa 3 — Atualização e consolidação dos documentos permanentes

- Atualizar README raiz e README do Backend apenas onde necessário.
- Atualizar arquitetura e regras de integridade.
- Consolidar os runbooks existentes em `docs/SETUP.md` e `backend/docs/database/`, sem criar `backend/docs/RUNBOOK.md`.
- Consolidar Specs funcionais e técnicas por módulo.
- Atualizar documentação de API e referências cruzadas sem substituir o OpenAPI.
- Preservar documentação compartilhada e de infraestrutura nos locais adequados.

**Saída:** documentação permanente coerente e navegável.

### Etapa 4 — SDAs e alinhamento com Notion

- Copiar as dez SDAs para `docs/sdas/` preservando conteúdo e identidade.
- Comparar cada decisão com a implementação e registrar evidências/estado.
- Definir e aplicar o mecanismo de sincronização entre repositório e Notion.
- Atualizar plano, andamento, pendências e links no Notion sem eliminar histórico.

**Saída:** decisões disponíveis nos dois locais e acompanhamento alinhado ao estado real.

### Etapa 5 — Remoção controlada de redundâncias

Somente depois das etapas anteriores:
- [x] retirar `IMPLEMENTATION-STATUS.md` após migrar informações ainda úteis;
- [x] retirar `DEVELOPMENT-ORDER.md` após reconciliar todas as pendências futuras;
- [x] retirar `INFRASTRUCTURE-PLAN-AUDIT.md` após transferir achados e confirmar que não resta informação única necessária;
- remover índices ou documentos redundantes apenas quando seu conteúdo estiver preservado e os links atualizados.

**Saída:** conjunto documental menor, sem perda de conhecimento necessário.

### Etapa 6 — Validação final

- Conferir links internos, caminhos, nomes e referências cruzadas.
- Conferir que todos os módulos e SDAs esperados estão representados.
- Verificar que nenhum documento removido era a única fonte de uma regra, decisão ou pendência.
- Fazer revisão ortográfica e de consistência de termos, versões, datas e status.
- Executar apenas verificações documentais apropriadas; não executar testes de aplicação como se o código tivesse sido alterado.
- Revisar o diff completo e registrar arquivos criados, alterados, movidos e removidos.

**Saída:** documentação pronta para revisão em PR, com resumo das mudanças e pontos que continuarem pendentes.

## 7. Critérios de conclusão

- A documentação descreve o estado atual do Backend e diferencia claramente o que está implementado do que está pendente de validação.
- Cada módulo possui uma especificação funcional e técnica organizada em um único documento.
- As SDAs 001–010 estão disponíveis no repositório e no Notion, com conteúdo e status coerentes.
- O README do Backend é uma entrada concisa, sem duplicar os runbooks existentes.
- Arquitetura, integridade e operação possuem locais claros e sem sobreposição desnecessária.
- OpenAPI permanece preservado como contrato formal.
- Documentos compartilhados continuam acessíveis e não foram indevidamente movidos para dentro de `backend/`.
- Os três documentos candidatos à remoção só são excluídos após migração e conferência de seu conteúdo útil.
- Links e referências cruzadas estão atualizados.
- Nenhuma alteração de implementação, banco ou infraestrutura foi introduzida.

## 8. Limites e aprovações

- Esta branch não autoriza merge automático nem alterações na `main`.
- Não executar reset, clean, rebase, merge ou exclusão de worktrees.
- Não apagar arquivos, páginas ou decisões antes da revisão do conteúdo e confirmação de destino.
- Não modificar código, migrations, workflows, secrets, ambientes ou bancos.
- Se a auditoria revelar que uma decisão arquitetural precisa mudar, registrar o conflito e discutir separadamente antes de editar a SDA.
- Ao final, revisar o diff e os checks da PR antes de qualquer decisão de merge.


## 9. Registro de execução — Etapa 1: inventário preliminar (28/11/2026)

**Branch:** `docs/backend-documentation-review`  
**Commit de referência antes deste registro:** `72c1397269c1476a9cc38a8497bbbf2dcc75a9f0`  
**Base:** `main` em `923711eaa09875ca921b73dde6713667a8994412`

Este registro consolida observações confirmadas pela listagem dos diretórios, leitura dos documentos principais do repositório e consulta das páginas relevantes do Notion. Não conclui a auditoria técnica nem autoriza exclusões.

### 9.1 Estrutura encontrada

- Raiz: `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, `backend/`, `docs/`, `frontend/`, `infrastructure/`, arquivos Compose e scripts.
- `backend/`: README, Dockerfile, Maven Wrapper, configuração e código; `backend/docs/` contém atualmente apenas `database/`.
- `backend/docs/database/`: `DATABASE-SETUP.md`, `LOCAL-DATABASE.md` e `INTEGRITY-RULES.md`.
- `docs/`: `SETUP.md`, `api/`, `architecture/`, `development/`, `security/`, `specs/` e `testing/`.
- `docs/architecture/`: `BACKEND-ARCHITECTURE.md` e README curto.
- `docs/specs/`: README, `SPEC-TEMPLATE.md` e seis SPECs (`usuario`, `professor`, `aluno`, `agenda`, `financeiro`, `pagina-publica`). Não existe `shared.md`.
- `docs/api/`: README de convenções e `openapi.yaml`.
- `docs/testing/`: duas auditorias E2E datadas (25 e 26/11).
- `docs/security/`: checklist de segurança.
- Não existe `docs/sdas/`; as dez SDAs estão no Notion.

### 9.2 Retificações à estrutura inicialmente ilustrada

A árvore da seção 3 é conceitual e não deve ser aplicada literalmente sem análise de necessidade.

1. **Não criar `docs/specs/shared.md` por antecipação.** As seis SPECs existentes já têm seções funcionais e técnicas (responsabilidade, funcionalidades, regras, persistência, API, segurança, transações/dependências e testes). A revisão deve corrigir lacunas e inconsistências, não reescrever tudo apenas para adequar ao rótulo “Specs + Tech Specs”. Uma SPEC transversal só será criada se houver conteúdo que não pertença naturalmente a nenhum módulo.
2. **Não criar `backend/docs/RUNBOOK.md` antes de reconciliar os guias existentes.** Já existe `docs/SETUP.md`, além de instruções operacionais no `backend/README.md` e nos dois guias de banco. Decidir se o melhor resultado é consolidar, mover ou dividir esses conteúdos de forma justificada. Não manter runbooks concorrentes.
3. **Não mover a arquitetura automaticamente para `backend/docs/`.** Avaliar se `docs/architecture/BACKEND-ARCHITECTURE.md` deve permanecer onde está ou ser movido, considerando referências e navegação. Evitar movimentação sem benefício concreto.

### 9.3 Achados documentais confirmados

| Item | Evidência observada | Tratamento necessário |
|---|---|---|
| README do Backend | Documento extenso (aprox. 24 KB), com setup, variáveis, execução, Compose, health, migrations e limitações de provedores de e-mail. | Separar entrada rápida de procedimentos detalhados; preservar alertas operacionais e de segurança. |
| Setup local | `docs/SETUP.md` já cobre pré-requisitos, Windows, ambiente e execução do Backend. | Comparar com README e guias de banco antes de consolidar. |
| Banco local | `LOCAL-DATABASE.md` ainda instrui conferir somente V1 e V2 em um trecho, embora a cadeia atual seja V1–V7. | Corrigir após conferir o procedimento completo. |
| Snapshot SQL | O arquivo identifica A14 v3.3 e não incorpora V4–V7; `DATABASE-SETUP.md` já proíbe seu uso operacional e não há referências ativas. | Remover; não gerar snapshot substituto. Flyway e A14 são fontes próprias para evolução e modelo. |
| Arquitetura | Revisão indicada em 25/11; ainda descreve adaptadores `noop` e `resend`, e contém referências antigas a Docker/Compose/CD pendentes. | Atualizar após conferência do código e dos PRs posteriores. |
| Estado da implementação (inventário inicial) | Na fotografia inicial, `IMPLEMENTATION-STATUS.md` tinha referência de 27/11 no SHA da PR #65, anterior às PRs #67 e #69. | Achado tratado: fatos duráveis migrados e arquivo removido após conferência. |
| Ordem de desenvolvimento (inventário inicial) | `DEVELOPMENT-ORDER.md` continha sequência histórica já concluída e apontava para o status datado. | Dependências futuras reconciliadas; arquivo removido após atualização das referências. |
| Auditoria de infraestrutura | Registra achados originais e evidências posteriores, mas também limitações ainda abertas (proteções externas, hospedagem e integração funcional). | Transferir apenas pendências/evidências ainda necessárias; manter o documento de implantação como referência operacional. |
| Plano temporário da Fase 2 | Documento de execução temporária, com status e instruções obsoletos. | Leitura integral concluída; conteúdo funcional/técnico útil conferido contra SPECs, arquitetura, SDAs e runbooks. Remover sem criar retrospectiva ou plano substituto. |
| Infraestrutura compartilhada | `DEPLOYMENT-DOCKER-CD.md` descreve Docker/Compose/CD e validações full-stack; deploy hospedado não foi realizado. | Manter como documentação compartilhada, atualizar apenas com evidência e evitar duplicação no Backend. |
| SPECs | As seis SPECs já têm estrutura funcional/técnica; `usuario.md` é significativamente maior e inclui RF44/D-016. | Auditar conteúdo, rastreabilidade, status e coerência; não padronizar volume artificialmente. |

### 9.4 Divergências Notion ↔ repositório que exigem validação

- `03_ANDAMENTO` e `01_ESTADO-ATUAL` contêm fotografias de 16/11 que descrevem Agenda, página pública e partes do Backend como pendentes. Não usar esses trechos como estado vigente.
- A página `pendencias` mantém listas e registros antigos (incluindo referências a V1–V5 e ausência de Agenda) que precisam ser reconciliados com entregas posteriores. Preservar histórico; encerrar ou rotular pendências superadas sem apagar rastreabilidade.
- **Achado histórico da primeira leitura do LOG:** D-016 aparecia como aprovada/aplicada em documentos, mas com implementação Backend pendente. A verificação posterior confirmou o fluxo RF44 e o status do LOG foi corrigido no Notion (ver seção 10.9).
- D-015 permanece aprovada com checklist pendente na SPEC da página pública, OpenAPI, Backend e testes. A SPEC atual cita D-015; a conformidade do código/contrato ainda precisa ser verificada.
- SDA-001, SDA-002 e SDA-003 mantêm checklists/status de aplicação incompleta no Notion, enquanto a arquitetura e o estado técnico descrevem `application`, limites modulares e transações transversais. Verificar código e testes antes de atualizar status.
- SDA-004 descreve tarefa diária implementada, mas recuperação após indisponibilidade e validação operacional do scheduler continuam sem evidência suficiente. Não marcar integralmente aplicada apenas pela existência de `@Scheduled`.
- SDA-005 ainda afirma que provedor real está pendente e cita apenas Resend; PR #69 adicionou adaptador SMTP Gmail. Entrega real com credenciais e validação operacional precisam ser distinguidas da existência do adaptador.
- SDA-007 continua parcialmente aplicada, especialmente quanto à topologia final, cookies, HTTPS e validação integrada.
- SDA-008 tem checklist marcado, mas status geral parcialmente aplicado; conferir configuração atual antes de resolver a inconsistência.
- SDA-009 mantém revisão de cobertura pendente; Testcontainers/CI não comprovam, por si só, todos os critérios previstos.
- SDA-010 distingue implantação inicial operacional de implantação final para apresentação; não reduzir essa distinção.
- As SDAs são dez decisões (001–010). D-015 e D-016 são decisões funcionais/de produto, não devem ser renomeadas ou incluídas como SDAs.

### 9.5 Estado desta etapa

A Etapa 1 permanece **em andamento**. Foram confirmados diretórios, arquivos principais, estrutura das seis SPECs, existência das dez SDAs no Notion e divergências documentais evidentes. Ainda falta concluir a leitura cruzada das referências, dos documentos compartilhados e das páginas de acompanhamento, além de verificar a completude do conteúdo do Notion onde houver blocos omitidos/truncados.

Nenhum arquivo foi movido ou removido. Nenhuma SDA, decisão D, pendência ou status de implementação foi alterado. Nenhum código, migration, workflow, banco ou configuração foi modificado.


### 9.6 Referências cruzadas e documentos compartilhados

A leitura do README raiz e do `AGENTS.md` revelou que a remoção dos documentos candidatos exige atualização coordenada dos índices e instruções:

- O README raiz foi simplificado e atualizado para o estado pós-PRs #65 e #68; links para os três documentos retirados foram removidos.
- O `AGENTS.md` e `.ai/PROJECT_CONTEXT.md` foram atualizados; a antiga dependência de `DEVELOPMENT-ORDER.md` foi substituída por referências permanentes de arquitetura, SPECs e infraestrutura.
- `docs/development/CI-SETUP.md` e `TECH-STACK.md` ainda têm datas e referências de estado anteriores às PRs mais recentes; precisam de atualização factual, não de remoção automática.
- `docs/development/DEFINITION-OF-DONE.md` contém critérios reutilizáveis e orientação específica para mudanças documentais; manter como documento geral.
- `docs/security/SECURITY-CHECKLIST.md` é checklist geral de segurança, não documentação exclusiva do Backend; manter e revisar pressupostos.
- As auditorias E2E de 25 e 26/11 são evidências históricas com cobertura, limitações e achados; preservar como histórico. A existência de testes posteriores não transforma os relatórios em status atual nem autoriza apagar a trilha de auditoria.
- `docs/development/FASE-2-PLANO-EXECUCAO-TEMPORARIO.md` foi lido integralmente. As regras de exportação RF44 e encerramento D-016, a distinção de visibilidade D-015, as regras de anonimização RF40 e os critérios de e-mail/arquitetura já estão nas SPECs e documentos técnicos canônicos. Os status antigos, passos de implementação, ordem individual e evidências repetidas não têm destino documental próprio. Remover o plano, sem criar retrospectiva.
- A sobreposição entre `DEPLOYMENT-DOCKER-CD.md` e `INFRASTRUCTURE-PLAN-AUDIT.md` foi resolvida: achados e evidências únicas foram consolidados no plano operacional e em `CI-SETUP.md`, e o relatório redundante foi retirado.

### 9.7 Encerramento do inventário estrutural

A listagem de diretórios e a leitura inicial das referências centrais estão concluídas. A Etapa 1 pode ser considerada concluída quanto ao **inventário estrutural e à identificação de divergências**, mas as decisões de destino por arquivo permanecem provisórias até a conferência técnica da Etapa 2.

Nenhum arquivo foi movido ou removido. Nenhuma SDA, decisão D, pendência ou status de implementação foi alterado. Nenhum código, migration, workflow, banco ou configuração foi modificado.


## 10. Registro de execução — Etapa 2: verificação técnica preliminar (28/11/2026)

A conferência abaixo utiliza código, testes, configuração, migrations, OpenAPI, histórico de PRs e decisões do Notion. “Implementado” significa que há evidência no repositório; não equivale automaticamente a validação operacional em ambiente hospedado.

### 10.1 Decisões arquiteturais (SDA-001 a SDA-010)

| SDA | Evidência no estado atual | Avaliação preliminar / limite |
|---|---|---|
| SDA-001 — monólito modular | Pacotes separados para `usuario`, `professor`, `aluno`, `agenda`, `financeiro`, `pagina_publica` e `shared`; Services públicos usados nas dependências observadas. | Estrutura modular aplicada. A matriz em `BACKEND-ARCHITECTURE.md` está incompleta: `AgendaService` também depende de `pagina_publica.service.ModalidadeAulaService` para validar propriedade de modalidade. A comunicação observada é por Service, não por Repository. Não foi identificada suíte dedicada de arquitetura/ArchUnit no inventário de testes/POM. Não declarar limites automaticamente protegidos. |
| SDA-002 — camada application | Pacote `application/usecase` contém `CadastroProfessorUseCase`, `InativarAlunoUseCase`, `AnonimizarAlunoUseCase`, `PublicarPerfilPublicoUseCase`, `ExportarContaUseCase` e `EncerrarContaUseCase`. | Estrutura e casos transversais estão implementados. Conferir se toda orquestração transversal prevista foi alocada nessa camada; ver divergência SDA-003/SDA-004 abaixo. |
| SDA-003 — atomicidade entre módulos | `@Transactional` em casos de uso transversais; testes de rollback em `AgendaRollbackIntegrationTest`, `EncerrarContaAtomicidadeIntegrationTest` e testes de publicação. E-mail e invalidação de sessões do encerramento ocorrem após commit. | Atomicidade é comprovada em fluxos relevantes. Há divergência arquitetural a resolver: operações Agenda↔Financeiro (criação, remarcação e cancelamento de aulas/cobranças) são coordenadas diretamente por `AgendaService`, que possui `@Transactional`, em vez de um caso de uso `application`. Não alterar a SDA nem declarar aplicação integral antes de decidir se isso é exceção aceita ou desvio. |
| SDA-004 — agendamento e recuperação mensal | `GeracaoCobrancaAgendador` usa cron diário `0 0 6 * * *` em `America/Sao_Paulo`; `FinanceiroService` recupera ciclos ausentes, processa cada plano em transação independente e usa inserção idempotente. `FinanceiroRegrasIntegrationTest` cobre recuperação de ciclos, idempotência, datas, concorrência e múltiplos planos. | Recuperação e integridade têm cobertura de integração. Duas ressalvas: o agendador delega diretamente a `GeracaoCobrancaService`, não a um caso de uso `application` como a SDA determina; e a execução real disparada pelo cron em ambiente ativo não foi observada. Não marcar integralmente aplicada sem resolver/documentar essas diferenças. |
| SDA-005 — e-mail | Contrato `EmailSender`, `EmailDispatcher` pós-commit e adaptadores NoOp, Resend e SMTP. PR #69 adicionou SMTP Gmail; testes de seleção/configuração e `SmtpEmailSenderTest`. PR #69 reporta 40 testes de e-mail e 527 testes Backend aprovados. | Abstração e dois provedores reais estão implementados. A entrega Resend foi confirmada historicamente no endereço autorizado; entrega real pelo Gmail ainda não foi validada com credenciais. Manter essa distinção no status. |
| SDA-006 — sessões | `SecurityConfig` usa `HttpSessionSecurityContextRepository`, `SessionRegistryImpl`, `JSESSIONID`, política de sessão HTTP e timeout 30m; `SessionConfigTest` valida timeout e cookies; encerramento invalida sessões registradas. | Aplicada para MVP de instância única. A premissa de instância única e a ausência de sessão distribuída continuam sendo limites explícitos. |
| SDA-007 — CORS/CSRF/cookies | CORS com origens explícitas, credenciais, allowlist sem wildcard; CSRF habilitado com `XSRF-TOKEN`/`X-XSRF-TOKEN`; testes de CORS e atributos de cookies. | Implementação base aplicada. `Secure`/SameSite e validação final dependem da topologia hospedada; manter parcial até essa validação. |
| SDA-008 — banco/migrations | PostgreSQL 17; `ddl-auto=validate`; Flyway desabilitado por padrão; profile `migration` com `FLYWAY_*`; credenciais runtime `DB_*`; migrations V1–V7. | Código e configuração atendem à decisão. A última evidência direta do Supabase Dev é de 24/11 e é histórica; não afirmar que privilégios/estado live foram revalidados nesta revisão. |
| SDA-009 — testes PostgreSQL | `AbstractApiIntegrationTest` usa Testcontainers PostgreSQL e ativa Flyway; POM contém dependências Testcontainers; CI Backend utiliza PostgreSQL 17.11. Há testes de API, autorização, constraints, transações, concorrência e fluxos críticos. | Estratégia e CI implementadas. O checklist de revisão de cobertura do Notion ainda precisa ser reconciliado com uma matriz objetiva de evidências; a existência da suíte, isoladamente, não prova que todo critério da decisão foi revisado. |
| SDA-010 — implantação hospedada | Docker, Compose e CD de imagem GHCR integrados; PR #64 preparou hospedagem. | A decisão de implantação inicial operacional ainda não foi executada em serviço hospedado; a implantação integrada para apresentação também não. Manter status não aplicado, sem confundir preparação técnica com deploy. |

### 10.2 Decisões funcionais relacionadas

- **D-015 — visibilidade administrativa e pública:** a implementação observada separa `PublicProfileResponse`/`ModalidadePublicaResponse` da representação pública `PublicPageResponse`/`ModalidadePublicadaResponse`. O GET administrativo e a resposta de publicação retornam preços persistidos independentemente de `mostrarValores`; a consulta pública mascara preço e data quando a opção está desligada. `PerfilPublicoApiTest`, `PublicPageApiTest` e OpenAPI descrevem os contratos distintos. O checklist Notion ainda aparece pendente, portanto precisa ser atualizado após revisão final dos trechos de SPEC/contrato.
- **D-016 — anonimização imediata no encerramento:** `EncerrarContaUseCase` aplica RF15 aos alunos ativos, anonimiza alunos ativos/inativos, remove perfil público, analytics e tokens, anonimiza professor/conta, invalida sessões e tenta enviar confirmação após commit. Testes cobrem atomicidade, alunos já inativos, dados financeiros preservados, sessões e falhas pós-commit. O LOG/decisão no Notion ainda indica implementação Backend pendente; esse status está desatualizado frente às evidências atuais e deve ser reconciliado.
- D-015 e D-016 não são SDAs e devem permanecer como decisões funcionais distintas das SDA-001 a SDA-010.

### 10.3 Persistência e documentação de banco

- A cadeia Flyway efetiva é V1–V7; os arquivos são a fonte de verdade.
- `LOCAL-DATABASE.md` orienta conferir apenas V1 e V2 após a primeira execução. Isso está desatualizado e deve ser corrigido para conferir toda a cadeia V1–V7 e o histórico de migrations.
- `schema-reference.sql` era materialmente divergente da cadeia atual e não tinha referências ativas. O arquivo será removido; não será mantida uma segunda representação executável do schema. `DATABASE-SETUP.md` identifica Flyway como fonte de verdade e enumera V1–V7.
- `INTEGRITY-RULES.md` contém informação técnica útil sobre triggers, locks e invariantes; deve ser atualizado contra V1/V2/V5/V7, não substituído por um resumo.

### 10.4 Estado da Etapa 2

A verificação técnica permanece **em andamento**. Foram confirmados os principais mecanismos de arquitetura, transações, sessão, e-mail, scheduler, contrato D-015, encerramento D-016 e configuração Flyway/Testcontainers. Permanecem pendentes: auditoria completa dos módulos e SPECs, conferência de todas as constraints e regras com migrations, validação final de SDA-001/SDA-003/SDA-004 com o responsável pelo projeto, leitura cruzada final do OpenAPI e revisão objetiva da cobertura SDA-009.

Nenhuma implementação foi alterada. Nenhuma decisão ou status no Notion foi alterado nesta etapa.


### 10.5 Revisão inicial das SPECs e da fonte A14

As seis SPECs já são documentos híbridos: as seções 1–3 concentram objetivo, funcionalidades e regras; as seções 4–10 concentram modelo, API, validações, segurança, transações/dependências e testes. O template atual também prevê essa divisão, embora não use dois títulos-pai explícitos. Portanto, a unificação funcional/técnica não exige criar uma segunda coleção de Tech Specs nem reescrever as seis SPECs do zero. A prioridade será corrigir inconsistências, melhorar rastreabilidade e separar claramente o que é comportamento funcional do que é implementação.

Achados por módulo:

- **usuario:** a seção de pendências ainda diz que provedor de e-mail está por escolher/implementar. Hoje há NoOp, Resend e SMTP. A pendência de templates definitivos continua verdadeira (EmailsDeConta ainda contém conteúdo mínimo em texto puro), e o envio real pelo Gmail ainda não foi validado. A pendência de teste temporal de expiração de sessão também continua verdadeira: SessionConfigTest verifica configuração de 30m, não o decurso real do tempo.
- **professor:** a pendência de confirmar o cadastro inicial e os campos da A14 precisa ser reavaliada contra CadastroProfessorUseCase, migrations e o modelo A14; não fechar enquanto a fonte de modelagem estiver divergente.
- **aluno:** a pendência de confirmar campos/limites com A14 também depende da revisão do modelo; a revisão legal final antes do lançamento público é uma pendência de produto/lançamento, não uma pendência de implementação do módulo.
- **agenda:** o status e as validações citam branch feature/backend-agenda, SHA da PR #22 e suíte de 189 testes; isso é evidência histórica, não status atual. A seção de dependências não menciona ModalidadeAulaService de pagina_publica, usado por AgendaService para validar modalidade. Atualizar a descrição com a dependência real e indicar que a matriz de arquitetura precisa refletir isso. A referência V1/V2 para a tabela AULA pode permanecer se confirmada como válida; não confundir versão de migration da tabela com a cadeia total do schema.
- **financeiro:** a seção intitulada “Pendências” contém vários fatos já implementados (geração mensal, integração com Agenda, índices, CSV e regras de integridade), portanto não funciona como lista de pendências. Reorganizar em conteúdo técnico/decisões implementadas e pendências reais. A afirmação de que a geração mensal delega para application conflita com o código atual, em que o scheduler chama GeracaoCobrancaService diretamente; manter a divergência explícita até decisão.
- **pagina-publica:** a seção 10.7 ainda alerta que LegalAcceptanceFilter pode bloquear GET público e POST de eventos. O código atual já possui exceções específicas para essas rotas, excluindo perfil e indicadores; atualizar o texto e acrescentar referência a testes pertinentes. D-015 está descrita na SPEC e implementada no código/contrato, embora o checklist Notion esteja desatualizado. A seção de pendências ainda pede conferência de A14/migrations, que depende da revisão da fonte A14.

### 10.6 Divergências identificadas na A14 do Notion

A página F3_A14_modelo-de-dados declara modelo 3.4, atualização de 14/11/2026 e estado vigente, mas seu conteúdo/validação ainda reflete um estado anterior às migrations V5–V7 e a decisões posteriores. Exemplos concretos:

- A validação da A14 registra V1–V4 aplicadas em 16/11; o repositório contém V1–V7 e DATABASE-SETUP.md registra auditoria direta do Supabase Dev em 24/11 confirmando V1–V7 e checksums.
- A A14 afirma que cobrança mensal cancelada libera o período para nova cobrança. A V5 e a SPEC Financeiro atuais estabelecem unicidade por plano_id + periodo_inicio para todos os status, inclusive cancelado, impedindo recriação automática.
- A A14 permite geração nativa de UUIDv7 no PostgreSQL se disponível; SDA-008 e a configuração técnica do projeto determinam geração UUIDv7 na aplicação.
- O texto de rastreabilidade/modelo precisa ser confrontado com D-016 e a política de anonimização/retensão atual, não apenas copiado para as SPECs.
- A seção de validação do MER/DBML afirma que a revisão/regeneração do diagrama permanece pendente.

A A14 é uma fonte de modelagem do produto e não será alterada silenciosamente como parte da revisão editorial do Backend. As divergências devem ser apresentadas ao responsável para aprovação da atualização do modelo e do número de versão; até lá, SPECs e documentos técnicos devem distinguir claramente a decisão aprovada, o schema realmente migrado e a documentação A14 ainda divergente.

### 10.7 Consequência para a estrutura simplificada

A estrutura final deverá evitar novos arquivos desnecessários:
- manter as seis SPECs como documentos únicos por módulo, com conteúdo funcional e técnico organizado;
- não criar shared.md sem escopo transversal identificado;
- manter o README de Specs como índice e regra de autoridade/rastreabilidade;
- avaliar a manutenção de SPEC-TEMPLATE.md como modelo reutilizável, atualizando-o para refletir a separação funcional/técnica e as fontes SDA/A14;
- não criar uma pasta paralela de Tech Specs.


### 10.8 Proveniência da regra de cobrança mensal cancelada

A divergência sobre cobranças mensais canceladas foi conferida também no histórico de decisões do projeto. Em 16/11/2026, o responsável aprovou expressamente que uma cobrança mensal cancelada permanece como registro histórico e impede nova geração automática para o mesmo plano/início de período; uma eventual reemissão futura deve ser um caso de uso explícito e rastreável. Essa aprovação foi refletida na SPEC Financeiro e na migration V5.

Portanto, a regra atual não é uma inferência feita a partir do código. O problema documental é que a A14 v3.4 e os trechos antigos de D-012/A14 ainda preservam a regra anterior de que cobrança cancelada libera o período. A atualização futura deve manter o texto histórico e registrar o refinamento aprovado em 16/11, sem apagar a decisão original nem atribuir a D-012 uma regra que não constava dela originalmente.


### 10.9 Atualizações de acompanhamento feitas no Notion

Após conferir código, testes e contratos, foram atualizados registros específicos sem apagar o histórico:

- D-015: status e checklist atualizados para aplicada no Backend (SPEC, OpenAPI, implementação e testes). A regeneração de PDF permanece não bloqueante.
- D-016: status e checklist atualizados para implementação e testes Backend concluídos, além dos documentos já atualizados.
- LOG: status de D-015 e D-016 corrigidos e linhas de aplicação pendente de D-015 retiradas da tabela de pendências.
- SDA-001: status permanece parcial; registrado que a matriz de dependências omite Agenda → pagina_publica e que não foi identificada proteção arquitetural automatizada.
- SDA-002: estrutura application marcada como existente; registrada a presença de casos de uso e as orquestrações ainda fora dessa camada.
- SDA-003: limites transacionais e testes de rollback registrados como implementados; divergência Agenda↔Financeiro fora de application explicitada.
- SDA-004: recuperação de ciclos e testes PostgreSQL marcados; execução real do cron e delegação fora de application permanecem pendentes.
- SDA-005: adaptadores Resend e SMTP Gmail registrados como implementados; entrega real Gmail permanece pendente.
- SDA-008: status atualizado para aplicado em código/configuração, com a auditoria Supabase Dev de 24/11 identificada como evidência histórica.
- SDA-009: revisão de cobertura concluída e registrada com matriz resumida de constraints, transações, autorização e fluxos críticos; CI da PR #69 reportou 527 testes Backend aprovados.
- `03_ANDAMENTO`, `01_ESTADO-ATUAL` e `pendencias`: inserida atualização operacional de 28/11, preservando os blocos antigos como histórico e distinguindo implementação de validações operacionais.

A situação descrita neste parágrafo é histórica e foi superada pela autorização do responsável em 28/11/2026: a A14 foi atualizada para v3.5 e D-012 recebeu aditamento de implementação, conforme registrado na seção 10.10. A imagem MER/dbdiagram permaneceu intocada.


### 10.10 Continuação da revisão documental — 28/11/2026

Após autorização expressa do responsável, a A14 foi atualizada no Notion para a versão 3.5, com data de 28/11/2026. O texto agora reflete a geração UUIDv7 exclusivamente na aplicação, a cadeia V1–V7 confirmada na auditoria de 24/11 e a regra aprovada de que cobrança mensal cancelada permanece ocupando plano/período e não pode ser recriada automaticamente. O registro D-012 recebeu aditamento datado, sem criar nova decisão nem reescrever o texto histórico. A imagem do MER e o link dbdiagram foram preservados; revisão/regeneração visual continua pendente.

A revisão técnica prosseguiu com conferência direta de arquivos Java, migrations e documentos. Foram atualizados nesta branch:

- `docs/architecture/BACKEND-ARCHITECTURE.md`: correção dos adaptadores de e-mail (NoOp, Resend e SMTP), descrição real da orquestração do scheduler e Agenda, dependência Agenda → Página pública registrada como divergência da matriz SDA-001, referências SDA/D e estado real de Docker/Compose/CD/deploy.
- `docs/specs/financeiro.md`: referência A14 v3.5; geração mensal descrita como chamada direta do scheduler para `GeracaoCobrancaService`, sem UseCase application intermediário; seção 10 reorganizada entre implementado e pendências reais; exceção V7 da anonimização de descrição de cobrança cancelada documentada.
- `docs/specs/usuario.md`: provedores NoOp, Resend e SMTP reconhecidos como implementados; templates definitivos e entrega real Gmail/SMTP permanecem pendentes; a validação da transação `REPEATABLE_READ` da RF44 foi atualizada após conferência dos testes PostgreSQL 17.11/Testcontainers.
- `docs/specs/professor.md`, `aluno.md`, `agenda.md` e `pagina-publica.md`: A14 v3.5 referenciada; estado histórico da Agenda corrigido; dependência de modalidade explicitada; alerta obsoleto do LegalAcceptanceFilter substituído pelas exceções específicas existentes.
- `docs/specs/README.md` e `SPEC-TEMPLATE.md`: fontes de autoridade, SDAs e propriedade de transações descritas sem presumir que toda operação transversal precisa passar por application.
- `backend/docs/database/LOCAL-DATABASE.md`: pós-migration passa a exigir conferência da cadeia vigente (V1–V7 nesta revisão), não apenas V1/V2.
- `backend/docs/database/INTEGRITY-RULES.md`: V7 documentada como exceção estrita para limpar descrição de cobrança cancelada em RF40; ordem global de locks esclarecida como Conta → Aluno → Plano → Aula → Cobrança quando aplicável.
- `backend/docs/database/INTEGRITY-RULES.md` e `docs/specs/financeiro.md`: ordem dos locks Agenda↔Financeiro conferida contra `AgendaService`, `FinanceiroService`, `AulaRepository` e repositórios financeiros. O fluxo efetivo é Plano → Aula → Cobrança; a Agenda solicita o lock do Plano ao Financeiro antes de bloquear a Aula. As descrições ambíguas foram corrigidas.
- `README.md`, `backend/README.md`, `AGENTS.md`, `.ai/ARCHITECTURE.md`, `docs/architecture/README.md` e `docs/development/TECH-STACK.md`: entradas e estados desatualizados foram simplificados/atualizados; referências aos documentos removidos foram conferidas e atualizadas.
- `docs/development/CI-SETUP.md`: referência atualizada para `main` em `923711eaa09875ca921b73dde6713667a8994412` (28/11/2026); comando de preparação do `.env` evita sobrescrever arquivo local existente.
- `docs/development/DEPLOYMENT-DOCKER-CD.md`: reduzido de aproximadamente 43 KB para runbook operacional; preserva topologias, configuração, comandos, healthchecks, atualização/rollback por digest e checklist futuro Render/Vercel/Supabase. Histórico de fases, execuções e digests antigos foi retirado; matriz de e-mail Resend/SMTP Gmail e requisitos de proxy/cookies/CSRF/headers foram consolidados. `FRONTEND-VERCEL-INTEGRATION.md` foi removido no commit `2f64086` após migração dos requisitos.
- `docs/development/CI-SETUP.md`: agora trata somente da configuração, gates e evidências de CI/CD; digest antigo da PR #65 removido para não sugerir que é a versão atual. Procedimentos de operação/rollback remetem ao runbook.
- As dez SDAs foram copiadas para `docs/sdas/SDA-001.md` a `SDA-010.md`, com índice e regra de sincronização. O Notion continua sendo o registro original; as cópias não alteram o conteúdo aprovado, preservam status e notas de revisão de 28/11.
- Notion `Plano de Preparação e Desenvolvimento do Backend`: a sequência individual temporária de 21/11 foi retirada, sem cópia; a página agora aponta para as fontes canônicas. A página `pendencias` foi atualizada para A14 v3.5/V1–V7 e registra a remoção do plano temporário e do snapshot SQL.

### 10.11 Achados técnicos ainda abertos

- **SDA-001:** a dependência Agenda → `ModalidadeAulaService` foi documentada, mas a decisão sobre responsabilidade/limite de domínio permanece com o responsável; não foi identificada proteção automatizada por ArchUnit.
- **SDA-002/SDA-003:** a camada `application` existe e coordena vários casos de uso; Agenda↔Financeiro segue coordenado em `AgendaService`. A documentação descreve o estado real e preserva a divergência sem mudar a decisão.
- **SDA-004:** o scheduler chama diretamente `GeracaoCobrancaService`, apesar de SDA-004 prever caso de uso em application; execução real do cron às 06:00 ainda não foi observada.
- **SDA-005:** SMTP Gmail implementado, mas entrega real com credenciais não validada. `EmailsDeConta` ainda usa conteúdo mínimo em texto puro.
- **SDA-007/SDA-010:** configuração final de cookies/CORS, topologia hospedada e deploy seguem dependentes de ambiente/decisão; não foram declarados concluídos.
- **SPEC Professor/Aluno:** cadastro inicial de Professor foi conferido contra DTOs, Services, entidade e A14 v3.5; os limites coincidem, e Instagram começa nulo por ser opcional e atualizado no fluxo de publicação. Para Aluno, o responsável confirmou em 28/11 que `responsavel_contato` representa exclusivamente telefone, com limite funcional de 30 caracteres. A coluna `VARCHAR(254)` em A14/V1 é apenas capacidade física maior; DTO e OpenAPI continuam sendo o limite do contrato. Não é necessária alteração de A14, migration ou código.
- **schema-reference.sql:** removido no commit `36242eb`; snapshot divergente e sem utilidade operacional comprovada. Flyway permanece como fonte de verdade.
- **backend/README.md:** foi simplificado para entrada rápida; validar links relativos e conferir que nenhum procedimento operacional exclusivo ficou sem destino.
- **Planos e relatórios temporários:** `IMPLEMENTATION-STATUS.md`, `DEVELOPMENT-ORDER.md` e `INFRASTRUCTURE-PLAN-AUDIT.md` foram removidos após migração e conferência (commits `cc4998d`, `2f48a7c` e `434d6f3`). `FASE-2-PLANO-EXECUCAO-TEMPORARIO.md` foi removido no commit `e774c5d` após leitura integral e conferência do conteúdo normativo contra as fontes canônicas; `FRONTEND-VERCEL-INTEGRATION.md` foi removido no commit `2f64086` após consolidação dos requisitos no runbook de infraestrutura. Não foram criadas retrospectivas substitutas. Relatórios E2E mantidos continuam sendo evidências de QA com utilidade própria, não planos temporários.

**Limite da rodada:** nenhuma implementação, migration, configuração operacional ou banco foi alterado. Foram removidos apenas documentos temporários/duplicados após migração e conferência: plano da Fase 2, snapshot SQL e plano separado de integração Vercel. Nenhum PR foi criado e nenhuma integração à `main` foi solicitada.
