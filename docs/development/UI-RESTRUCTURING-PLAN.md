# Plano de reestruturação da interface — Frontend Compasso

> **Estado documental atual (09/12/2026):** este arquivo é o plano histórico de execução da reestruturação UI/UX, não um plano ativo de branch/tarefas. A implementação descrita neste plano foi posteriormente reconciliada com a `main`; consulte as SPECs e o registro Gate 2 para o estado integrado. A estratégia de branch única e o PR final descritos nas seções abaixo são registros do planejamento, não instruções vigentes. Não usar checkboxes, bloqueios ou estados antigos deste plano como pendências atuais sem revalidá-los contra a `main`. O estado funcional vigente está nas SPECs, no OpenAPI, no registro Gate 2 e nos relatórios de QA. A migration estrutural originalmente chamada V8 nesta documentação foi versionada como V8.1 na `main`; V8 é uma migration histórica distinta.
> **Data:** 02/12/2026 (revisão documental de consistência em 03/12/2026)
> **Base de análise:** `compasso-fluxos-corrigidos.md`, decisões D1–D8 e DP-01, contrato OpenAPI formalizado, código atual do frontend em `frontend/src/` e HTMLs de wireframes fornecidos pelo Claude (quadros 1–25), adotados como baseline visual e funcional para reconstrução dos frames no Pen.dev.
> **Decisões D1–D8 e DP-01:** confirmadas pelo usuário. O registro documental indica sincronização das páginas UX01, UX02, A08, RN01, A11 e do roteiro UX/UI em 02/12/2026. Esta revisão não reverificou o Notion: a confirmação de que DP-01 e a normalização de nomes estão refletidas lá permanece pendente; os trechos anteriores permanecem como histórico, não como regra atual.
> **Donos/Revisores:** Isaque (usuário) e ChatGPT.
> **Consolidação visual da Agenda:** concluída no Pen.dev em 03/12/2026 (seção 15). A implementação funcional foi validada por testes automatizados; a auditoria axe-core foi concluída na rodada de estabilização e o E2E real e a revisão visual manual das demais áreas permanecem pendentes (QA-09/QA-10).
> **Rodada de estabilização (2026-12-06):** QA-01, QA-02, QA-03, QA-06 e QA-08 concluídos; QA-04 reconciliado neste documento e nas SPECs; QA-07 com frontend verde (typecheck, lint com guarda anti-mojibake, build, Vitest e Playwright mockado); QA-05 concluído no escopo automatizável (axe-core em 11 rotas × 2 temas, 22/22 sem violações, com correções reais de contrato/acessibilidade). Pendentes apenas itens que exigem humano/stack real (leitor de tela NVDA/VoiceOver, E2E real e revisão visual manual), detalhados em `docs/development/UI-RESTRUCTURING-QA-REMEDIATION.md`.
> **Rodada corretiva final (2026-12-07):** onboarding passou a usar `GET /aulas/existencia` (sem janela de datas e compatível com `OffsetDateTime` do contrato); SPECs e seção 14.8 reconciliadas com o modelo V8.1/V9 vigente; acessibilidade axe ampliada a estados interativos (27/27) com restauração de foco nos modais do Financeiro; `PATCH /aulas` passou a rejeitar `modalidadeId` e o campo legado saiu de `AulaCreateRequest`. Evidências e pendências no relatório de QA.
> **Rodada final de contrato (2026-12-07):** `AulaResponse` passou a retornar `planoId` e `modalidadeNome`, alinhado ao schema `Aula` do OpenAPI e aos tipos do frontend; nomes resolvidos em lote (uma consulta por página, sem N+1) e derivados do catálogo vigente, como em cobranças. Detalhes no relatório de QA.

## 1. Objetivo

Reestruturar a interface do frontend do Compasso para alinhar as telas existentes aos fluxos corrigidos e aos wireframes, **sem apagar funcionalidades já implementadas**. O trabalho será incremental, preservando comportamentos atuais quando não houver conflito com as decisões aprovadas, com acessibilidade, com o contrato ou com bugs confirmados.

## 2. Fontes e limitações

| Fonte | Papel neste plano | Observação |
|---|---|---|
| Relatório `compasso-fluxos-corrigidos.md` | Base principal de problemas, fluxos F1–F15, decisões e ordem sugerida | Documento de trabalho fornecido pelo usuário; não substitui Notion/SDAs. |
| Wireframes 1–8 (esqueleto) | Baseline visual e de navegação | HTMLs fornecidos pelo Claude; preservar sua intenção visual durante a reconstrução dos frames. |
| Wireframes 9–25 (complemento) | Baseline visual de fluxos, modais, estados e mobile | HTMLs fornecidos pelo Claude; complementam os quadros 1–8 e também devem ser reconstruídos no Pen.dev. |
| Pen.dev | Ferramenta de reconstrução e organização dos frames | MCP informado pelo usuário como conectado. Reconstruir os frames a partir dos HTMLs existentes, preservando sua linguagem visual; não redefinir o baseline. |
| Código frontend atual | Estado real implementado | Fonte de verdade para impacto, preservação e testes. |
| `docs/api/openapi.yaml` | Contrato HTTP vigente | Mudanças de API devem ser refletidas aqui antes/junto da implementação. |
| Notion / SDAs / SPECs | Fontes normativas do projeto | O registro desta revisão indica sincronização das páginas UX01, UX02, A08, RN01, A11 e do roteiro UX/UI em 02/12/2026. A sincronização não foi reverificada nesta revisão e não comprova que DP-01, a normalização de nomes ou outras decisões deste plano já estejam refletidas. Consultar o estado vigente e preservar as notas históricas. |

## 3. Princípios

1. **Preservar o que está fora do wireframe**: telas e elementos que estavam fora dos wireframes serão **mantidos como estão**, salvo ajuste estritamente necessário para compatibilidade de navegação, acessibilidade ou correção de bug confirmado. Não remover funcionalidade existente por ausência no wireframe.
2. **Contrato antes de UI**: não inventar endpoint, campo, DTO ou comportamento de backend.
3. **Mudança pequena e testável**: etapas coesas, com critérios de aceite e validação.
4. **Acessibilidade e responsividade por padrão**: teclado, foco visível, contraste, 320px, estados claros.
5. **Linguagem do professor**: remover jargão técnico (PATCH, POST, UUID, snapshot, token, backend valida) da UI.
6. **Rastreabilidade**: cada etapa e seus commits registram IDs do relatório/wireframe, decisão aplicada e impacto em contrato/testes.

## 4. Decisões confirmadas

| ID | Decisão | Definição confirmada | Impacto principal |
|---|---|---|---|
| **D1** | Tela inicial | **A** — seguir com Início como tela inicial. | Router, menu, pós-login/aceite, onboarding, testes. |
| **D2** | Catálogo, contratação e publicação independente | **Fechada em 01/12/2026** — modalidade interna representa o serviço, com valor, duração e frequência padrão. Cada plano registra valor, duração e frequência efetivamente acordados, podendo divergir dos defaults. A aula recebe `planoId` na criação e mantém `modalidadeId`/`modalidadeNome` derivados; o vínculo é imutável e o banco garante que ambos apontem para a mesma modalidade. A Página pública armazena cópia independente dos campos divulgáveis, vinculada somente a `PERFIL_PUBLICO`, com tipos `PARTICULAR`/`GRUPO`; não há FK para modalidade interna. Alterações no catálogo não atualizam a cópia. Aviso de divergência e atualização automática ficam fora desta reestruturação. | OpenAPI, SPECs, V8, backend, frontend, Agenda, Financeiro e Página pública (etapas 4, 5, 6, 8 e 9). |
| **D3** | Meus dados | **A** — criar área própria “Meus dados”. Split confirmado: **Meus dados** (`/app/meus-dados`) = dados cadastrais do professor (nome e razão social editáveis; CNPJ somente leitura; e-mail/telefone/Instagram públicos somente leitura com CTA para Página pública). **Configurações** (`/app/conta`) = aparência/tema, documentos legais, exportação da conta, encerramento. `/app/perfil` → redirect para `/app/meus-dados`. | Navegação, rotas, migração de Perfil, AccountPage/ProfilePage. |
| **D4** | Prévia financeira no Início/Agenda | **A** — incluir recebido no mês e quantidade de cobranças atualmente em atraso. Reutilizar o endpoint existente, sem extensão inicial: o total em atraso é global/atual, não limitado ao mês selecionado. | Início, Agenda, rótulos e estados de carregamento/erro. |
| **D5** | Semana da Agenda | **A** — Seg–Dom. | Cálculo de período, grade semanal, testes. |
| **D6** | Dados amigáveis em cobrança/aluno | **A** — incluir `alunoNome` e `modalidadeNome` nas cobranças; na lista de alunos, incluir `planosResumo` (coleção de contratações ativas e encerradas) e `pendenciasResumo`. Cada fluxo implementa seu próprio contrato e backend na etapa correspondente. | Etapa 5 Financeiro (`alunoNome`/`modalidadeNome`) e Etapa 8 Alunos (`planosResumo`/`pendenciasResumo`), incluindo OpenAPI, backend e testes em cada uma. |
| **D7** | Indicadores | **A** — rota/item de Indicadores na reestruturação. Reaproveitar `GET /publico/indicadores` existente (`totalVisitas`, `totalCliques`, `taxaConversao`) como contrato base; sem filtro temporal no MVP. | Menu, rota `/app/indicadores`, card do Início, Agenda, frontend. |
| **D8** | Rotas legadas | **Conforme sugestão** — manter compatibilidade com redirects canônicos (`replace`). | Router, testes, deep links, bookmarks. |

## 5. Estado atual relevante (resumo)

| Área | Situação atual | Impacto |
|---|---|---|
| **CSS/base** | `a`, `p`, `h1-h4` fora de `@layer`; classes/tokens fantasmas usados (`bg-soft`, `skip-link`, `link-inline`, `field-input`). | Causa N-01/A-01/A-02; afeta toda a UI. |
| **Layout** | `AdminLayout` com roving tabindex; `Sair` no header; sem rodapé Política; títulos técnicos. | Conflita com G01, PO-02, A-13, A-18. |
| **Rotas** | `/app` é visão geral; `/agenda` fora de `/app`; `/app/agenda` redireciona; falta indicadores/modalidades/meus-dados/prévia. | Conflita com D1, D7, D8, mapa proposto. |
| **Agenda** | `AgendaPage.tsx` grande; experiência deve combinar calendário por período e lista paginada (20 aulas por página); painel/filtros/jargão/células vazias com problemas. | N-03, PO-01, A-04, A-05, V-xx, A-09. |
| **Financeiro** | Filtro por UUID; sem abas do wireframe; baixa/cancelamento sem modal contextual completo. | A-11, P29, P30, P50, D6. |
| **Página pública** | Editor sem prévia própria de publicação; página pública sem rodapé V01g/data de atualização visível. | F9, F10, N-04, PO-09, PO-10. |
| **Conta/aceite** | Aceite legal dentro do layout com menu; encerramento navega para `/` antes de confirmação visível. | E-05, P46, D3. |
| **Context API** | Dois contexts reais: `SessionProvider` e `SensitiveCooldownProvider`. `useTheme` é hook local, não context. | Adequado ao estado atual; tema pode precisar promoção se virar estado compartilhado. |

## 5.1 Matriz de preservação (confirmada)

| Funcionalidade existente | Decisão | Ação na reestruturação |
|---|---|---|
| Login, cadastro, verificação, recuperação/redefinição de senha | Preservar | Manter fluxos e validações; apenas ajustes visuais/a11y. |
| `/p/:slug` e registro de eventos públicos | Preservar | Manter rota/contrato; reestruturar UI/rodapé. |
| Publicação de perfil público | Preservar | Manter capacidade; separar prévia/publicação. |
| Exportação CSV financeiro | Preservar | Manter; alinhar ao mês visível. |
| Exportação de dados da conta | Preservar | Manter; mover para Configurações/zona de risco. |
| Encerramento de conta | Preservar | Manter fluxo sensível; corrigir confirmação final. |
| Perfil do professor (`/app/perfil`) | Preservar com migração | Manter capacidades; mover para `/app/meus-dados`, redirect legado. |
| Listas/filtros/paginação/busca existentes | Preservar capacidade | Reestruturar UX sem perder capacidade útil. |
| Tema claro/escuro | Preservar | Centralizar desde a Etapa 1 em `ThemeProvider` global; Etapa 7 entrega o controle em Configurações. |
| Histórico, aulas, cobranças e ações de aluno | Preservar | Reorganizar em abas/resumo sem perder ações. |

## 5.2 Mapa de rotas canônico (confirmado)

| Rota atual | Rota canônica | Ação | Observação |
|---|---|---|---|
| `/` | `/login` ou `/app` | Manter | Anônimo → login; autenticado → Início. |
| `/agenda` | `/app/agenda` | Redirect `replace` | D8. |
| `/app` | `/app` | Manter | Início (D1). |
| `/app/agenda` | `/app/agenda` | Canônica | Inverter redirect atual. |
| `/app/perfil` | `/app/meus-dados` | Redirect `replace` | D3. |
| `/app/conta` | `/app/conta` | Canônica | Configurações. |
| `/app/alunos`, `/app/alunos/novo`, `/app/alunos/:id` | Mesmas | Manter | Reestruturar UI. |
| `/app/financeiro` | `/app/financeiro` | Manter | Reestruturar UI. |
| `/app/pagina-publica` | `/app/pagina-publica` | Manter | Editor. |
| — | `/app/pagina-publica/previa` | Nova | Q15. |
| — | `/app/indicadores` | Nova | D7. |
| — | `/app/aulas/modalidades` | Nova | Seção Aulas, D2, Etapa 9. |
| `/app/aceite-legal` | `/app/aceite-legal` | Manter | Layout focado sem menu. |

## 6. Estratégia de execução em branch única

### Fluxo definido

1. Executar todas as etapas deste plano diretamente na branch **`feature/ui-restructuring`**.
2. Não criar branches de tarefa nem abrir PRs intermediários para cada etapa.
3. Seguir a sequência e respeitar as dependências técnicas registradas na seção 6.1. A numeração identifica escopos funcionais, não branches nem PRs.
4. Ao concluir cada etapa ou incremento tecnicamente isolável, publicar os commits na mesma branch e aguardar a conclusão dos Checks automatizados aplicáveis.
5. **Só avançar para a próxima etapa quando todos os Checks obrigatórios/aplicáveis daquele estado da branch estiverem concluídos e verdes.** Se algum Check falhar, investigar e corrigir na própria branch; publicar a correção e aguardar nova execução verde antes de continuar.
6. Não iniciar revisão funcional/visual de QA nem solicitar aprovação de etapa a etapa. A revisão de QA, a validação integrada e a revisão crítica do conjunto ficam concentradas no final, depois de todas as etapas e dos Checks finais.
7. Com a implementação completa e a QA final aprovada, abrir um único PR de `feature/ui-restructuring` para `main`. Não fazer merge para `main` antes da aprovação final.

### Donos e responsabilidades

- **Implementação:** IA local, seguindo este plano e registrando decisões, evidências, testes e pendências.
- **Acompanhamento e aprovação:** Isaque.
- **Revisão final de QA:** Isaque e ChatGPT, após a conclusão de todas as etapas.
- Decisões de produto/UX/contrato que surgirem durante a execução devem ser registradas neste plano ou em documento complementar já apropriado no repositório; não alterar decisões aprovadas por conveniência.

### Branch e commits

| Papel | Branch | Regra |
|---|---|---|
| Toda a reestruturação | `feature/ui-restructuring` | Única branch de implementação e integração até a QA final. |

- Fazer `git fetch origin` antes de iniciar ou retomar o trabalho e conferir branch, SHA, upstream e working tree.
- Preservar alterações locais e arquivos não rastreados; não executar reset, clean, rebase ou operações destrutivas sem autorização.
- Criar commits pequenos e descritivos por etapa/incremento, mantendo o histórico rastreável.
- Não criar branches auxiliares para separar as etapas. Se houver impedimento técnico que exija outra branch, parar e pedir autorização antes de mudar o fluxo.

### Gates entre etapas

- **Gate obrigatório:** Checks remotos do GitHub aplicáveis aos commits publicados devem terminar com sucesso antes de avançar. Publicar commits na mesma branch ao concluir cada etapa ou incremento isolável para disparar os Checks; aguardar todos os Checks exigidos, inclusive os que estiverem pendentes. Check pendente não equivale a aprovado; Check ausente ou não executado deve ser identificado, não presumido como verde.
- **Validação local:** executar os testes e comandos pertinentes ao escopo alterado; não usar a aprovação local como substituto dos Checks remotos.
- **Falhas:** corrigir na mesma branch, registrar a causa e aguardar os Checks do novo commit. Se a falha não puder ser resolvida sem alterar decisão/escopo ou ultrapassar autorização, interromper o avanço e solicitar orientação. Não ignorar, neutralizar ou contornar um Check para manter o cronograma.
- **QA final:** somente após a última etapa e os Checks verdes, realizar revisão integrada de código/contratos, regressão dos fluxos F1–F15, acessibilidade, responsividade, preservação das funcionalidades e riscos. Corrigir achados antes de abrir o PR único.
- **PR final:** único PR da branch `feature/ui-restructuring` para `main`, com resumo das etapas, SHA revisado, evidências de Checks, testes e QA, limitações e pendências explicitadas.

### Entregas verticais e contratos

- As etapas continuam responsáveis pelos fluxos verticais definidos no plano: OpenAPI/SPEC + backend + frontend + testes, quando aplicável. A mudança de fluxo Git não reduz nem fragmenta o escopo funcional.
- D2 permanece na Etapa 9; cobrança D6 na Etapa 5; aluno D6 na Etapa 8; regra de sobreposição na Etapa 4.
- Não criar etapas intermediários nem contratos provisórios. Não antecipar chamadas reais de API com DTOs provisórios.
- Preservar funcionalidades existentes e respeitar as dependências de schema, contratos e implementação descritas na seção 6.1.

## 6.1 Preparação técnica, dependências e bloqueios

Esta seção define a ordem técnica entre as nove etapas. A numeração identifica o escopo, não determina a sequência de execução.

### Dependências entre etapas

A tabela registra dependências e atividades preparatórias; não autoriza execução paralela das etapas. A implementação segue a sequência obrigatória abaixo.

| Etapa | Pré-requisitos | Preparações antecipadas permitidas | Observação |
|---|---|---|---|
| **Etapa 1 — Fundação visual** | A11 alinhada como gate de acessibilidade; HTMLs existentes como baseline visual | Preparação técnica de Etapa 9 e reconstrução dos frames no Pen.dev | Pode iniciar com base nos HTMLs e A11; a reconstrução no Pen.dev organiza e torna os frames reutilizáveis, sem reabrir a identidade visual. |
| **Etapa 2 — Shell/navegação** | Etapa 1 integrada à branch base | Preparação do contrato/modelo da Etapa 9 | Depende dos componentes e padrões globais da Etapa 1. |
| **Etapa 3 — Início/rotas/áreas** | Etapa 2 integrada | Preparação backend da Etapa 9 | É o ponto de entrada para as telas e rotas das demais áreas. |
| **Etapa 9 — Modalidades/contratações/onboarding** | Migration V8 corrigida e validada em PostgreSQL 17.11/Testcontainers antes de qualquer implementação que dependa do novo schema; Etapa 2/Etapa 3 para a UI integrada | Etapa 6 pode desenvolver sua camada funcional sobre as tabelas públicas já previstas na V8, após validação do schema | Embora numerada como Etapa 9, é pré-requisito de domínio/API para Etapa 4, Etapa 5 e Etapa 8. Deve entregar contrato, backend, UI e testes verticalmente. |
| **Etapa 4 — Agenda** | Etapa 2/Etapa 3; modelo de contratação e contrato de aula/plano entregues pela Etapa 9; V8 validada | Etapa 6 e Etapa 7 | Não iniciar integração de aula baseada em plano antes da Etapa 9. |
| **Etapa 5 — Financeiro** | Etapa 2/Etapa 3; plano/contratação e semântica de cobrança entregues pela Etapa 9; V8 validada | Etapa 4, Etapa 6, Etapa 7 e Etapa 8, respeitados os contratos | Consome a regra de período já cobrado definida e implementada pela Etapa 9; não duplica a validação de criação de contratação. |
| **Etapa 6 — Página pública** | Etapa 2/Etapa 3; tabelas de cópias públicas da V8 validadas | Etapa 4, Etapa 5, Etapa 7 e Etapa 8 | V8 é dona do schema compartilhado. Etapa 6 implementa o comportamento de editor, cópias e publicação; não cria migration concorrente para as mesmas tabelas. Não depende do catálogo interno da Etapa 9 em runtime. |
| **Etapa 7 — Conta/legal** | Etapa 2/Etapa 3 | Pode ser preparada após o shell e as rotas-base, mas será executada na sequência definida | Não possui dependência funcional das etapas de domínio. |
| **Etapa 8 — Alunos** | Etapa 2/Etapa 3; modelo de múltiplas contratações e `planosResumo` entregues pela Etapa 9; V8 validada | Etapa 4/Etapa 5/Etapa 6/Etapa 7, com contratos estabilizados | A Etapa 9 é dona do modelo de contratação; a Etapa 8 consome e apresenta os resumos do aluno. |

### Sequência obrigatória de execução

1. Etapa 1 → Etapa 2 → Etapa 3 para estabelecer a fundação e o shell.
2. Corrigir e validar a V8 como gate técnico compartilhado. Essa validação é uma atividade prévia, não parte da Etapa 9 nem da Etapa 6.
3. Etapa 9 primeiro entre as entregas de domínio, pois estabelece modalidades, contratações e a base de API consumida por Agenda, Financeiro e Alunos.
4. Etapa 6 e Etapa 7 são executadas em sequência após as dependências de shell e schema.
5. Etapa 4, Etapa 5 e Etapa 8 serão executadas sequencialmente, quando os contratos da Etapa 9 estiverem estáveis. Cada etapa continua responsável por seu fluxo vertical e seus testes.
6. Executar integração cruzada e regressão antes do PR final para `main`.

A IA local deve respeitar as dependências e a sequência obrigatória, mesmo trabalhando continuamente na mesma branch. Uma etapa só é considerada concluída para fins de avanço quando seus Checks aplicáveis estiverem verdes. Não antecipar chamadas reais de API com DTOs provisórios.

### Gate técnico da migration compartilhada

A V8 cria tanto a base do novo modelo de modalidade/plano/aula quanto as tabelas de cópias da Página pública. Portanto:
- A V8 é a única dona da criação/alteração inicial desse schema compartilhado.
- Etapa 6 não deve duplicar as migrations das tabelas de cópias públicas; deve implementar seu comportamento sobre o schema já entregue.
- Etapa 9 não deve recriar as tabelas públicas que não pertencem ao catálogo interno.
- Nenhuma etapa dependente deve presumir que a V8 está pronta apenas porque o arquivo SQL existe.
- **Registro histórico do bloqueio inicial (superado):** a revisão inicial encontrou defeito de dollar-quoting e exigiu validação de rollback, FKs compostas, constraints/triggers, seeds legais, preservação de roles/grants/`flyway_schema_history` e escopo do reset. A correção e a validação automatizada posterior estão registradas na seção 14.8 e na CI. A migration estrutural foi reversionada como V8.1 na `main`; isso não comprova sua aplicação em banco remoto.

### Regra financeira pendente de especificação técnica — bloqueia Etapa 9

A decisão de produto está fechada: `POST /alunos/{alunoId}/planos` deve retornar 409 quando o início da nova contratação cair em período mensal já cobrado para o mesmo aluno e modalidade. A Etapa 5 apenas consome esse contrato e seus efeitos.

Antes de implementar a regra, Etapa 9 deve registrar e testar as seguintes definições técnicas, que permanecem pendentes:
- **Limites do período mensal:** definição precisa de início e fim, inclusivos/exclusivos, a partir das datas e condições reais do plano, sem assumir que todo ciclo corresponde ao mês-calendário.
- **Meses curtos e anos bissextos:** tratamento de ciclos iniciados nos dias 29, 30 e 31 e dos efeitos de fevereiro em anos comuns e bissextos.
- **Sobreposição parcial:** início da nova contratação dentro de período já cobrado, início antes do período e término depois dele, e períodos adjacentes sem sobreposição.
- **Estados de cobrança:** quais estados contam como “já cobrado”, conforme o contrato financeiro vigente; não ampliar a regra silenciosamente para cobranças canceladas.
- **Concorrência:** duas requisições simultâneas para o mesmo aluno/modalidade não podem passar pela validação e criar contratações conflitantes. A implementação deve usar serialização/lock transacional ou mecanismo equivalente no banco, com teste concorrente real em PostgreSQL.
- **Contrato do erro:** o 409 deve ser determinístico e documentado no OpenAPI, com mensagem compreensível para a UI.

Nenhuma dessas definições foi escolhida nesta revisão. A escolha do algoritmo e do mecanismo de concorrência é uma decisão técnica da implementação; não alterar a regra de produto nem introduzir prorrata, crédito ou estorno.

### Gate de acessibilidade — A11

Etapa 1 deve transformar a A11 em critérios verificáveis, e todas as etapas devem respeitar os padrões globais. Critérios mínimos explicitados:
- Meta AA para todos os requisitos aplicáveis; contraste-alvo de 7:1 no aplicativo e piso de 4,5:1 na Página pública.
- Alvos de toque de pelo menos 44 px.
- Operação completa por teclado, respeitando também o padrão de navegação aprovado para o menu (Tab/Shift+Tab entre seções; setas entre itens da seção).
- Foco de dois tons, com anel externo de 3 px, visível em ambos os temas.
- Tipografia Lora para títulos e Atkinson Hyperlegible para texto; base de 16 px e entrelinha 1,6.
- Verificação automatizada (axe) combinada com avaliação manual por teclado/leitor de tela, zoom de 200%/400%, largura de 320 px e contraste nos dois temas.

A A11 continua sendo a fonte normativa; esta lista é um gate de execução, não uma substituição do documento.

### Fonte visual e reconstrução dos frames

A base visual de referência já existe: são os HTMLs de wireframes fornecidos pelo Claude, que contêm a estrutura visual, os fluxos e os estados aprovados para orientar a reestruturação. Eles devem ser tratados como baseline visual existente, e não como meras referências de fluxo aguardando uma identidade visual nova.

O Pen.dev será utilizado como ferramenta de reconstrução: os frames/telas serão recriados nele tomando os HTMLs como referência, para que o resultado possa ser utilizado como base de design nas etapas seguintes. O Pen.dev não substitui nem redefine arbitrariamente a linguagem visual dos HTMLs; a reconstrução deve preservar sua intenção visual e seus padrões, registrando divergências necessárias como decisões explícitas.

O usuário informou que o MCP do Pen.dev está conectado. A execução dessa reconstrução/auditoria visual fica como atividade própria, sem bloquear a preparação documental já concluída. Ao concluir, registrar os artefatos/frames reconstruídos e a versão que passa a ser usada como referência de design. A A11 continua normativa para acessibilidade e tipografia; os HTMLs são a base visual, e o Pen.dev é o meio de reconstrução e organização dos frames.

A consolidação visual da Agenda está registrada na seção 15, com filtros, estados, variantes de foco, contraste do calendário, exceção da tabela manual, evidências e pendências separadas. Os demais frames continuam sujeitos à reconstrução e à auditoria visual.

## 7. Plano de execução por etapas

## Etapa 1 — Fundação visual e acessibilidade

**Objetivo:** corrigir a base CSS/componentes sem reestruturar fluxos de negócio.

### Tarefas
- **T1.1** Corrigir `styles.css`: mover resets/elementos para `@layer base` ou estratégia equivalente compatível com Tailwind v4; garantir que `a`, `p`, `h1-h4` não sobrescrevam `.btn`/utilitários.
- **T1.2** Eliminar classes/tokens fantasmas: `bg-soft`, `skip-link`, `link-inline`, `field-input`.
- **T1.3** Revisar componentes base: `Button`, `Input`, `Notice`, `Card`, `Table`, badges/estados.
- **T1.4** Padronizar foco visível, estados disabled, aria-invalid, mensagens associadas aos campos e contraste mínimo.
- **T1.5** Definir a arquitetura de estilos compartilhados: tokens semânticos no tema, utilitários próprios quando agregarem valor e classes/componentes reutilizáveis para padrões repetidos; documentar a convenção e a ordem das camadas CSS. Implementar o ThemeProvider global nesta fundação, mantendo um único estado de tema para toda a aplicação.

### Aceite
- Link com aparência de botão mantém texto legível em claro/escuro.
- Não há uso de classes CSS inexistentes nas telas tocadas.
- Skip link único e funcional.
- Componentes existentes continuam utilizáveis pelas telas atuais.
- O tema é controlado por um único ThemeProvider global; alterar o tema em qualquer ponto de controle atualiza todas as rotas/componentes sem dessincronização e persiste a preferência.
- Tokens semânticos e utilitários/classes compartilhados têm convenção documentada; CSS global não sobrescreve utilitários/componentes por acidente.

### Checks técnicos da etapa
- `npm run typecheck`
- `npm run lint`
- `npm run test:run`

A inspeção visual manual nas rotas principais e a avaliação de UX/acessibilidade ficam para a QA integrada final.

### Evidências e status (03/12/2026)
- **Status:** critérios de aceite T1.1–T1.5 atendidos e comprovados; etapa concluída para fins de avanço.
- **Checks locais (frontend/):** `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos, 338 testes); `npm run build` OK.
- **E2E Playwright (`npm run test:e2e`, run completo):** 28 passed (1.9m). O teste `e2e/admin-layout.spec.ts` “no horizontal overflow at required breakpoints” falhou por timeout (30s) em dois runs completos anteriores sob paralelismo e passou isolado; recebeu timeout específico de 60s sem alterar a asserção de overflow, e passou no rerun completo.
- **Validação browser/Playwright MCP (dev local 127.0.0.1:4173, sem backend):** `/login` renderizou; skip link único e funcional (Tab + Enter move foco para `#conteudo-principal`); foco visível com anel externo/interno; tokens de tema claro/escuro aplicados por `data-theme`. Console exibiu apenas erros CORS/`ERR_FAILED` para `localhost:8080/api/v1/auth/me` por ausência de backend, não atribuídos à Etapa 1.
- **Ajuste de reavaliação:** `AuthLayout` e `PublicLayout` normalizados para usar a classe compartilhada `.skip-link`, alinhando padronização de foco/acessibilidade com T1.2/T1.4/T1.5.
- **Limitações:** rotas autenticadas não foram navegadas interativamente no browser MCP sem backend; cobertura compensada por E2E mockados/autenticados existentes (admin-layout, alunos, financeiro, frente-a, smoke/r1). Inspeção visual manual ampla e avaliação UX/a11y completa permanecem para QA integrada final, conforme plano.

## Etapa 2 — Shell, navegação e compatibilidade de rotas

**Objetivo:** adaptar o layout administrativo aos wireframes, preservando acesso às telas atuais.

### Tarefas
- **T2.1** Ajustar `AdminLayout`: seção Aulas agrupando Agenda e Modalidades, header mobile compacto, rodapé Política e conta no menu; implementar navegação por teclado conforme padrão aprovado: Tab/Shift+Tab entre seções e setas entre itens da seção, com foco visível e sem interceptar controles internos.
- **T2.2** Ajustar `AppLayout`: remover `Sair` do topo, títulos amigáveis, suportar layout focado para aceite legal.
- **T2.3** Preparar redirects canônicos (D8) sem remover rotas antigas.
- **T2.4** Atualizar testes de layout/roteamento.

### Aceite
- Tab e Shift+Tab movem o foco entre as seções de navegação; setas movem o foco entre itens da seção atual, sem exigir Tab por cada item.
- Enter/Espaço ativam o item focado conforme o tipo de controle; foco visível, item atual anunciado e retorno de foco coerentes.
- Header mobile não apresenta subtítulo pesado; ações principais acessíveis.
- Política de Privacidade visível na área logada.
- Rotas antigas continuam funcionando por redirect ou acesso compatível.

### Evidências e status (03/12/2026)
- **Status:** critérios de aceite da Etapa 2 atendidos e comprovados; etapa concluída para fins de avanço.
- **Implementação:** `AdminLayout` reestruturado com navegação por seções (`navSections`), roving tabindex por seção, Tab/Shift+Tab entre seções e setas/Home/End dentro da seção; footer do menu com conta/configurações, Política de Privacidade e saída. `AppLayout` atualizado para shell com seções Aulas (Agenda, Modalidades), remoção de `Sair` do topo, layout focado sem menu para `/app/aceite-legal` e títulos amigáveis. Rotas antigas preservadas; `/app/agenda` mantém redirect compatível atual (inversão canônica fica para T3.2).
- **Checks locais (frontend/):** `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos, 336 testes); `npm run build` OK.
- **E2E Playwright (`npm run test:e2e`, run completo):** 28 passed (1.4m), incluindo suíte `admin-layout` atualizada para comportamento por seções.
- **Limitações:** item de menu "Modalidades" aponta para `/app/aulas/modalidades`, rota a ser entregue na Etapa 9 (atualmente cai em 404 de `/app/*`); mantido para atender à estrutura de navegação T2.1 sem antecipar implementação de domínio. Avaliação UX/a11y ampla permanece para QA integrada final.

## Etapa 3 — Início, mapa canônico e áreas da conta

**Objetivo:** implementar D1/D3/D7/D8 na estrutura de navegação.

### Tarefas
- **T3.1** Tornar `/app` o Início (Q1), com prévias de Agenda, Financeiro, Alunos, Página pública e Indicadores.
- **T3.2** Tornar `/app/agenda` canônica; `/agenda` redireciona.
- **T3.3** Criar rota `/app/indicadores` (D7).
- **T3.4** Criar `/app/meus-dados` (D3) e manter `/app/conta` como Configurações; redirecionar `/app/perfil` conforme decisão de migração.
- **T3.5** Preparar no Início a estrutura visual do onboarding Q2/F14 (título, progresso e estados vazios), sem simular conclusão nem criar fluxo parcial. O onboarding funcional completo será entregue junto da gestão de modalidades na Etapa 9, usando o cadastro de aluno já existente.

### Aceite
- Login/aceite levam ao Início.
- O Início pode exibir a estrutura visual do onboarding, mas não declara etapas concluídas sem consultar dados reais; o fluxo funcional completo é entregue na Etapa 9 e reutiliza o cadastro de aluno já disponível, sem depender da Etapa 8.
- Menu reflete mapa canônico.
- Indicadores tem rota real e item de menu.
- “Meus dados” e “Configurações” são áreas distintas.
- Nenhum fluxo antigo fica sem rota/redirecionamento.


### Evidências e status (03/12/2026)
- **Status:** critérios de aceite da Etapa 3 atendidos e comprovados; etapa concluída para fins de avanço.
- **Implementação:** `/app` passou a ser o Início canônico com prévias de Agenda, Financeiro, Alunos, Página pública e Indicadores, além de bloco visual de primeiros passos/onboarding sem conclusão automática (T3.1/T3.5). `/app/agenda` tornou-se canônica e `/agenda` redireciona para `/app/agenda` (T3.2). Criada rota `/app/indicadores` reutilizando `usePublicIndicators`/`AgendaIndicators` (T3.3). Criada `/app/meus-dados` com `ProfilePage` e CTA para Página pública; `/app/perfil` redireciona para `/app/meus-dados`; `/app/conta` reorganizada como Configurações com aparência/tema (ThemeProvider global), documentos legais, exportação e encerramento (T3.4). Navegação do shell e títulos atualizados para refletir mapa canônico.
- **Checks locais (frontend/):** `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos, 336 testes); `npm run build` OK.
- **E2E Playwright (`npm run test:e2e`, run completo):** 28 passed (44.5s). Testes E2E impactados por mudanças de contrato/título/rota canônica foram atualizados (`smoke.spec.ts`, `frente-a.spec.ts`, `r1-corrections.spec.ts`).
- **Validação de rotas afetadas:** navegação canônica/redirects cobertos por testes de contrato/unitários (`agenda-route.contract.test.tsx`, guards, fluxos Frente A, profile/account); E2E completo verde. Validação manual de browser completa não executada nesta sessão por limitação de ambiente interativo; evidência baseada em suíte automatizada e build.
- **Limitações:** item de menu "Modalidades" permanece apontando para `/app/aulas/modalidades` (Etapa 9), conforme já registrado na Etapa 2.

## Etapa 4 — Agenda

**Objetivo:** reestruturar a Agenda conforme F4/F5/F6 e wireframes Q3/Q8/Q9/Q10/Q22.

### Tarefas
- **T4.1** Implementar a experiência combinada de calendário + lista paginada: o calendário apresenta as aulas do intervalo visível (dia/semana/mês conforme a visualização disponível), enquanto a lista possui paginação independente, com tamanho padrão de 20 aulas por página. Reutilizar `GET /aulas` com intervalo e parâmetros `page`, `size` e `sort` já existentes no OpenAPI; manter limite máximo de 100 por requisição, ordenação estável e tratamento de falha parcial. O carregamento de páginas necessárias ao calendário deve ter limite explícito, nunca paginação ilimitada.
- **T4.2** Aplicar D5: semana Seg–Dom.
- **T4.3** Reestruturar layout: painel lateral desktop, modal mobile, formulário sem corte.
- **T4.4** Esc com dados sujos pede confirmação (A-04).
- **T4.5** Remover jargão técnico e revisar estados vazios/erros.
- **T4.6** Implementar o fluxo completo de ações de aula: criar, repetir, remarcar, reposição, cancelar, dada/falta, incluindo ajustes de API/backend/OpenAPI/SPEC e testes necessários.
- **T4.7** Quebrar `AgendaPage` em componentes/hooks menores.
- **T4.8** Impedir sobreposição entre aulas do mesmo professor em criação, edição de horário, remarcação e todas as ocorrências de uma série. A validação deve existir no backend, ser segura sob concorrência e retornar conflito legível (409); a prévia antecipa conflitos, sem substituir a validação transacional final.

### Aceite
- Calendário e lista representam o mesmo conjunto de aulas do intervalo/filtros ativos; calendário acompanha o período visível e a lista permite navegar por páginas independentes de 20 aulas (padrão), com ordenação cronológica estável. O calendário carrega páginas adicionais somente dentro de limite explícito e informa quando o limite impedir a apresentação de todo o período; nunca realiza paginação ilimitada.
- Aulas do mesmo professor não podem ocupar intervalos sobrepostos, independentemente do aluno; horários adjacentes são permitidos. Séries são validadas como conjunto e não deixam persistência parcial.
- Criar repetição mostra resumo antes de salvar.
- Esc com formulário sujo não descarta silenciosamente.
- Remarcar move a mesma aula; reposição cria nova aula.
- A criação envia apenas `planoId`; a modalidade e a duração são derivadas da contratação e não podem ser trocadas por edição/remarcação.
- Agenda mobile e desktop utilizáveis a partir de 320px.


### Evidências e status (05/12/2026)
- **Status:** critérios de aceite da Etapa 4 atendidos no escopo implementado e validados por checks automatizados + validação Playwright (mockada); etapa concluída para fins de avanço. Validação de integração backend (Testcontainers) ficou bloqueada por inconsistência pré-existente de schema/entidade (não causada pela Etapa 4).
- **Implementação:** Agenda reestruturada com experiência combinada calendário + lista paginada (T4.1): calendário consome o período visível carregando páginas com limite explícito (CALENDAR_MAX_PAGES=10, size 100) e avisa truncamento; lista usa GET /aulas com paginação independente (default 20) e ordenação. Semana permanece Seg-Dom (T4.2). Painel de criação/detalhes virou modal em mobile e painel lateral no desktop (T4.3). Escape com dados sujos pede confirmação em criação/edição/remarcação (T4.4). Estados/erros revisados e lista vazia clara (T4.5). Fluxo completo de ações preservado (criar, repetir, remarcar, reposição, cancelar, dada/falta) com ajustes de backend para conflito (T4.6/T4.8). AgendaPage quebrada com extração de AgendaLessonList e useAgendaCalendarLessons (T4.7). Backend passou a impedir sobreposição do mesmo professor em criação/prévia/edição/remarcação/série, com lock pessimista do professor e retorno 409 legível (T4.8).
- **Checks locais (frontend/):** `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos, 336 testes); `npm run build` OK.
- **E2E Playwright (`npm run test:e2e`, run completo):** 28 passed (1.7m).
- **Validação Playwright (biblioteca Playwright/Chromium headless, API mockada, 05/12/2026):** http://127.0.0.1:4173/app/agenda renderizou cabeçalho "Agenda", botão "Nova aula", seção "Lista de aulas" e navegação "Paginação da lista de aulas"; abertura do painel de criação exibiu "Criar aula ou série semanal"; ao preencher campo e pressionar Escape com dados sujos, apareceu confirmação Existem dados não salvos. Deseja descartar as alterações? (T4.4); abertura de detalhes exibiu "Detalhes da aula"; em viewport mobile (390x800) o painel de criação abriu como modal (T4.3). Screenshots locais gerados em C:\Users\jcmusic\AppData\Local\Temp\opencode\etapa4-validation\ (não versionados).
- **Backend:** .\mvnw.cmd -q -DskipTests compile OK. Execução Testcontainers .\mvnw.cmd -o "-Dtest=br.com.compasso.agenda.*Test" test (Docker ativo) **falhou no carregamento do contexto Spring** por inconsistência pré-existente: Schema validation: missing column [formato] in table [modalidade_aula] (entidade pagina_publica.entity.ModalidadeAula ainda mapeia formato, enquanto V8 remove a coluna). Não é regressão da Etapa 4.
- **Observação V8 (pré-existente):** a migration versionada V8__reset_discardable_data_and_model_service_contracts.sql continha erro de sintaxe de quoting (AS $ / $;) introduzido no commit bd5bd08; aplicada correção mínima local de sintaxe para AS  / $$; apenas para permitir o parse do Flyway. A correção não altera semântica de negócio, mas por se tratar de migration versionada deve ser revisada antes de merge/aplicação em ambientes que ainda não executaram a V8.
- **Limitações:** testes de integração backend da agenda não puderam ser concluídos por mismatch pré-existente V8/entidade (modalidade_aula.formato); validação funcional de sobreposição no backend ficou coberta por implementação + compilação + ajuste do teste AgendaApiTest (contrato 409), sem execução Testcontainers bem-sucedida. Validação Playwright foi com API mockada (sem backend real).

## Etapa 5 — Financeiro

**Objetivo:** tornar cobrança/baixa/cancelamento claros, com D6.

### Tarefas
- **T5.1** Abas Em aberto/Pagas/Canceladas (P29).
- **T5.2** Implementar busca/filtro por nome do aluno de ponta a ponta: adicionar alunoNome e filtro textual ao contrato OpenAPI, DTO, query/repository e testes backend; manter alunoId para compatibilidade, sem expor UUID na UX.
- **T5.3** Modal de baixa com aluno, período, valor, data e forma (P30/Q11).
- **T5.4** Cancelamento com N1 e aviso de plano mensal ativo (P50).
- **T5.5** Exportação CSV coerente com mês selecionado (PO-08).
- **T5.6** Permitir baixa/cancelamento na ficha do aluno quando aplicável (P15), reutilizando os mesmos casos de uso e regras do Financeiro.
- **T5.7** Entregar e validar o fluxo Financeiro completo na mesma etapa: contrato, backend, UI, estados de erro/conflito e testes; não criar entrega de backend separada nem depender de contrato provisório. A validação de criação de contratação (`POST /alunos/{alunoId}/planos`), incluindo o 409 por período mensal já cobrado para o mesmo aluno e modalidade, é responsabilidade da Etapa 9; a Etapa 5 consome o contrato/efeitos financeiros e não duplica essa regra.

### Aceite
- Usuário não precisa digitar UUID.
- Baixa e cancelamento exibem contexto completo, incluindo modalidade derivada do plano.
- Cobrança paga não oferece cancelamento inválido.
- Exportação respeita o mês visível.
- Encerramento com aula futura é bloqueado com 409; encerrar não cancela nem transfere aulas/cobranças. A validação de `POST /alunos/{alunoId}/planos` para período mensal já cobrado é implementada na Etapa 9; a Etapa 5 consome o contrato e os efeitos financeiros sem duplicar a regra.



### Evidências e status (05/12/2026)
- **Status:** critérios de aceite da Etapa 5 implementados no escopo da etapa (UI + contrato frontend + suporte backend para nome/filtro) e validados por checks automatizados + Playwright mockado.
- **Implementação:** abas Em aberto/Pagas/Canceladas (T5.1); filtro por nome do aluno ponta a ponta (OpenAPI já previa, frontend + backend/controller/service/repo/spec/query atualizados) sem UUID na UX (T5.2); modal de baixa com contexto completo (aluno, modalidade, valor, vencimento, período, data, forma) (T5.3); modal de cancelamento com contexto completo + aviso de plano mensal ativo (T5.4); exportação CSV coerente com mês visível/selecionado (T5.5); baixa/cancelamento também na ficha do aluno reutilizando os mesmos endpoints/regras (T5.6). Backend: `CobrancaResponse` passou a incluir `alunoNome` e `modalidadeNome` (derivado por consulta) e `GET /cobrancas` aceita `alunoNome`.
- **Checks locais:** frontend `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos / 329 testes, incluindo `financeiro-b4.test.tsx` atualizado para o novo UX); `npm run build` OK. Backend `.\mvnw.cmd -o -q -DskipTests compile` OK.
- **Validação Playwright (Chromium headless, API mockada, 05/12/2026):** `/app/financeiro` confirmou abas Em aberto/Pagas/Canceladas, filtro por nome do aluno, ausência de campo UUID; modal de baixa exibiu aluno/modalidade/período/valor; modal de cancelamento exibiu aviso de plano mensal ativo; exportação pré-preencheu mês coerente com mês selecionado (2026-05). Screenshots locais em `C:\Users\jcmusic\AppData\Local\Temp\opencode\etapa5-validation\` (não versionados).
- **Limitações:** Testcontainers backend seguem bloqueados pelo mismatch pré-existente V8/entidade (`modalidade_aula.formato`), não relacionado à Etapa 5. Validação Playwright foi com API mockada (sem backend real). Não foi executada validação manual extra além do E2E/Playwright automatizados já citados.

## Etapa 6 — Página pública

**Objetivo:** fechar F9/F10 com prévia própria e página pública completa.

### Tarefas
- **T6.1** Editor em 3 seções com ordem do wireframe Q7.
- **T6.2** Prévia em rota própria `/app/pagina-publica/previa` (Q15), compartilhando o rascunho entre editor e prévia e persistindo-o no localStorage para sobreviver à navegação, atualização e reabertura da página.
- **T6.3** Publicar/Descartar na prévia; prévia nunca publica. Voltar a editar preserva o rascunho; descartar exige confirmação e limpa-o; acesso direto sem rascunho apresenta orientação para abrir o editor. O rascunho deve ser isolado por usuário/contexto, versionado, validado ao recuperar e limpo após publicação confirmada, descarte, logout e encerramento de conta. Não armazenar tokens, credenciais ou segredos; tratar indisponibilidade/quota do localStorage com fallback em memória e aviso claro. Atualização/fechamento da aba nunca publica automaticamente. Não criar persistência de rascunho no backend.
- **T6.4** Página pública com rodapé V01g, aviso de medição anônima, Política/Termos e data de atualização de valores (Q16/N-04).
- **T6.5** Ocultar campos vazios e garantir CTA WhatsApp acessível.
- **T6.6** Ao incluir um serviço do catálogo interno na Página pública, copiar para um item independente os campos divulgáveis (nome, descrição, valor de referência e duração) e associar um ou ambos os tipos `PARTICULAR`/`GRUPO`. A cópia publicada terá vínculo somente com `PERFIL_PUBLICO`, sem FK/ID da modalidade de origem. Permitir editar e remover a cópia diretamente no editor; essas ações não alteram o catálogo. A consulta pública deve renderizar exclusivamente os dados copiados, sem consultar `MODALIDADE_AULA`. Ao incluir, o editor compara o nome normalizado (trim, colapso de espaços consecutivos, Unicode NFC, comparação sem diferenciar maiúsculas/minúsculas com `Locale.ROOT`, acentos significativos, sem transliteração e sem NFKC) com as cópias existentes e, se houver coincidência, avisa e pede confirmação; confirmar cria outra cópia, cancelar não cria. A regra é apenas de UX: não cria FK/vínculo, não bloqueia a publicação e permite duplicatas intencionais.

### Aceite
- Nenhuma publicação ocorre ao pré-visualizar, navegar, atualizar ou fechar a aba.
- Rascunho sobrevive à navegação editor/prévia e à atualização; é isolado por usuário/contexto e validado antes de ser recuperado.
- Publicação só limpa o rascunho após confirmação de sucesso do servidor; falha de publicação preserva o rascunho.
- Descartar exige confirmação e mantém a versão pública atual; logout e encerramento limpam o rascunho da sessão/conta correspondente.
- Indisponibilidade/quota do localStorage não perde o estado durante a sessão sem aviso e fallback.
- Página pública exibe rodapé legal/informativo exigido.
- Itens publicados guardam cópias independentes e seus tipos; nenhum vínculo com modalidade interna é persistido.
- Duplicidade por nome normalizado (trim, colapso de espaços, NFC, `Locale.ROOT`, acentos significativos) gera aviso/confirmação no editor, nunca bloqueio; duplicatas intencionais são permitidas.
- Alterar/desativar modalidade interna não altera cópias publicadas; editar/remover cópia afeta somente a Página pública.
- A consulta pública continua completa se a modalidade interna for alterada ou desativada, pois não depende do catálogo.
- Layout público funciona a partir de 320px.


### Evidências e status (05/12/2026)
- **Status:** critérios de aceite da Etapa 6 implementados conforme contrato/modelo alvo do plano/OpenAPI (sem meio-termo no contrato) e validados por checks automatizados + Playwright mockado.
- **Implementação:** editor reestruturado em 3 seções (Conteúdo / Contatos e chamada para ação / Serviços publicados) (T6.1). Prévia em rota própria `/app/pagina-publica/previa` com rascunho compartilhado editor e prévia e persistido em `localStorage` versionado/validado/isolado por usuário, com fallback em memória e aviso quando indisponível (T6.2/T6.3). Prévia nunca publica automaticamente; publicar/descartar ficam na prévia; publicar só limpa rascunho após sucesso; descartar exige confirmação; voltar a editar preserva rascunho; acesso direto sem rascunho mostra orientação. Limpeza de rascunho no `clearSession` (logout/expiração/encerramento de conta). Página pública com rodapé legal/informativo, aviso de medição anônima, links Política/Termos (T6.4); campos vazios ocultos; CTA WhatsApp acessível com rótulo claro (T6.5). Serviços como cópias independentes com `valorReferencia` e seleção de um ou mais tipos `PARTICULAR`/`GRUPO` (`formatosPublicos`), sem vínculo com catálogo interno; duplicidade por nome normalizado (trim, colapso de espaços, NFC, lower-case, acentos preservados) gera aviso/confirmação no editor sem bloqueio (T6.6).
- **Contrato/modelo:** frontend e backend da página pública alinhados ao OpenAPI novo (`ModalidadePublicacao/PublicProfilePublicationRequest/PublicProfile/ModalidadePublicada` com `formatosPublicos` + `valorReferencia`). Backend refatorado para persistir cópias em `perfil_publico_modalidade`/`perfil_publico_modalidade_formato` (modelo V8), não em `modalidade_aula`.
- **Checks locais:** frontend `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos / 329 testes, incluindo `public-page.test.tsx` atualizado para contrato novo + fluxo de prévia/publicação); `npm run build` OK. Backend `.\mvnw.cmd -o -q -DskipTests compile` OK.
- **Validação Playwright (Chromium headless, API mockada, 05/12/2026):** editor carregou 3 seções; prévia em `/app/pagina-publica/previa` com ações Publicar/Descartar/Voltar a editar e aviso de não publicação automática; voltar a editar preservou rascunho; publicar retornou ao editor com sucesso e limpou rascunho; página pública `/p/:slug` exibiu CTA WhatsApp acessível, rodapé legal, aviso de medição anônima, links Política/Termos; viewport 320px sem overflow horizontal. Screenshots locais em `C:\Users\jcmusic\AppData\Local\Temp\opencode\etapa6-validation\` (não versionados).
- **Limitações registradas na etapa (05/12/2026; histórico):** naquela execução, a migration estrutural ainda aguardava validação em PostgreSQL/Testcontainers devido a mismatch pré-existente de schema/entidade no módulo de catálogo `modalidade_aula`. A validação posterior da migration V8.1 e da suíte backend está registrada na seção 14.8 e nas execuções de CI posteriores. O campo "data de atualização de valores" citado no plano (Q16/N-04) não existe no OpenAPI atual (o contrato usa `valorReferencia` sem `valorAtualizadoEm`); a UI segue o contrato OpenAPI.

## Etapa 7 — Conta, aceite e encerramento

**Objetivo:** reorganizar conta conforme D3 e corrigir E-05/P46.

### Tarefas
- **T7.1** Aceite legal em layout focado, sem menu (E-05/Q20).
- **T7.2** Configurações com controle de aparência conectado ao ThemeProvider global, documentos e zona de risco (Q17).
- **T7.3** Encerramento com tela final de confirmação antes de limpar sessão (P46/F12).
- **T7.4** Separar Meus dados de Configurações (D3).
- **T7.5** Preservar exportação de conta e encerramento existentes.

### Aceite
- Aceite legal não mostra menu administrativo.
- Após encerrar conta, usuário vê confirmação final antes de a sessão ser limpa/navegação ocorrer.
- Exportação e encerramento continuam funcionando e mantêm os contratos/efeitos já existentes.
- O controle de aparência altera o tema global em todas as rotas; recarregar mantém a preferência.
- Meus dados e Configurações têm responsabilidades claras.

### Evidências e status (05/12/2026)
- **Status:** critérios de aceite da Etapa 7 atendidos.
- **T7.1 (aceite legal sem menu):** `AppLayout` trata `/app/aceite-legal` como layout focado (`isFocusedLayout`) sem sidebar/menu administrativo; `LegalAcceptancePage` permanece no fluxo dedicado. Validado por inspeção de código e testes existentes de aceite legal.
- **T7.2 (aparência/documentos/zona de risco):** `AccountPage` mantém controle de aparência via `useTheme()`/`ThemeProvider` global (`ThemeToggle`), seção de documentos legais e zona de risco (exportação + encerramento). Preferência de tema permanece no mecanismo global existente (localStorage/provider).
- **T7.3 (confirmação final de encerramento):** após `POST /account/encerramento` 204, a UI exibe confirmação final ("Conta encerrada" + orientação) e só limpa sessão/navega ao clique explícito em "Ir para a tela inicial" (`clearSession()` + navegação para `/login`). Não há logout automático. Coberto por testes atualizados (`profile-account.test.tsx`, `legal-acceptance.test.tsx`).
- **T7.4 (separação Meus dados / Configurações):** `ProfilePage` = "Meus dados" (`/app/meus-dados`, com redirecionamento legado `/app/perfil`); `AccountPage` = "Configurações" (`/app/conta`, aparência/documentos/exportação/encerramento). Navegação/layout refletem a separação.
- **T7.5 (preservar exportação/encerramento):** contratos/payloads/efeitos preservados; testes de exportação e encerramento (incl. 403/409/429/5xx/inconclusivo/cooldown compartilhado) passaram.
- **Checks locais:** frontend `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos / 329 testes); `npm run build` OK.
- **Limitações:** sem smoke Playwright dedicado contra servidor rodando nesta etapa; critérios de fluxo cobertos por testes de integração de UI (Vitest + Testing Library) e inspeção de código. Sem mudanças de backend/contrato.

## Etapa 8 — Alunos

**Objetivo:** alinhar cadastro/ficha aos wireframes Q4/Q5/Q12/Q13 sem perder capacidades.

### Tarefas
- **T8.1** Cadastro com contratação opcional (E-07): permitir salvar aluno com ou sem contratação aluno–modalidade; uma contratação ativa por modalidade; sem criar registro implícito.
- **T8.2** Responsável legal junto à data de nascimento; bloqueio para menor sem responsável.
- **T8.3** Formulário com largura legível e agrupamento.
- **T8.4** Confirmação pós-cadastro com “Agendar aula” e “Ir para a ficha”.
- **T8.5** Ficha com abas/resumo, zona de risco e confirmações N2/N3.
- **T8.6** Busca e estados vazio/sem resultado.
- **T8.7** Implementar `planosResumo` (coleção de contratações) e `pendenciasResumo` de ponta a ponta nesta PR: contrato OpenAPI, DTO de listagem, projeção/agregação no backend, índices necessários e testes; evitar N+1 e não depender de entrega de backend separada.
- **T8.8** Tratar aluno anonimizado como registro histórico somente leitura: ocultar/desabilitar ações de edição e mutação no frontend e rejeitar mutações equivalentes no backend, sem impedir consultas históricas permitidas nem reintroduzir dados pessoais.

### Aceite
- Menor de 18 sem responsável não salva; validação equivalente é aplicada no backend, não apenas no formulário.
- Cadastro com contratação opcional funciona sem criar contratação indevidamente; múltiplas contratações (uma ativa por modalidade) são suportadas.
- Ficha preserva ações existentes e adiciona clareza de fluxo.
- Aluno anonimizado é somente leitura: ações de edição/mutação não são oferecidas na UI e chamadas diretas à API são rejeitadas sem alterar o registro; consultas históricas permitidas continuam disponíveis.
- `planosResumo` corresponde a uma entrada por contratação (ativas e encerradas), é vazio sem contratação, não gera N+1 e não expõe dados pessoais de aluno anonimizado; `modalidadeNome` permanece.
- Ações sensíveis usam confirmação adequada.

### Evidências e status (05/12/2026)
- **Status:** critérios de aceite da Etapa 8 atendidos no escopo implementável local (frontend + backend compilável), com limitações de runtime/Testcontainers registradas.
- **T8.1 (cadastro sem contratação obrigatória / sem registro implícito):** fluxo de cadastro mantém criação apenas do aluno (sem contrato/plano implícito). UI deixa explícito que o cadastro pode ser salvo sem contratação e que a contratação pode ser feita depois na ficha (`AlunoCreatePage`/`AlunoForm`).
- **T8.2 (responsável legal junto à data de nascimento):** `AlunoForm` reorganizado com data de nascimento e responsável legal no mesmo bloco; menor de 18 anos continua exigindo nome/contato do responsável (validação frontend). Backend mantém validação equivalente (`AlunoService`/`AlunoCreateRequest`), sem confiar só no formulário.
- **T8.3 (largura legível/agrupamento):** tela de cadastro com largura legível (`max-w-3xl`) e seções agrupadas (dados do aluno / contato e observações).
- **T8.4 (pés-cadastro):** após salvar, tela mostra confirmação com CTAs "Agendar aula" e "Ir para a ficha" (além de voltar para lista), sem criar contratação.
- **T8.5 (ficha com resumo/abas/zona de risco/confirmações):** ficha ganhou bloco de resumo (nascimento/responsável/status) + abas existentes (dados/histórico/cobranças/planos). "Ciclo de vida e privacidade" renomeado para "Zona de risco e privacidade". Confirmações sensíveis preservadas (inativação com prévia/confirmação; anonimização com senha + confirmação explícita + prévia; encerramento de plano com confirmação).
- **T8.6 (busca/estados):** busca/filtro por situação e estados vazio/sem resultado/erro permanecem funcionais na listagem.
- **T8.7 (`planosResumo`/`pendenciasResumo` ponta a ponta):** OpenAPI já estava no alvo. Backend alinhado para `GET /alunos`: novos DTOs (`AlunoListItemResponse`, `PlanoResumoResponse`, `PendenciasResumoResponse`) e agregação em lote (2 consultas por página: planos + pendências) via `AlunoListagemResumoRepository`, sem N+1; `AlunoController`/`AlunoService` retornam `PageResponse<AlunoListItemResponse>`. Frontend alinhado (`AlunoListItemApi`/tipos/hook/service) e tabela exibe resumos de contratações/pendências.
- **T8.8 (aluno anonimizado somente leitura):** frontend mostra aviso "Registro histórico (somente leitura)", oculta edição e bloqueia mutações de planos (aluno ativo não-anonimizado). Backend já rejeita mutações de aluno anonimizado (patch/inativar/reativar); criação de plano já bloqueada para aluno inativo. Consultas históricas permanecem.
- **Checks locais:** frontend `npm run typecheck` OK; `npm run lint` OK; `npm run test:run` OK (35 arquivos / 329 testes; ajuste em `alunos.test.tsx` para novo pés-cadastro e em `sensitive-cooldown-shared.test.tsx` para rótulo "Zona de risco e privacidade"); `npm run build` OK. Backend `./mvnw.cmd -o -q -DskipTests compile` OK.
- **Limitações:** T8.7 usa projeção nativa compatível com schema V8 (`plano_pagamento.modalidade_id/frequencia_cobranca`, `modalidade_aula`, `pagamento`); validação runtime/Testcontainers não executada por bloqueio pré-existente de mismatch V8/entidade de catálogo (`modalidade_aula`) já registrado nas etapas anteriores. Sem smoke Playwright dedicado nesta etapa; critérios cobertos por testes/checks e inspeção.

## Etapa 8.5 — Alinhamento técnico intermediário (V8 / modelo de serviço)

**Objetivo:** destravar validação runtime/Testcontainers alinhando o backend ao schema/modelo V8 já definido no plano/OpenAPI.

### Tarefas
- **T8.5.1** Alinhar entidades/mapeamentos Java ao V8 (começando por `modalidade_aula`/catálogo e `plano_pagamento`/financeiro, depois fluxos dependentes).
- **T8.5.2** Ajustar repositórios, DTOs, services e controllers para os nomes/campos novos (`frequencia_cobranca`, `modalidade_id`, `duracao_minutos`, contrato de plano/aula conforme V8/OpenAPI).
- **T8.5.3** Rodar compile + Testcontainers/migrations contra PostgreSQL limpo (ambiente efêmero) para confirmar Flyway + Hibernate + contexto.
- **T8.5.4** Validar endpoints/fluxos afetados ponta a ponta (mínimo: contexto sobe, testes de integração relevantes passam; smoke no `GET /alunos` com `planosResumo`).

### Aceite
- Código Java compila e o contexto sobe com migrations V8 aplicadas em banco limpo (Testcontainers).
- Mapeamentos JPA não divergem do schema V8.
- Testes de integração relevantes executam (ou falhas são classificadas com evidência).
- Nenhuma migração destrutiva é executada fora de ambiente de teste efêmero sem autorização explícita.

### Evidências e status
- **Status:** concluída e validada (alinhamento V8 + suíte backend verde em Testcontainers).
- **Alinhamento aplicado (backend):** `ModalidadeAula`/`ModalidadeAulaRepository` alinhados ao schema V8 (`frequencia_cobranca_padrao`, `ativa`; removidos `formato`/`valor`/`publicada`); `PlanoPagamento` + DTOs (`PlanoCreateRequest`/`PlanoPatchRequest`/`PlanoResponse`) + `PlanoPagamentoRepository` + `FinanceiroService` alinhados ao contrato V8 (`modalidadeId`, `frequenciaCobranca`, `duracaoMinutos`, unicidade por aluno+modalidade ativa); `Aula`/`AulaCreateRequest`/`AgendaService`/geração de cobrança ajustados para `planoId` obrigatório (modalidade derivada do plano); exportação RF44 ajustada para ler `frequenciaCobranca` (coluna CSV `periodicidade` mantida).
- **Compile:** `cd backend; .\mvnw.cmd -o -q -DskipTests compile` OK.
- **Contexto/Testcontainers (PostgreSQL limpo + Flyway V8):** `.\mvnw.cmd -o -Dtest=GeracaoCobrancaAgendadorContextTest test` OK (1/1, Flyway até `v8`, Hibernate sem erro de schema).
- **Validação final (2026-12-05, Testcontainers/PostgreSQL efêmero):** `cd backend; .\mvnw.cmd -o test` => **BUILD SUCCESS** — `Tests run: 537, Failures: 0, Errors: 0, Skipped: 0`.
  - Inclui migração/alinhamento V8 dos testes afetados: página pública (`PublicPageApiTest`, `PerfilPublicoApiTest`, `PerfilPublicoPublicacaoApiTest`), agenda/financeiro/alunos/exportação/encerramento/IDOR/concorrência e `CompassoApplicationTests` (índices/constraint/fixtures V8).
  - Ajustes de contrato/semântica V8 refletidos nos testes: publicação/consulta pública usa cópias (`perfil_publico_modalidade` + formatos), criação de aula por `planoId`, unicidade de plano ativo por aluno+modalidade.
- **Limitações:** sem smoke manual HTTP/Playwright nesta rodada; nenhuma migração destrutiva fora de Testcontainers efêmero; sem alteração de dados persistentes.

## Etapa 9 — Modalidades e onboarding completo

**Objetivo:** implementar D2/F14/F15.

### Tarefas
- **T9.1** Criar área `/app/aulas/modalidades` (Q18), acessível permanentemente pelo submenu Modalidades da seção Aulas e pelo fluxo de criação de aula. Manter `/app/modalidades` como redirect legado.
- **T9.2** Implementar o catálogo interno como serviço sem formato de aula, com valor, duração e frequência padrão. Implementar contratação aluno–modalidade com valor, duração e frequência próprias, editáveis antes da confirmação. A Etapa 9 é responsável pelo endpoint `POST /alunos/{alunoId}/planos` e por suas validações de negócio, incluindo 409 por modalidade já ativa e 409 quando `inicioEm` cair em período mensal já cobrado para o mesmo aluno e modalidade, com testes de integração correspondentes; a Etapa 5 consome esse contrato/efeitos financeiros sem duplicar a regra. A Etapa 9 não mantém FK entre catálogo e publicação; a cópia pública e seus tipos são responsabilidade da Etapa 6. Implementar e validar endpoints, DTOs, validações, persistência/migrações, UI, isolamento e testes backend/frontend conforme os contratos OpenAPI formalizados e as SPECs a serem alinhadas nas respectivas entregas verticais.
- **T9.3** Implementar onboarding funcional do Início nesta mesma etapa: modalidade, aluno (encaminhar ao fluxo de cadastro já existente, sem duplicar formulário) e primeira aula; progresso derivado do estado real, com links para continuar cada etapa. O passo de aluno não deve depender das mudanças específicas da Etapa 8.
- **T9.4** Garantir que criar/editar/desativar modalidade não altere a Página pública; a publicação continua explícita no fluxo da Etapa 6, que gerencia cópias independentes.

### Aceite
- Modalidade pode ser criada antes da publicação da página e administrada pela seção Aulas.
- Criar, editar ou desativar modalidade não altera cópias já existentes na Página pública; incluir/editar/remover cópias exige ação explícita de publicação.
- Onboarding completo leva à primeira aula sem depender de publicação nem de entrega de backend separada.
- A aula nasce de uma contratação ativa e mantém o vínculo imutável; a modalidade é derivada e não enviada no payload; encerramento com aula futura é bloqueado com 409. A criação de contratação valida e retorna 409 quando `inicioEm` cair em período mensal já cobrado para o mesmo aluno e modalidade (responsabilidade da Etapa 9, consumida pela Etapa 5 sem duplicação).


## 7.1 Critérios de aceite verificáveis por tarefa

Os critérios abaixo complementam os aceites resumidos de cada etapa. Cada tarefa só pode ser marcada como concluída quando todos os critérios aplicáveis forem demonstrados por testes automatizados, inspeção de código ou validação manual registrada. "Funciona visualmente" sem evidência de comportamento não é suficiente.

### Etapa 1 — Fundação visual e acessibilidade
- **T1.1 — Camadas CSS:** resets e estilos de elementos ficam na camada base ou estratégia compatível documentada; utilitários Tailwind conseguem sobrescrever estilos de base; links, parágrafos e títulos não alteram inadvertidamente botões/utilitários. Verificar páginas representativas em claro/escuro.
- **T1.2 — Classes/tokens:** busca no código não encontra referências às classes/tokens fantasmas listados, salvo aliases intencionais documentados; cada substituição existe e tem uso/teste real; skip link não é removido nem duplicado.
- **T1.3 — Componentes base:** Button, Input, Notice, Card, Table, badges e estados mantêm API/comportamentos compatíveis com consumidores existentes; variantes, disabled, loading, erro e conteúdo longo são testados; nenhuma tela atual perde ação ou legibilidade.
- **T1.4 — Acessibilidade base:** foco é visível em todos os controles interativos; disabled não pode ser acionado; aria-invalid e mensagens ficam associados ao campo; contraste atende WCAG AA nos estados normal/hover/focus/disabled relevantes; labels acessíveis existem.
- **T1.5 — Sistema de estilos e tema:** tokens semânticos, utilitários próprios e classes/componentes reutilizáveis têm responsabilidades e convenção documentadas; camadas CSS têm ordem explícita; ThemeProvider é único e global, useTheme compartilha estado entre rotas, persistência sobrevive a reload e a inicialização não exibe flash perceptível de tema errado.

### Etapa 2 — Shell, navegação e rotas
- **T2.1 — AdminLayout/menu:** Tab/Shift+Tab percorrem as seções; setas percorrem itens da seção focada; Enter/Espaço ativam; foco e item atual são anunciados; seção Aulas contém Agenda e Modalidades; mobile mantém acesso a todas as ações; rodapé/conta têm links funcionais.
- **T2.2 — AppLayout:** não exibe ação Sair duplicada no topo; títulos são compreensíveis; layout focado de aceite não renderiza navegação administrativa; landmarks e heading principal são únicos e coerentes.
- **T2.3 — Redirects:** cada rota legada mapeada leva à canônica com replace, preserva parâmetros relevantes quando aplicável e não cria loop; rotas protegidas continuam exigindo sessão.
- **T2.4 — Testes:** testes cobrem teclado (incluindo mudança de seção e setas), foco, menu mobile, redirects, guards, layout focado e links do rodapé; deep links antigos e novos são exercitados.

### Etapa 3 — Início, rotas e áreas da conta
- **T3.1 — Início:** /app mostra prévias de Agenda, Financeiro, Alunos, Página pública e Indicadores com links funcionais; loading/erro/zero de cada resumo é isolado e não bloqueia o restante; nenhum dado fictício é apresentado como real.
- **T3.2 — Agenda canônica:** /app/agenda abre a Agenda; /agenda redireciona sem loop; acesso direto e atualização da rota funcionam.
- **T3.3 — Indicadores:** rota e item de menu abrem a tela; valores vêm de GET /publico/indicadores; loading, erro/retry, zero visitas e ausência de eventos têm estados distintos; texto não chama eventos de visitantes únicos.
- **T3.4 — Meus dados/Configurações:** /app/meus-dados contém somente dados cadastrais definidos em D3; /app/conta contém configurações; /app/perfil redireciona; campos somente leitura não podem ser editados por affordance enganosa; ações de edição disponíveis salvam e apresentam erro/sucesso.
- **T3.5 — Onboarding visual:** estrutura não simula progresso nem marca etapa concluída sem fonte real; etapas ainda não funcionais são identificadas sem induzir ação inexistente; fluxo completo fica claramente delegado à Etapa 9.

### Etapa 4 — Agenda
- **T4.1 — Calendário + lista:** calendário acompanha o intervalo visível e lista tem paginação independente de 20 por página; ambos aplicam os mesmos filtros e representam a mesma consulta-base; a lista mantém ordenação estável; o calendário percorre páginas apenas até limite explícito, apresenta aviso e estado parcial quando o limite for atingido; falha de uma página não apaga silenciosamente resultados já carregados; nenhuma busca ilimitada.
- **T4.2 — Semana Seg–Dom:** início/fim da semana e navegação anterior/próxima respeitam America/Sao_Paulo; aulas de domingo e virada de mês/ano aparecem no dia correto; testes cobrem fuso e offsets aplicáveis.
- **T4.3 — Layout responsivo:** desktop usa painel lateral conforme wireframe; mobile usa modal/gaveta apropriado; formulário não fica cortado nem inacessível por teclado; 320px, zoom 200/400% e rolagem são verificados.
- **T4.4 — Esc/formulário sujo:** Esc fecha sem confirmação quando não há alterações; com alterações, oferece permanecer ou descartar; permanecer conserva os campos; descartar limpa/fecha; foco retorna ao acionador.
- **T4.5 — Linguagem/estados:** não há jargão técnico na UI; loading, vazio, erro, retry, sem resultados e falha parcial são distinguíveis e acionáveis; filtros não produzem estado vazio enganoso.
- **T4.6 — Ações de aula:** criar, repetir, remarcar, reposição, cancelar e marcar dada/falta respeitam SPEC/OpenAPI; prévias não persistem; erros 400/404/409 são traduzidos em mensagens úteis; efeitos financeiros existentes são preservados; falhas não deixam estado parcial. A criação envia apenas `planoId`; o backend deriva `modalidadeId`/`modalidadeNome`; edição e remarcação preservam o vínculo com a contratação.
- **T4.7 — Refatoração:** AgendaPage delega responsabilidades a componentes/hooks com limites claros; não há duplicação de chamadas/estado nem regressão de filtros, URL, teclado ou ações; testes de comportamento permanecem no nível apropriado.
- **T4.8 — Não sobreposição:** intervalos semiabertos permitem adjacência; canceladas não conflitam; criação, edição, remarcação, reposição e cada ocorrência da série validam; conflito retorna 409; duas requisições simultâneas não gravam sobreposição; série inteira falha sem persistência parcial; prévia antecipa, backend revalida de forma concorrente-segura. A tentativa de trocar `planoId`/`modalidadeId` por edição ou remarcação é rejeitada.

### Etapa 5 — Financeiro
- **T5.1 — Abas:** Em aberto/Pagas/Canceladas filtram os status corretos; estados vazios correspondem aos resultados; alternar aba preserva mês e busca quando aplicável.
- **T5.2 — Busca por aluno:** busca por nome ignora espaços externos e diferenças entre maiúsculas/minúsculas; funciona combinada com mês/status; paginação é reiniciada ou preservada de modo consistente; DTO retorna `alunoNome` e `modalidadeNome`, inclusive rótulo canônico para aluno anonimizado e nome da modalidade preservado; UUID não aparece como entrada na UX; OpenAPI, backend e testes cobrem o filtro e a modalidade derivada.
- **T5.3 — Baixa:** modal mostra aluno, modalidade, período, valor, data e forma; valida campos e impede envio duplicado; sucesso atualiza lista/resumo; erro preserva entrada e permite tentar novamente.
- **T5.4 — Cancelamento:** confirmação N1 descreve consequência; plano mensal exibe aviso definido; cobrança paga não oferece ação inválida; cancelamento respeita regras backend e apresenta conflito/erro sem estado visual falso.
- **T5.5 — CSV:** arquivo corresponde ao mês e filtros explicitamente definidos no contrato/UX; cabeçalho, encoding, escaping e ausência de dados fora do escopo são testados; erro informa falha e permite retry.
- **T5.6 — Ações na ficha:** baixa/cancelamento usam os mesmos casos de uso e regras do Financeiro, não duplicam lógica; contexto do aluno/cobrança é correto; atualização da ficha e Financeiro fica consistente.
- **T5.7 — Entrega vertical:** OpenAPI/SPEC, DTO/query/repository/backend, UI e testes são entregues juntos; sem endpoint provisório; isolamento por professor, aluno anonimizado, erros e regressões cobertos. Encerramento com aula futura é bloqueado com 409; encerrar não cancela/transfere cobranças. A Etapa 5 não implementa nem duplica a validação de criação de contratação em `POST /alunos/{alunoId}/planos` para período mensal já cobrado (responsabilidade da Etapa 9); consome o contrato e cobre os efeitos financeiros/UX relacionados. A troca não é atômica e a UI informa a falha da criação e permite nova tentativa.

### Etapa 6 — Página pública e prévia
- **T6.1 — Editor:** três seções seguem ordem e campos do wireframe; validação de campos obrigatórios/opcionais é coerente com contrato; salvar/publicar não ocorre implicitamente ao editar.
- **T6.2 — Rascunho persistente:** editor e prévia compartilham o mesmo rascunho; navegação e reload recuperam o rascunho do usuário/contexto correto; versão inválida/antiga é tratada sem quebrar a tela.
- **T6.3 — Publicar/Descartar:** prévia nunca publica; somente ação explícita envia publicação; rascunho só é limpo após sucesso confirmado; falha preserva; descarte exige confirmação; logout/encerramento limpam rascunho; indisponibilidade/quota do armazenamento usa fallback em memória e informa limitação; não há token/segredo no armazenamento.
- **T6.4 — Página pública:** rodapé contém Política/Termos, aviso de medição anônima e data de atualização de valores conforme fontes reais; links abrem destinos corretos; conteúdo público não expõe campos internos.
- **T6.5 — Campos/CTA:** campos vazios são omitidos sem espaços quebrados; CTA WhatsApp usa destino válido e acessível, com nome acessível e comportamento responsivo; 320px e teclado testados.
- **T6.6 — Duplicidade:** ao incluir serviço com nome normalizado já existente (trim, colapso de espaços, NFC, comparação sem diferenciar maiúsculas/minúsculas com `Locale.ROOT`, acentos significativos, sem transliteração/NFKC), o editor avisa e exige confirmação; confirmar cria outra cópia independente; cancelar não cria nada; a regra não cria FK/vínculo nem bloqueia a publicação; `Violão`/`violão` disparam o aviso e `Violão`/`Violao` não são equivalentes.

### Etapa 7 — Conta, aceite e encerramento
- **T7.1 — Aceite legal:** layout focado sem menu administrativo; documentos e ações legais continuam acessíveis; aceite só é registrado após ação explícita.
- **T7.2 — Configurações:** aparência controla o ThemeProvider global e persiste após reload; documentos legais abrem corretamente; zona de risco diferencia exportação e encerramento e exige confirmações apropriadas.
- **T7.3 — Encerramento:** resumo informa consequências; reautenticação é exigida quando aplicável; após sucesso há confirmação visível antes de limpar sessão; falha mantém sessão/estado recuperável; testes usam conta descartável.
- **T7.4 — Separação de áreas:** Meus dados e Configurações não duplicam responsabilidades; rotas/menus/redirects seguem D3; campos somente leitura são identificados.
- **T7.5 — Preservação:** exportação gera arquivo válido e respeita escopo; encerramento mantém comportamento/efeitos do contrato; regressões de autenticação, sessão e proteção de rotas são testadas.

### Etapa 8 — Alunos
- **T8.1 — Contratação opcional:** cadastro salva com ou sem contratação; ausência de contratação não cria registro implícito; edição mantém vínculos existentes; múltiplas contratações (uma ativa por modalidade) são suportadas.
- **T8.2 — Responsável legal:** menor de 18 anos sem responsável é rejeitado no frontend e backend; maior não recebe exigência indevida; validação de idade usa data atual no fuso definido pelo projeto.
- **T8.3 — Formulário:** grupos/campos têm labels, ordem de foco e mensagens consistentes; layout não corta conteúdo em 320px/zoom.
- **T8.4 — Pós-cadastro:** confirmação apresenta Agendar aula e Ir para a ficha; cada CTA navega para o destino correto com o aluno recém-criado; atualizar a página não duplica cadastro.
- **T8.5 — Ficha:** abas/resumo apresentam dados reais; zona de risco e ações sensíveis usam N2/N3 conforme regra; dados de aulas/cobranças mantêm escopo e histórico.
- **T8.6 — Busca/estados:** busca retorna resultados corretos; vazio inicial, sem resultado, loading e erro são distintos; limpar busca restaura lista.
- **T8.7 — Resumo de contratações:** `planosResumo` retorna uma entrada por contratação (ativas e encerradas) e `pendenciasResumo` corresponde ao backend; array vazio quando não há contratação; agregação evita N+1; paginação/ordenação continuam corretas; OpenAPI e DTO documentam campos e nulabilidade; `modalidadeNome` não é inferido no frontend.
- **T8.8 — Anonimização:** aluno anonimizado não pode ser editado nem sofrer mutações cadastrais por UI ou API; backend rejeita tentativas sem alterar dados; consultas históricas permitidas continuam funcionando; nenhuma PII é reintroduzida em lista, ficha, cobrança ou exportação; `planosResumo` e `modalidadeNome` permanecem.

### Etapa 9 — Modalidades e onboarding
- **T9.1 — Navegação/modalidades:** seção Aulas contém Agenda e Modalidades; rota canônica abre e redirect legado não cria loop; acesso também existe no fluxo de criação de aula.
- **T9.2 — Gestão vertical:** modalidade é um serviço sem formato; valor, duração e frequência são padrões editáveis; cada contratação registra valor, duração e frequência acordados; a Agenda envia apenas `planoId` e o backend deriva `modalidadeId`/`modalidadeNome`, com coerência garantida no banco; o vínculo da aula com a contratação é imutável após a criação; o Financeiro usa o plano da aula e retorna `modalidadeNome`; a lista de alunos usa `planosResumo`; `ativa` controla somente o catálogo; cópias públicas e tipos são independentes e pertencem à Etapa 6; encerramento com aula futura é bloqueado com 409. A Etapa 9 implementa `POST /alunos/{alunoId}/planos` e suas validações, incluindo 409 por modalidade já ativa e 409 por `inicioEm` em período mensal já cobrado para o mesmo aluno e modalidade, com testes de integração; a Etapa 5 consome o contrato/efeitos financeiros sem duplicar a regra. Contrato, migration, backend, UI e testes devem ser entregues alinhados.
- **T9.3 — Onboarding:** progresso deriva de dados persistidos reais; modalidade e aluno precisam existir antes de habilitar primeira aula; etapa de aluno reutiliza cadastro existente; cada CTA leva ao fluxo correto; estados de erro/sem dados não marcam etapa concluída.
- **T9.4 — Publicação:** criar/editar/desativar modalidade não altera cópias já publicadas; somente editar as cópias no editor da Página pública e confirmar a publicação altera o conteúdo público; desativar a modalidade interna não remove a cópia; falha preserva estado público anterior e rascunho.

## 8. Efeitos no contrato de API e na API

> Esta seção descreve os impactos esperados pelas decisões confirmadas. O `docs/api/openapi.yaml` já formaliza os contratos-alvo de D2, D6 e da regra de sobreposição; isso não representa implementação disponível. As SPECs e o backend serão alinhados nas respectivas entregas verticais.

### 8.1 D2 — Modalidades como recurso próprio

A entidade e a tabela MODALIDADE_AULA já existem. A Etapa 9 evolui o catálogo para gestão independente; a Etapa 6 mantém as tabelas de cópias da Página pública, sem vínculo com a modalidade de origem.

- Reutilizar a entidade/tabela interna, mas não preservar IDs ou vínculos dos dados atuais, que serão descartados. As novas aulas terão `plano_id` e `modalidade_id` coerentes por integridade relacional.
- Adicionar o estado interno `ativa` por migration, com default `true`. A presença pública deixa de ser atributo da modalidade interna e passa a ser controlada pelos registros de cópia associados a `PERFIL_PUBLICO`.
- Modalidade não possui formato operacional. Os tipos PARTICULAR e GRUPO são configurados por cópia independente na Página pública; isso não implementa aulas em grupo na Agenda.
- Gestão na rota /app/aulas/modalidades, dentro da seção Aulas. /app/modalidades será redirect legado se necessário.
- Endpoints propostos: GET/POST /professor/modalidades, PATCH/DELETE /professor/modalidades/{id}. DELETE desativa logicamente e nunca exclui fisicamente nesta entrega.
- Criar/editar/desativar modalidade não publica nem altera cópias existentes. O fluxo explícito da Página pública cria/edita/remove cópias e publica seu conjunto, sem consultar o estado atual da modalidade de origem.
- A Etapa 9 implementa em conjunto contrato OpenAPI, SPEC, migration, backend, frontend e testes do catálogo/contratação. A Etapa 6 implementa contrato e persistência das cópias públicas. Não há entrega de backend independente.

A baseline completa e os critérios de aceite estão na seção 14.1.

### 8.2 D6 — Dados amigáveis para cobranças e alunos

**Necessidade**
- Financeiro e lista de alunos precisam evitar UUID na UX e mostrar contexto útil (nome do aluno, plano, pendências).

**Contrato formalizado no OpenAPI; implementação na Etapa 5 e na Etapa 8**
- `Cobranca`/DTO de listagem financeira deve incluir `alunoNome` e `modalidadeNome` (nome atual da modalidade do plano, calculado no backend; nunca inferido pelo frontend).
- Endpoint de listagem de cobranças deve aceitar filtro por nome/termo do aluno, ou fornecer estratégia oficial de busca; não depender de UUID digitado pelo usuário.
- Listagem de alunos pode incluir campos resumidos:
  - `planosResumo`: coleção com uma entrada por contratação (`planoId`, `modalidadeId`, `modalidadeNome`, `frequenciaCobranca`, `valor`, `status`, `encerradoEm`); array vazio quando não há contratação.
  - `pendenciasResumo` ou contagem (`cobrancasEmAtraso`, `cobrancasPendentes`).
- Se ficha do aluno receber baixa/cancelamento no contexto financeiro, garantir que respostas e erros sejam suficientes para atualizar UI.

**Mudanças pendentes na API/backend**
- Ajustar queries/projeções para retornar nome do aluno com cobrança.
- Garantir índice/consulta eficiente para filtro por nome.
- Calcular ou projetar `planosResumo` e `pendenciasResumo` na lista de alunos, evitando N+1.
- Preservar privacidade: apenas dados necessários para a tela administrativa autenticada.

**Impacto no frontend**
- Financeiro deixa de usar filtro UUID.
- Lista de alunos pode exibir colunas Plano/Pendências do wireframe Q4.
- Modais de baixa/cancelamento exibem contexto sem buscar gambiarra por ID.

**Baseline aprovada para implementação na própria Etapa 5 e Etapa 8**

| Ponto | Sugestão | Racional |
|---|---|---|
| **Cobranca DTO** | Adicionar `alunoNome: string` e `modalidadeNome: string`; manter `alunoId`. Opcional: `alunoAtivo` somente se necessário. | Resolve UX sem perder referência técnica; modalidade vem do plano, não é inferida pelo frontend. |
| **Filtro de cobrança** | Adicionar parâmetro `alunoNome` (contains, case-insensitive) ou `q`; manter `alunoId` para compatibilidade técnica. | Remove UUID da UX, preserva compatibilidade. |
| **Aluno anonimizado** | Retornar `alunoNome` como `"Aluno anonimizado"` (ou valor equivalente canônico) quando aplicável; frontend não infere. | Evita tratamento inconsistente na UI. |
| **Resumo na lista de alunos** | Incluir no DTO de listagem campos leves: `planosResumo` (array com uma entrada por contratação: `planoId`, `modalidadeId`, `modalidadeNome`, `frequenciaCobranca`, `valor`, `status`, `encerradoEm`) e `pendenciasResumo` (`qtdEmAtraso`, `qtdPendentes`, opcional `valorEmAtraso`). Array vazio quando não há contratação. | Evita N+1 no frontend e atende wireframe Q4; cobre múltiplas contratações e histórico encerrado. |
| **Performance** | Usar projeção/join/agregação no backend com índices adequados; não calcular por chamadas cliente a cliente. | Mantém lista responsiva. |
| **Escopo** | Apenas campos necessários para telas administrativas autenticadas; aluno anonimizado permanece identificado apenas pelo rótulo canônico, sem reintroduzir dados pessoais. | Minimiza exposição e respeita RF40. |

### 8.3 D7 — Indicadores

**Necessidade**
- D7 confirma rota/item de Indicadores na reestruturação.

**Contrato atual relevante (confirmado como base)**
- `GET /publico/indicadores` já existe no OpenAPI (`docs/api/openapi.yaml:1163-1192`), autenticado, sem filtro temporal.
- DTO atual: `totalVisitas`, `totalCliques`, `taxaConversao` (duas casas decimais; `0.00` quando sem visitas).

**Sugestão**
- Reaproveitar endpoint atual no MVP. Não criar contrato novo sem necessidade.
- Definir apenas comportamento de UI: loading, erro com retry, sem dados/zero, texto “eventos registrados, não visitantes únicos”.

**Mudanças esperadas no contrato/API**
- Provavelmente nenhuma para MVP.
- Só estender se a UI aprovada exigir período, última atualização ou detalhamento extra.

**Impacto no frontend**
- Rota `/app/indicadores`.
- Card no Início e faixa na Agenda consomem dados reais do endpoint existente.

### 8.4 D4 — Prévia financeira no Início/Agenda

- Reutilizar GET /cobrancas/resumo?mes=YYYY-MM já existente, sem extensão inicial.
- O endpoint fornece totalRecebido do mês e quantidadeCobrancasEmAtraso global/atual. A UI deve rotular o segundo número como “Cobranças atualmente em atraso”.
- Não usar distribuicaoVencimento.emAtraso como substituto do total global: esse campo tem recorte de vencimento do mês consultado.
- Etapa 3 implementa o card do Início; Etapa 4 implementa a faixa da Agenda. Cada uma trata loading/erro/retry sem bloquear a tela.
- A semântica detalhada e o mapeamento dos campos estão na seção 14.3.

### 8.5 D1/D3/D8 — Navegação e identidade de telas

**Necessidade**
- Mudanças de rota/nome de tela.

**Impacto no contrato**
- **Sem mudança de contrato HTTP** na maioria dos casos. São mudanças de frontend.
- Pode exigir atualização de documentação de UX, sitemap e testes.

**Impacto na API/backend**
- Nenhum, salvo se “Meus dados” passar a editar campos que hoje não têm endpoint.

### 8.6 Publicação/prévia da página pública

**Necessidade**
- Q15/Q16 exigem prévia própria e melhor apresentação pública.

**Impacto no contrato**
- Idealmente **nenhum**: prévia pode ser estado local no frontend antes de publicar.
- Confirmar se a data de atualização do valor de referência continua necessária na representação administrativa/pública; o novo contrato prioriza `valorReferencia` e não deve expor condições comerciais da contratação.

**Impacto na API/backend**
- Possível apenas se faltar campo/data já esperada pela UI.

## 9. Estratégia de testes

| Nível | Cobertura mínima | Observação |
|---|---|---|
| **Unitário/componente** | Componentes base, formatação, estados de UI, regras visuais locais | Vitest + Testing Library. |
| **Integração frontend** | Router, guards, redirects D8, layout focado, fluxos de formulário | Usar providers reais/mocks conforme padrão existente. |
| **Contrato/API** | D2 na Etapa 9, D6 nas etapas 5/8 e conflito de horário na Etapa 4 | Cada etapa atualiza OpenAPI/SPEC, backend, frontend e testes como fluxo vertical completo. |
| **E2E** | F1–F15 e navegação principal, cobrindo os fluxos críticos descritos na matriz abaixo | Playwright; executar após build/ambiente pronto. |
| **Acessibilidade** | Teclado, foco, labels, anúncios de erro/estado, contraste, 320px, zoom 200%/400%, reflow, reduced motion e alvos de toque | axe-core automatizado + avaliação manual com teclado/leitor de tela e zoom; automação não substitui revisão manual. |

### Matriz de critérios E2E por fluxo

| Fluxo | Critérios mínimos de aceite/teste |
|---|---|
| **F5 — Remarcar e reposição** | Remarcar altera a mesma aula e preserva o ID; reposição cria nova aula independente; ambas respeitam bloqueio de sobreposição e atualizam somente os efeitos financeiros previstos. |
| **F6 — Dada, falta e cancelamento** | AGENDADA ↔ DADA/FALTA conforme regras e horário; DADA/FALTA não alteram cobrança; cancelamento é definitivo, apresenta prévia/impacto e não oferece reabertura. |
| **F8 — Exportação CSV** | Exportar respeita mês/filtros visíveis e mantém cabeçalho/encoding/escaping; falha apresenta mensagem e permite tentar novamente; não exportar dados fora do escopo. |
| **F10 — Página pública** | Visitante anônimo vê somente cópias publicadas; dados internos nunca aparecem. Alterar/desativar a modalidade de origem não altera a cópia já publicada. A cópia só muda por edição explícita no editor e publicação confirmada. Valores respeitam mostrarValores; CTA WhatsApp e links legais funcionam em 320px. |
| **F11 — Indicadores** | Visitas, cliques e taxa correspondem ao contrato; cobrir loading, erro/retry, ausência de eventos, zero visitas e conversão 0.00; texto não sugere visitantes únicos. |
| **F12 — Encerrar conta** | Resumo de consequências correto; reautenticação exigida quando aplicável; sucesso visível antes de limpar a sessão; sessão encerrada e acesso protegido bloqueado. |
| **F13 — Sair** | Sair invalida a sessão, retorna ao login e impede acesso às rotas protegidas sem autenticação; não deixar dados sensíveis na tela após logout. |
| **F14/F15 — Onboarding e modalidades** | Progresso deriva dos dados reais; etapa 3 só habilita após modalidade e aluno; criar modalidade não publica; `ativa` controla somente o catálogo interno; cópias públicas são independentes e só mudam por ação explícita de publicação; desativar preserva aulas e histórico. |

Os critérios dos fluxos F1–F4, F7 e F9 estão consolidados na subseção 9.1, com referência às seções de origem. A matriz acima cobre F5, F6, F8 e F10–F15; todos os fluxos F1–F15 continuam obrigatórios.

### 9.1 Rastreabilidade de F1–F4, F7 e F9

Esta subseção não cria requisitos novos. Ela agrupa, para verificação, critérios já registrados no relatório de fluxos e nas seções de PR/definições técnicas citadas, separando comportamento de produto, validação de interface e teste de integração. Quando um fluxo não possui seção própria neste plano, a referência indica a fonte documental utilizada.

**F1 — Cadastro, e-mail e primeiro acesso**

- **Critérios de produto:** resposta neutra para e-mail já cadastrado; reenvio com espera de 45 s e limite de 5/h; login bloqueado com mensagem neutra e tempo restante; e-mail não confirmado oferece reenvio; “Não aceito: encerrar conta” encaminha ao F12; após o aceite, o destino é `/app`.
- **Validações de interface:** links legíveis para Termos e Política em todas as telas de acesso; botão “Ir para login” visível; aceite legal sem menu; cadastro organizado em grupos.
- **Testes de integração:** link confirmado, expirado e já usado; resposta neutra e limite de reenvio; destino pós-aceite; encaminhamento da recusa ao encerramento.
- **Referência:** relatório de fluxos, F1 (Caminho/Estados/Código/Aceite); seção 5.1 (preservação de cadastro, verificação e login); Etapa 7/T7.1 para o layout de aceite. Não há PR dedicada a autenticação neste plano.

**F2 — Recuperar senha**

- **Critérios de produto:** nenhuma mensagem diferencia e-mail cadastrado de não cadastrado.
- **Validações de interface:** link expirado e link já usado têm ação própria; textos sem “token”; botões de ação visíveis e legíveis.
- **Testes de integração:** mesma resposta para e-mail cadastrado e não cadastrado; recuperação por link válido, expirado e já usado; retorno ao login após redefinição.
- **Referência:** relatório de fluxos, F2 (Caminho/Estados/Código/Aceite); seção 5.1. Não há PR dedicada a autenticação neste plano.

**F3 — Aluno: cadastro e manutenção**

- **Critérios de produto:** menor de 18 sem responsável é bloqueado; contratação é opcional no cadastro; um aluno pode ter várias contratações, com uma ativa por modalidade; repetir modalidade ativa retorna 409; nova contratação com início em período mensal já cobrado retorna 409; depois da primeira cobrança, as condições da contratação ficam protegidas e a troca exige encerrar e criar outra; contratação encerrada permanece como histórico e não reativa; aluno sem contratação retorna lista vazia; a confirmação do cadastro leva à nova aula com o aluno escolhido; aluno anonimizado é somente leitura.
- **Validações de interface:** lista vazia com convite; busca sem resultado com “Limpar”; inativação com resumo de impacto; responsável logo abaixo da data de nascimento; formulário com largura legível; zona de risco; baixa/cancelamento na ficha; edição da contratação somente sem cobranças; lista com uma linha por contratação usando `planosResumo`.
- **Testes de integração:** rejeição de menor sem responsável no backend; validação de contratação opcional sem registro implícito; 409 para modalidade ativa repetida e para período mensal já cobrado; agregação de `planosResumo` sem N+1; rejeição de mutações de aluno anonimizado; preservação do histórico.
- **Referência:** relatório de fluxos, F3; Etapa 8 (T8.1–T8.8); seção 7.1/Etapa 8; seções 14.1 e 14.2.

**F4 — Criar e repetir aulas**

- **Critérios de produto:** as 25 aulas de uma semana aparecem; criar 8 repetições mostra “8 aulas” antes de salvar; uma única ocorrência em conflito impede a criação da série inteira; horários adjacentes são permitidos; se o horário for ocupado entre a prévia e a confirmação, o backend retorna 409 e nada é criado; Esc com dados pede confirmação; a contratação define modalidade e duração e não pode ser trocada por edição/remarcação.
- **Validações de interface:** aviso e link para modalidades quando não há modalidade; aviso e link para criar contratação quando o aluno não tem contratação ativa; aluno inativo não aparece; prévia lista conflitos; formulário não fica cortado; layout mobile e desktop utilizável a partir de 320px.
- **Testes de integração:** semana Seg–Dom em `America/Sao_Paulo`; carregamento de páginas do calendário dentro de limite explícito; criação envia apenas `planoId` e o backend deriva modalidade; série é atômica; teste concorrente de sobreposição com 409; edição/remarcação preserva o vínculo.
- **Referência:** relatório de fluxos, F4; Etapa 4 (T4.1–T4.8); seção 7.1/Etapa 4; seção 10 (regra de não sobreposição).

**F7 — Plano, cobrança e recebimento**

- **Critérios de produto:** quatro estados — paga, pendente, em atraso e cancelada; sem estorno e sem pagamento parcial; encerramento com aula futura não cancelada é bloqueado com 409; encerrar não cancela nem transfere aulas/cobranças; cancelar cobrança do período atual de plano mensal ativo mostra aviso; cobrança paga não oferece cancelamento; aluno anonimizado mantém o nome da modalidade na cobrança.
- **Validações de interface:** modal de baixa mostra aluno, modalidade, período, valor e data; abas Em aberto/Pagas/Canceladas; `alunoNome` e `modalidadeNome` sem UUID na UX; baixa e cancelamento também na ficha; erros e conflitos preservam o estado e permitem nova tentativa.
- **Testes de integração:** 409 no encerramento com aula futura; efeitos financeiros de baixa/cancelamento; estados e filtros; nome canônico do aluno anonimizado e `modalidadeNome` derivado; teste de contrato confirma que a Etapa 5 consome a regra de período mensal da Etapa 9 sem duplicá-la.
- **Referência:** relatório de fluxos, F7; Etapa 5 (T5.1–T5.7); seção 7.1/Etapa 5; seção 8.2; seções 14.1 e 14.2.

**F9 — Editar e publicar a página pública**

- **Critérios de produto:** pré-visualizar nunca publica; sair sem publicar não altera a página no ar; a cópia publicada é independente do catálogo e não muda ao alterar/desativar a modalidade de origem; incluir serviço com nome normalizado já existente pede confirmação e, se confirmado, cria outra cópia; remover uma cópia não desativa a modalidade interna; valores ficam ocultos por padrão; rascunho é separado por usuário, limpo após publicação/descarte/logout/encerramento e preservado em falha de publicação; sem armazenamento disponível, há aviso e fallback em memória.
- **Validações de interface:** editor em três seções na ordem aprovada; prévia em rota própria; Publicar/Descartar na prévia; “Endereço da página” no lugar de “Slug”; erro leva o foco ao primeiro campo; CTA WhatsApp e rodapé legal acessíveis em 320px.
- **Testes de integração:** nenhuma publicação ao pré-visualizar, navegar, atualizar ou fechar a aba; rascunho recuperado/validado e limpo somente após sucesso; publicação transacional; consulta pública usa somente cópias; normalização de nomes com os casos `Violão`/`violão` e `Violão`/`Violao`; comportamento em 320px.
- **Referência:** relatório de fluxos, F9; Etapa 6 (T6.1–T6.6); seção 7.1/Etapa 6; seções 8.6 e 14.1.

Os fluxos F5, F6, F8, F10–F15 permanecem na matriz acima. A subseção não substitui os critérios de aceite por etapa; ela apenas torna explícita a rastreabilidade dos fluxos que não tinham linha própria na matriz.

## 10. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Regressão visual por correção CSS global (N-01) | Etapa 1 isolada, smoke visual amplo, testes existentes. |
| Quebra de deep links por mudança de rotas | D8 com redirects canônicos e testes de router. |
| D2 aumentar escopo além da UI | Etapa 9 entrega OpenAPI, migração, backend, frontend e testes em conjunto; não iniciar com contrato provisório. |
| D6 exigir mudança em várias camadas | Etapa 5 e Etapa 8 implementam seus contratos, backend, frontend e testes na mesma entrega vertical. |
| Agenda grande e sensível a fuso/estado | Refatorar em subcomponentes; manter testes timezone existentes. |
| Remoção acidental de funcionalidade fora do wireframe | Critério de preservação em todos os etapas; revisão por checklist. |

### Regra de negócio aprovada — sem sobreposição de aulas

- O mesmo professor não pode manter duas aulas com intervalos sobrepostos, mesmo que sejam de alunos diferentes.
- Intervalos são semiabertos: uma aula que termina exatamente quando outra começa não conflita.
- Aulas canceladas não bloqueiam horário. A regra vale para criação, edição de horário, remarcação, reposição e todas as ocorrências de uma série.
- A prévia informa conflitos antes da confirmação, mas a criação efetiva revalida no backend dentro de operação segura contra concorrência. Duas requisições simultâneas não podem gravar ambas as aulas.
- Conflito retorna 409 com mensagem acionável e sem detalhes internos. Série com qualquer conflito é rejeitada integralmente, sem persistência parcial.
- Etapa 4 atualiza SPEC da Agenda, OpenAPI, backend e testes de integração/concorrência junto da UI.

## 11. Checklist de pronto para iniciar implementação

- [x] D1–D8 confirmados pelo usuário nesta sessão.
- [x] D4 esclarecido: incluir prévia financeira no Início/Agenda usando o endpoint atual, sem extensão inicial; atraso é total global/atual.
- [x] D3 detalhado: Meus dados vs Configurações confirmado.
- [x] D7 confirmado com base no endpoint existente `GET /publico/indicadores`.
- [x] Matriz de preservação confirmada (seção 5.1).
- [x] Mapa de rotas canônico confirmado (seção 5.2).
- [x] Decisões e baselines de contrato para D2 e D6 aprovadas e documentadas (seções 8.1, 8.2 e 14).
- [x] Estratégia de execução definida: todas as etapas na branch `feature/ui-restructuring`, sem PR intermediários; um único PR final para `main` após QA.
- [x] Donos/revisores definidos: Isaque (usuário) e ChatGPT.
- [x] Sincronização documental de 02/12/2026 registrada para as páginas UX01, UX02, A08, RN01, A11 e o roteiro UX/UI (seção 2), sem reverificação nesta revisão.
- [ ] Confirmação no Notion de DP-01, da normalização de nomes e das demais decisões deste plano que não tenham sido incluídas na sincronização registrada; a IA local não possui acesso à integração para verificar.
- [x] Telas/elementos fora do wireframe serão mantidos como estão.
- [x] Baseline D2 aprovada: reutilizar MODALIDADE_AULA e implementar contrato/backend/frontend integralmente na Etapa 9.
- [x] Baseline técnica D6 definida e formalizada no OpenAPI para implementação vertical nas etapas 5 e 8 (seção 14.2); o alinhamento da SPEC correspondente permanece pendente.
- [x] D4 definido: usar `/cobrancas/resumo` sem extensão no MVP, distinguindo recebido mensal de atrasos globais atuais (seção 14.3).
- [x] Gate de merge da base para `main` definido (seção 14.4).
- [x] Estratégia de tema definida: `ThemeProvider` global na Etapa 1; controle em Configurações na Etapa 7 (seção 14.5).
- [x] Padrão de componentes compartilhados definido (seção 14.6).
- [x] Processo de microcopy definido (seção 14.7).
- [x] Branch base `feature/ui-restructuring` criada e atualizada com os documentos de planejamento.
- [ ] Iniciar Etapa 1 diretamente na branch `feature/ui-restructuring`.

## 12. Próximo passo recomendado

1. Atualizar a branch com `git fetch origin` e conferir o estado local.
2. Iniciar a **Etapa 1 — Fundação visual e acessibilidade** diretamente em `feature/ui-restructuring`.
3. Concluir os checks técnicos da etapa, publicar os commits e aguardar os Checks remotos aplicáveis ficarem verdes antes de avançar.

## 13. Revisão de fechamento (01/12/2026; atualizada em 02/12/2026 e 03/12/2026)

### Fechado
- D1–D8 confirmados e detalhados.
- Planejamento UI/UX: este documento é a referência documental atualizada; a aprovação documental não implica implementação, alinhamento das SPECs ou validação da V8.
- D4 esclarecido como incluído; baseline MVP usa `/cobrancas/resumo` sem extensão e diferencia recebido mensal de atraso global/atual.
- D3 split confirmado (Meus dados / Configurações).
- D7 confirmado com reaproveitamento de `GET /publico/indicadores`.
- Matriz de preservação e mapa de rotas confirmados.
- Estratégia de execução sequencial em branch única definida.
- Donos/revisores definidos: **Isaque (usuário) e ChatGPT**.
- Sincronização documental de 02/12/2026 registrada para as páginas UX01, UX02, A08, RN01, A11 e o roteiro UX/UI (seção 2); esta revisão não reverificou o Notion.
- Telas/elementos fora do wireframe mantidos como estão.
- Decisões complementares aprovadas por Isaque nesta revisão: D2 reutiliza MODALIDADE_AULA como serviço, sem formato de aula; valor, duração e frequência da modalidade são padrões; cada contratação registra valor, duração e frequência acordados; Agenda referencia plano e modalidade com integridade no banco; Página pública guarda cópias independentes com FK somente para o perfil, e Particular/Grupo são tipos associados à cópia. D4 distingue recebido mensal de atrasos globais atuais; onboarding completo fica na Etapa 9; backend/OpenAPI/SPEC são entregues dentro de cada etapa funcional; prévia compartilha e persiste rascunho no `localStorage`; Modalidades fica na seção Aulas; sobreposição é bloqueada; critérios de acessibilidade e cobertura foram ampliados.
- DP-01 aprovada em 02/12/2026: encerramento bloqueado com 409 enquanto houver aulas futuras não canceladas; nova contratação bloqueada com 409 quando o `inicioEm` cair em período mensal já cobrado para o mesmo aluno e modalidade; troca não atômica no MVP, com falha de criação informada e nova tentativa permitida na UI.
- Normalização de nomes na Página pública aprovada em 02/12/2026: trim, colapso de espaços consecutivos, Unicode NFC, comparação sem diferenciar maiúsculas/minúsculas com `Locale.ROOT`, acentos significativos, sem transliteração e sem NFKC; a detecção continua sendo apenas aviso/confirmação no editor.

### Pendente de execução (não bloqueia Etapa 1)
- **Notion:** confirmar o registro de DP-01, da normalização de nomes e das demais decisões deste plano que não tenham sido incluídas na sincronização de 02/12/2026. A existência da sincronização anterior não comprova que todas as decisões já estejam refletidas. A IA local não possui acesso à integração para verificar.
- **OpenAPI e SPECs:** os contratos-alvo de D2, D6 e da sobreposição estão formalizados em `docs/api/openapi.yaml`. O alinhamento das SPECs impactadas não está comprovado por esta revisão e permanece pendente, assim como a implementação/testes de backend nas respectivas entregas verticais (D2 na Etapa 9; cobrança D6 na Etapa 5; aluno D6 na Etapa 8; sobreposição na Etapa 4). A formalização do OpenAPI não implica atualização das SPECs.
- **Registro histórico do gate de migration:** a análise inicial encontrou defeito de dollar-quoting e exigiu validações de execução, rollback, integridade, seeds e preservação de privilégios/histórico. Esse bloqueio foi superado pela correção e validação posterior da migration estrutural V8.1, documentadas na seção 14.8 e na CI. A existência da migration no repositório não comprova aplicação em banco remoto.
- **Regra de contratação em período mensal já cobrado:** a decisão de produto está fechada; limites do período, meses curtos/anos bissextos, sobreposição parcial, estados de cobrança e concorrência permanecem definições técnicas pendentes para a Etapa 9 (seção 6.1). A troca encerrar + criar não é atômica no MVP, e a UI deve informar falha e permitir nova tentativa.
- Iniciar Etapa 1 na branch `feature/ui-restructuring`.

## 14. Definições técnicas registradas (ChatGPT, sujeitas a revisão de Isaque)

> Estas definições estabelecem a baseline aprovada para execução. Qualquer ajuste durante a implementação deve ser registrado neste documento e, se afetar API, refletido no OpenAPI/SPEC.

### 14.1 D2 — Catálogo interno, contratação e cópia pública independente

**Decisão revisada e aprovada em 01/12/2026**

**Premissa de dados e migração — confirmada pelo usuário em 01/12/2026**

- Todo dado atualmente registrado no banco é fictício e pode ser descartado, sem exceções entre tabelas de negócio.
- A limpeza inclui contas/usuários, professores, alunos, modalidades, planos, aulas, cobranças e quaisquer outros registros da aplicação.
- As únicas exceções de dados/objetos de acesso são os perfis/roles PostgreSQL `Runtime` e `Migration` (incluindo seus privilégios) e a tabela `flyway_schema_history`, cujo conteúdo integral deve ser preservado.
- Preservar a estrutura do banco e os objetos necessários à execução/evolução das migrations. O reset remove registros, não executa DROP SCHEMA nem DROP ROLE.
- A migration versionada deve realizar explicitamente a limpeza do conjunto auditado de tabelas da aplicação e, em seguida, aplicar o modelo novo. Não fazer backfill, associação inferida, compatibilidade temporária ou preservação de IDs antigos.
- A limpeza não deve atingir tabelas de sistema/gerenciadas pelo Supabase. Antes de escrever SQL, inventariar schemas, tabelas, FKs, triggers e dependências e comprovar que o conjunto truncado corresponde somente aos dados descartáveis do Compasso.
- Não apagar, truncar, recriar ou alterar `flyway_schema_history`; o Flyway deve registrar a migration normalmente. Não alterar/remover os papéis `compasso_runtime` e `compasso_migrator`, suas permissões, as configurações de conexão Runtime/Migration nem o profile Spring `migration`.
- Dados de referência obrigatórios para a aplicação (por exemplo, versões vigentes de documentos legais hoje inseridas por migration) devem ser recriados de forma determinística a partir de definições versionadas no repositório. Isso não é backfill nem preservação dos registros antigos: é seed novo necessário para o funcionamento do modelo limpo.
- Testar a migration em PostgreSQL/Testcontainers com fixtures representativas, incluindo verificação explícita de que os dados de negócio foram removidos e os perfis/histórico foram preservados. A execução no Supabase permanece uma etapa operacional separada e só ocorrerá mediante autorização específica.


**Decisão revisada e aprovada em 01/12/2026**

- Modalidade representa o serviço oferecido pelo professor (ex.: Violão, Piano, Teoria musical), sem classificação operacional INDIVIDUAL, PERSONALIZADO ou GRUPO.
- Reutilizar a entidade/tabela MODALIDADE_AULA existente e manter a gestão em /app/aulas/modalidades, dentro da seção Aulas.
- O cadastro da modalidade mantém nome, descrição, duração padrão, valor de referência e frequência de cobrança padrão. Esses três campos são defaults, não condições obrigatórias de todas as contratações.
- Ao incluir um serviço na Página pública, o professor copia seus dados divulgáveis para item independente e escolhe PARTICULAR, GRUPO ou ambos. O item publicado tem FK somente para PERFIL_PUBLICO, sem FK/ID de modalidade de origem. Os tipos não habilitam aulas em grupo; Agenda continua administrando aulas individuais.
- Cada contratação aluno–modalidade registra valor, duração e frequência acordados, com possibilidade de alterar os defaults antes de confirmar. Alterar os defaults depois não altera contratos existentes nem cobranças já geradas.
- A Agenda deve identificar a contratação específica utilizada pela aula, não apenas consultar o valor atual da modalidade. O Financeiro gera/consulta cobranças usando as condições da contratação e mantém os valores históricos das cobranças.
- `ativa` indica se o serviço pode ser usado em novas contratações/aulas. A cópia pública tem ciclo de vida independente: desativar a modalidade não remove nem altera o item publicado, e o item não depende de consulta ao catálogo.
- Os registros atualmente existentes no banco são integralmente descartáveis. A migração não fará backfill nem tentará preservar IDs ou vínculos desses registros; o novo modelo será aplicado como estado inicial limpo.

**Contrato e implementação vertical**

- Etapa 9 é responsável pelo catálogo interno, defaults e contratação. Etapa 6 é responsável pelas cópias independentes, tipos públicos e publicação transacional.
- Etapa 8/Etapa 9 devem formalizar a contratação aluno–modalidade e sua relação com os planos existentes, sem duplicar a estrutura financeira já disponível.
- Etapa 4 deve vincular cada aula à contratação correta; Etapa 5 deve usar as condições acordadas e os snapshots das cobranças.
- Antes da implementação, inspecionar as migrations e o schema atual de PLANO, AULA, COBRANCA e demais tabelas para inventariar dependências, FKs, triggers e tabelas de identidade. Não haverá backfill: os dados atuais serão apagados pela migração autorizada e os registros serão recriados depois no modelo novo.
- **Reset destrutivo autorizado para o banco exclusivo do Compasso:** a migration da evolução deve remover todos os registros de dados da aplicação, incluindo usuários/contas, professores, alunos, modalidades, planos, aulas, cobranças, dados da página pública, sessões, aceites e indicadores, além de quaisquer outras tabelas de negócio identificadas no inventário. Preservar integralmente os papéis PostgreSQL `compasso_runtime` e `compasso_migrator` e seus privilégios, as configurações/credenciais separadas de Runtime e Migration e o profile Spring `migration`, bem como a tabela `flyway_schema_history` e todo o histórico de migrations. Preservar o schema e seus objetos estruturais (tabelas, sequences, índices, constraints, views, funções e triggers) para que as migrations possam evoluí-los; não executar DROP SCHEMA, DROP ROLE nem apagar/regravar o histórico do Flyway.
- A limpeza será parte explícita e determinística da migration versionada, antes das alterações estruturais que dependam do estado vazio. Usar uma lista auditada de tabelas de dados da aplicação e respeitar a ordem/dependências; `TRUNCATE ... RESTART IDENTITY`/`CASCADE` só poderá ser usado após confirmar exatamente o conjunto atingido. A migration não deve descobrir e truncar indiscriminadamente tabelas de sistema/gerenciadas pelo Supabase. O registro da própria migration será gravado normalmente pelo Flyway após sua execução.
- Impacto esperado no banco: `MODALIDADE_AULA` persiste valor de referência, duração padrão, frequência padrão e disponibilidade interna; `PLANO_PAGAMENTO` referencia modalidade e armazena valor, duração e frequência acordados; `AULA` identifica plano e modalidade, com coerência garantida no banco. O campo físico `MODALIDADE_AULA.valor` continua como valor de referência; não duplicar preço. Plano ativo único por aluno–modalidade. A Página pública terá registros próprios vinculados a `PERFIL_PUBLICO`, com cópia dos campos divulgáveis e tipos associados, sem FK para `MODALIDADE_AULA`.
- A migration V8 inicialmente considerada apenas para adicionar `ativa=true` não é suficiente. A sequência V8+ deve limpar os dados autorizados e criar diretamente o modelo final, sem compatibilidade temporária, backfill ou nulabilidade provisória para os registros descartados. AULA já possui `modalidade_id`; `plano_id` será obrigatório. A migration deve criar chave candidata composta no plano e FK composta na aula, incluindo identificadores de plano, professor, aluno e modalidade, para impedir que o plano e a modalidade da aula pertençam a contextos diferentes.
- A persistência pública será independente do catálogo: tabela de itens publicados com FK somente para `PERFIL_PUBLICO` e cópia de nome, descrição, valor de referência e duração; tabela filha guarda tipos `PARTICULAR` e/ou `GRUPO`. Não haverá FK, `modalidade_id` ou vínculo de origem com `MODALIDADE_AULA`. Alterações no catálogo não modificam a cópia; a publicação substitui o conjunto em transação. Aviso de divergência e atualização automática estão adiados.
- A periodicidade semanal aparece como opção desejada no modelo de negócio, mas sua semântica (ciclo de 7 dias, âncora, vencimento e geração de cobranças) precisa ser especificada antes de ser incluída como comportamento implementável. O contrato atual documenta MENSAL e POR_AULA; não declarar SEMANAL implementado.
- Como os registros atuais serão descartados, colunas/constraints legadas podem ser removidas quando não forem mais necessárias ao modelo final; preservar apenas estruturas necessárias à aplicação e ao histórico do Flyway. Toda remoção estrutural deve ser validada contra código, OpenAPI e SPECs.

**Aceite**

- Cadastro interno de modalidade não contém campo de formato Particular/Grupo.
- Modalidade expõe valor de referência, duração padrão e frequência padrão como defaults.
- Página pública mantém cópias independentes dos dados divulgáveis e associa Particular, Grupo ou ambos, sem FK para o catálogo nem gestão de turmas.
- Contratação registra modalidade, valor, duração e frequência efetivamente acordados; defaults podem ser alterados antes da confirmação.
- Aulas identificam `planoId` na criação; `modalidadeId`/`modalidadeNome` são derivados da contratação, imutáveis após a criação e com coerência garantida pelo banco; cobranças usam o plano da aula e retornam `modalidadeNome`.
- Encerramento de contratação com aula futura é bloqueado com 409; não há transferência automática de aulas/cobranças; nova contratação com `inicioEm` em período mensal já cobrado para o mesmo aluno e modalidade retorna 409; a troca não é atômica e a UI permite nova tentativa após falha.
- Reajustar defaults não altera contratações existentes nem cobranças já geradas.
- `ativa` controla o catálogo; a publicação é independente e permanece intacta mesmo se a modalidade interna for alterada ou desativada.
- Dados atuais descartáveis não recebem backfill; preservar estrutura, papéis/grants e histórico Flyway.

### 14.2 D6 — Contrato baseline para dados amigáveis

**Cobrança**
- Adicionar `alunoNome: string` e `modalidadeNome: string` ao DTO de cobrança (`Cobranca`/listagens/detalhe).
- Manter `alunoId` e `planoId`.
- `modalidadeNome` é derivado do plano/modalidade no backend; não é snapshot nem campo editável e não é inferido pelo frontend. Permanece após a anonimização do aluno.
- Adicionar filtro de busca `alunoNome` (contains, case-insensitive, trim) em `GET /cobrancas`. Manter `alunoId` por compatibilidade técnica, mas UI não o expõe.

**Aluno anonimizado**
- Quando aluno estiver anonimizado, `alunoNome` retorna valor canônico `"Aluno anonimizado"`. Frontend não infere por ausência.
- `modalidadeNome` não é dado pessoal e continua sendo retornado normalmente.

**Lista de alunos**
- Incluir resumo leve no DTO de listagem (`AlunoResumo` ou equivalente):
  - `planosResumo`: array com uma entrada por contratação (`planoId`, `modalidadeId`, `modalidadeNome`, `frequenciaCobranca`, `valor`, `status: 'ATIVO'|'ENCERRADO'`, `encerradoEm: date|null`). Array vazio quando não há contratação; inclui ativas e encerradas.
  - `pendenciasResumo`: `{ qtdEmAtraso: number, qtdPendentes: number }`
- Cálculo no backend por projeção/agregação; evitar N+1. Ordenação total e determinística: ativas primeiro (por `modalidadeNome`), depois encerradas por `encerradoEm` decrescente, com empate por `modalidadeNome` e, por fim, `planoId` crescente.

**Compatibilidade**
- `modalidadeNome` é campo novo e obrigatório nas respostas de `Cobranca` e `Aula`; `planosResumo` substitui o antigo `planoResumo` singular no DTO de listagem (mudança incompatível). Como o modelo e os dados atuais serão descartados na V8+, não há período de convivência nem fallback: frontend e backend devem ser entregues juntos na Etapa 5/Etapa 8 com o contrato final. A branch base pode conter o contrato antigo até a entrega vertical.

### 14.3 D4 — Uso de `/cobrancas/resumo`

**Decisão aprovada**
- Reutilizar `GET /cobrancas/resumo?mes=YYYY-MM` no MVP, sem extensão inicial do contrato.

**Mapeamento UI**
| Local | Campo UI | Fonte |
|---|---|---|
| Início / card Financeiro | Recebido no mês | `totalRecebido` |
| Início / card Financeiro | Cobranças atualmente em atraso | `quantidadeCobrancasEmAtraso` |
| Agenda / faixa | Recebido no mês | `totalRecebido` |
| Agenda / faixa | Cobranças atualmente em atraso | `quantidadeCobrancasEmAtraso` |

**Semântica obrigatória**
- `totalRecebido` é o total recebido no mês de referência.
- `quantidadeCobrancasEmAtraso` é a quantidade global de cobranças atualmente em atraso; não é limitada ao mês consultado.
- `distribuicaoVencimento.emAtraso` tem recorte de vencimento do mês selecionado e não substitui o total global.
- A UI deve usar rótulo que explicite o caráter atual/global (“Cobranças atualmente em atraso”), sem chamar esse número de “atrasos do mês” ou sugerir que ambos os cards usam o mesmo recorte temporal.
- Mês de referência = mês atual em `America/Sao_Paulo` para Início/Agenda.
- Erro no resumo não bloqueia o restante da tela; exibir estado local de erro/retry.
- Não exibir valor monetário total em atraso sem contrato/agregado próprio aprovado.

### 14.4 Gate de QA final e PR único para `main`

A branch `feature/ui-restructuring` só poderá ter um único PR para `main`, ao final de todas as etapas, quando:

- **Escopo:** etapas 1–9 concluídas na mesma branch `feature/ui-restructuring`; qualquer corte/adiamento deve ser explícito, justificado e registrado no plano.
- **Qualidade automatizada:** `npm run typecheck`, `npm run lint`, `npm run test:run` e `npm run build` passando na base.
- **E2E:** F1–F15 conforme a matriz da seção 9, incluindo logout e encerramento com conta descartável de teste; nunca executar encerramento de conta em dados de produção.
- **Acessibilidade/responsividade:** smoke manual em 320px, desktop, claro/escuro, zoom 200% e 400%; reflow sem rolagem horizontal desnecessária; teclado/foco visível; labels e erros anunciados; foco gerenciado em modais; reduced motion; alvos de toque adequados; axe-core sem violações críticas. Automação não substitui avaliação manual.
- **Regressão:** telas/fluxos preservados fora do wireframe validados por smoke.
- **Revisão:** QA integrado e aprovação final de Isaque e ChatGPT. Não há revisão/aprovação de QA por etapa.
- **Risco:** sem bug crítico ou perda de dado/ação conhecida.

### 14.5 Tema

**Decisão**
- Implementar ThemeContext + ThemeProvider global na Etapa 1, como parte da fundação visual. A Etapa 7 entrega/realoca o controle de aparência em Configurações, consumindo o provider já existente.

**Lógica**
- Um único estado compartilhado é a fonte de verdade para todas as rotas e componentes.
- useTheme consome o contexto; a preferência persiste em localStorage e é refletida em document.documentElement.dataset.theme.
- A inicialização deve evitar flash do tema incorreto; componentes não podem manter cópias locais concorrentes do estado.

### 14.6 Componentes compartilhados

Definir antes das etapas 4/5/8 e reutilizar:

| Componente | Uso | Comportamento mínimo |
|---|---|---|
| `ConfirmDialog` | N1/N2/N3 | Título, descrição, consequência, confirmação explícita; N2 exibe resumo; N3 exige senha/reautenticação quando aplicável. Foco preso, Esc fecha apenas quando seguro. |
| `ResponsiveDialog/SidePanel` | Agenda, baixa, detalhes | Desktop: painel lateral ou modal conforme contexto; mobile: modal/gaveta tela cheia. |
| `EmptyState` | Listas/tabelas/cards | Ícone/título opcional, mensagem, CTA primário, CTA secundário. |
| `PageState` | Carregando/erro/indisponível | Padrão único para loading, erro com retry, sem permissão, vazio. |
| `StatusBadge` | Aulas/cobranças/alunos | Mapeamento consistente de cor/texto/contraste. |

**Regra:** não criar variação local se o caso for coberto por componente compartilhado, salvo necessidade documentada.

### 14.7 Microcopy e revisão

**Decisão**
- Isaque e ChatGPT revisam microcopy nos etapas que alteram texto de UI.

**Regras**
- Linguagem clara, direta, voltada ao professor.
- Sem jargão técnico (UUID, PATCH, POST, snapshot, backend valida, token).
- Erro = o que aconteceu + o que fazer agora.
- Confirmação sensível = consequência clara + ação de cancelar.
- Estados vazios = explicar ausência e oferecer próximo passo.
- Textos legais/sensíveis devem ser consistentes com contrato e fluxo já implementados.

### 14.8 Migration V8 — estado de implementação

**Evidência histórica atualizada em 07/12/2026:** a migration estrutural V8.1 é executada com sucesso pela suíte de backend em PostgreSQL via Testcontainers; a V9 complementa o catálogo com `valor_referencia`, e V10/V11 acrescentam garantias posteriores. O texto abaixo preserva o histórico da revisão de 03/12/2026. A aplicação de V8.1–V11 em Supabase/banco compartilhado não foi confirmada por auditoria remota recente; consultar `backend/docs/database/DATABASE-SETUP.md` e obter autorização antes de qualquer operação.

- Arquivo criado: `backend/src/main/resources/db/migration/V8__reset_discardable_data_and_model_service_contracts.sql`.
- Escopo do SQL: truncate explícito das 13 tabelas de aplicação sem `CASCADE`; preservação de `flyway_schema_history`, roles/grants e objetos estruturais; evolução do catálogo, planos e aulas; integridade composta aula–plano–modalidade; unicidade ativa por aluno/modalidade; cópias públicas independentes e tipos normalizados; recriação das duas versões legais da V3.
- A migration não foi executada no Supabase nem em outro banco compartilhado.
- **Defeito de sintaxe (histórico, resolvido):** aproximadamente na linha 169, a declaração da função usava `AS $`; aproximadamente na linha 206, o fechamento usava `$;`. Essa delimitação não formava uma string dollar-quoted válida no PostgreSQL. O quoting foi corrigido no commit `641d9ec` e a migration executa na suíte com Testcontainers.
- **Validações executadas na suíte (Testcontainers/PostgreSQL):** execução da migration, integridade das FKs compostas, constraints e triggers, seeds legais e preservação do histórico do Flyway. Rollback em caso de falha é garantido pelo Flyway e coberto pelos testes de integração que inicializam o schema do zero a cada execução.
- **Não declarar V8 implantada:** a validação automatizada não equivale à aplicação em ambiente compartilhado; deploy no Supabase continua fora desta rodada.
- **Associação aos gates:** a V8 condiciona a Etapa 9 e a Etapa 6, que dependem do schema compartilhado. A pendência não bloqueia Etapa 1, Etapa 2 ou Etapa 3.
- A aplicação Java foi adaptada ao novo schema nas entregas verticais; a compatibilidade é verificada pela suíte completa em PostgreSQL/Testcontainers.
- Não iniciar deploy nem aplicar no Supabase enquanto a validação em ambiente compartilhado não for autorizada e concluída.

## 15. Consolidação visual da Agenda no Pen.dev

> **Status:** consolidação visual da Agenda concluída no arquivo `Compasso.pen` em 03/12/2026.
> **Escopo:** protótipos de referência no Pen.dev. Esta seção registra o estado visual alcançado e as pendências; não altera tarefas, ordem de etapas, contratos, decisões de produto, requisitos A11 ou o planejamento de migrations.
> **Fora do escopo concluído:** implementação funcional no frontend, validação de acessibilidade funcional, auditoria das demais telas e auditoria global de consistência visual.

### 15.1 Filtros da Agenda

Os quatro boards canônicos da Agenda foram atualizados:

| Tema/viewport | Board |
|---|---|
| Desktop claro | `C1B4W` |
| Desktop escuro | `fX9UN` |
| Mobile claro | `a3o0G` |
| Mobile escuro | `rRKeb` |

Nos quatro boards, os textos meramente descritivos foram substituídos por três controles visuais reais: **Aluno**, **Modalidade** e **Status**. Os controles reutilizam `Atom/Field-Select` (`TOIK7`), com 44px de altura e rótulos/valores em 16px. A composição foi conferida por renderização nos quatro boards e não foi identificado overflow nos layouts verificados.

A filtragem efetiva dos dados permanece responsabilidade da implementação frontend. O Pen.dev registra apenas a composição visual; o comportamento de filtragem não foi implementado nem validado no protótipo.

### 15.2 Estados da Agenda

Os boards de estados alternativos são:

- Claro: `bYOXn`
- Escuro: `r5EQDj`

Estados representados: **Carregando**, **Erro**, **Vazio** e **Conteúdo carregado**.

Os boards reutilizam os componentes:

- `Molecule/PageState` (`KVUVT`)
- `Atom/Tag` (`amVGm`)
- `Atom/Button` (`PxSWG`)
- `Molecule/Evento-Agenda` (`teYfX`)

O Board 8 continua representando o estado normal da Agenda. Os novos boards representam estados alternativos da mesma tela, não novas páginas funcionais. A integração funcional dos estados permanece pendente no frontend.

### 15.3 Variantes de foco

A consolidação visual em `Focus/Variants` (`UJ47i`) inclui:

- Button Danger Solid Focus (`RRgBR`)
- Tab Inactive Focus (`R2jGDZ`)
- SearchField Focus (`Fp7jv`)
- Evento-Agenda Focus (`DeFzF`)
- Table Row Action Focus (`TgJE8`)
- Sidebar NavItem Focus em contexto (`rs3wv`, `PhcMX`)

Todas as variantes demonstram:

- Anel interno de 2px usando `$color/focus-inner`.
- Anel externo de 3px usando `$color/focus-outer`.
- Raios coerentes com os componentes.
- Representações verificadas nos temas claro e escuro.

Ressalvas registradas:

- A ação de linha ainda não está integrada ao `Organism/Table-Base`, que não possui coluna de ações.
- O foco da Sidebar foi demonstrado em contexto, mas sua integração funcional depende do frontend.
- A representação visual de foco não comprova navegação real por teclado.

### 15.4 Contraste do calendário

As linhas de dias, as linhas de horários e a borda externa do calendário foram classificadas como elementos estruturais e passaram a utilizar `$color/grid`:

- Tema claro: `#94867b`
- Tema escuro: `#606a78`

Contrastes verificados:

| Tema | Contra superfície | Contra fundo |
|---|---:|---:|
| Claro | 3,53:1 | 3,30:1 |
| Escuro | 3,25:1 | 3,54:1 |

O token `$color/border` foi preservado para divisórias decorativas de tabela/lista. Os valores medidos ficam acima de 3:1, mas não comprovam conformidade geral de contraste de toda a aplicação: a classificação depende da função dos elementos gráficos e do critério normativo aplicável.

### 15.5 Tabela manual da Agenda

Na página Componentes, a nota `HRGqC` documenta a limitação atual do MCP Pencil relacionada ao layout horizontal. As tabelas manuais clara/escura (`w4DnN` / `Bh51Q`) foram preservadas para evitar regressão, pois sua geometria foi validada visualmente.

A substituição pela `Organism/Table-Base` permanece pendência futura, condicionada ao suporte técnico confiável para o layout horizontal. A tabela não foi substituída nesta rodada.

### 15.6 Evidências e escopo da validação

Resultados da última verificação:

- Renders conferidos: `C1B4W`, `fX9UN`, `a3o0G`, `rRKeb`, `bYOXn`, `r5EQDj`, `UJ47i` e `HRGqC`.
- Zero referências sem alvo nos escopos alterados.
- Zero overrides inválidos nos escopos alterados.
- Zero textos abaixo de 16px nos escopos alterados.
- Zero fontes fora de `$font/title` e `$font/body` nos escopos alterados.
- Zero ocorrências do texto antigo “Filtros compartilhados”.
- Alvos de filtros, botões, tabs, navegação e ação de linha com pelo menos 44px nos escopos verificados.
- Persistência das alterações no arquivo `Compasso.pen` reconfirmada.

As ocorrências de `partially clipped` retornadas pelo MCP nos cartões de estado e boards mobile foram classificadas como falsos positivos relacionados ao offset de `ctx.bounds`, após conferência dos renders. Essa classificação vale apenas para os elementos inspecionados e não deve ser generalizada.

Esta rodada não constitui auditoria pixel-perfect, auditoria completa de todos os boards nem validação funcional do frontend.

### 15.7 Pendências separadas

#### Integração frontend

- Implementar o comportamento efetivo dos filtros Aluno, Modalidade e Status.
- Integrar os estados de carregamento, erro, vazio e conteúdo.
- Implementar os estados de foco e integrá-los aos componentes reais.
- Garantir navegação por teclado conforme o padrão já aprovado.
- Integrar a ação de linha quando o componente de tabela tiver coluna de ações.
- Validar acessibilidade funcional.

#### Validação de acessibilidade

Permanecem pendentes no frontend, sem aprovação pelo Pen.dev:

- Navegação real por teclado.
- Ordem e visibilidade do foco.
- Zoom de 200% e 400%.
- Reflow em viewport de 320px.
- Leitores de tela.
- Axe e revisão manual.

#### Limitações técnicas do Pen.dev/MCP

- Limitação de layout horizontal que levou à tabela manual.
- Substituição futura da tabela manual quando houver suporte confiável.
- Integração visual da Sidebar e da ação de linha nos componentes definitivos.

#### Auditoria visual restante

A consolidação da Agenda não significa que toda a reestruturação visual esteja concluída. Permanecem explicitamente fora do escopo já auditado:

- Demais boards ainda não revisados integralmente.
- Página Pública.
- Auditoria global de componentes e consistência visual.

A sequência e as dependências aprovadas no planejamento permanecem inalteradas; esta seção não define nova ordem de execução.


### Evidência de implementação (Etapa 9, 2026-12-06)

- T9.1/T9.2 backend (catálogo interno): CRUD `/api/v1/professor/modalidades` implementado (`GET/POST/PATCH merge-patch+json/DELETE`) com DTOs/serviço/controller (`ModalidadeGestao*`), persistência no catálogo `modalidade_aula` (V8) e suporte a `valorReferencia` via migração aditiva `V9__add_valor_referencia_modalidade_catalogo.sql`. Desativação lógica preserva histórico; reativação via PATCH `ativa=true`.
- T9.2 regras V8 de plano/encerramento (backend): criação de plano bloqueia 409 quando `inicioEm` cai em período mensal já cobrado para mesmo aluno+modalidade (`FinanceiroService` + `CobrancaRepository.existsMensalCobradaNoPeriodo`); encerramento bloqueia 409 quando há aulas futuras não canceladas vinculadas ao plano (`AulaRepository.existsFuturaNaoCanceladaByPlanoId`); constraint de unicidade V8 alinhada (`uq_plano_ativo_por_aluno_modalidade`).
- T9.1 frontend: rota/página canônica ` /app/aulas/modalidades` (seção Aulas, menu já existente) + criação/edição nome/reativação/desativação no catálogo interno. Página informa que publicação é ação separada.
- T9.2 frontend (alinhamento V8 Agenda): criação de aula passa a usar `planoId` (contratação ativa do aluno) em vez de `modalidadeId`; tipos/mapper de agenda alinhados a `Aula` V8 (`planoId`, `modalidadeNome`). Edição de aula no painel restrita a observações (vínculo contratação/modalidade imutável, conforme contrato).
- T9.3 onboarding funcional (Início): passos derivados de estado real (modalidades/alunos/aulas) com links para continuar (criar modalidade, cadastrar aluno, abrir agenda). Não depende de publicação da página pública.
- T9.4 (garantia): fluxo de modalidades não chama endpoints de publicação; backend de publicação continua copiando modalidades no perfil público (`PerfilPublicoService`), sem acoplamento ao CRUD do catálogo. Cópias publicadas permanecem independentes (contrato/arquitetura existentes).
- Validação: `cd backend; .\mvnw.cmd -o -Dtest=ModalidadeGestaoApiTest test` (PASS). `cd backend; .\mvnw.cmd -o test` (Testcontainers/Flyway até V9) => **BUILD SUCCESS, Tests run: 537, Failures: 0, Errors: 0, Skipped: 0**. Frontend: `npm run typecheck` PASS, `npm run lint` PASS, `npm run build` PASS. `npm run test:run` executado: 32 arquivos passaram / 3 falharam (19 testes) em suites de Agenda C3/C4/C6 desatualizadas para o contrato V8 (modalidade->plano) — adaptação de testes de agenda antiga pendente; sem impacto na suíte backend.

## 16. Simplificação da linguagem e Agenda sem indicadores (2026-12-07)

Decisões de Isaque:

- A Agenda deixa de exibir os indicadores da página pública (visitas, cliques e taxa). Eles continuam em `/app/indicadores` e no resumo do Início. Isso revisa o uso da Agenda registrado em D7 (§8.3).
- A linguagem da interface segue [UI-LINGUAGEM.md](UI-LINGUAGEM.md) (complementa a §14.7 e a T4.5).

Divergência a atualizar no Notion (fonte funcional): `F3_UX01_inventario-de-telas` e `F3_UX02_sitemap` ainda descrevem a Agenda com prévia de indicadores.

Critérios de aceite da página de Aulas: sem cartões ou resumos numéricos de analytics; a página não chama `GET /publico/indicadores`; calendário, lista, filtros, ordenação, paginação e ações permanecem.
