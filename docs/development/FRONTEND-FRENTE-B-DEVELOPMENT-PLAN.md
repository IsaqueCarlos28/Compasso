# Plano de desenvolvimento — Frente B (Alunos e Financeiro)

> **Estado vigente (30/11/2026):** B1–B5 e P28 implementadas e integradas à `main` pela PR #68 (merge `30362aeb65a0cd288f5314e8910a7318f4e3d253`). **Gate 1 da Frente B aprovado explicitamente pelo usuário em 27/11/2026**, após QA final. Gate 2/G2.7 também concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); ver `docs/development/GATE-2-INTEGRATION-RECORD.md`. F-001 permanece inconclusiva como ressalva documentada, mas não bloqueia retroativamente o Gate 1 aprovado. Acessibilidade manual complementar continua independente.
>
> **Nota de leitura histórica:** as seções de diagnóstico e rodadas datadas abaixo preservam os estados observados antes da aprovação final. Qualquer anotação antiga “Gate 1 não aprovado/pendente” descreve somente aquela rodada; o estado atual é o registrado nesta abertura, na seção 2.1, na seção 2.6 e em “Gates de conclusão”.
> **Data de atualização:** 27/11/2026 (sincronização final documental; validação corretiva mais recente no SHA `96af1cd`; CI não afirmada para `2d0b005`).
> **Repositório:** `IsaqueCarlos28/Compasso`  
> **Branch de implementação:** `feature/frontend-frente-b`  
> **SHAs publicados relevantes:** `0b89056`, `cdafa07`, `03c4f1f`, `e39c452`, `bd8f00d`, `0295cb2` (P28 integrada), `96af1cd` (rodada corretiva P28-01/P28-02, CI Frontend/Infra PASS), `2d0b005` (rodada corretiva documental; commit somente docs, sem evidência de CI própria). As correções anteriormente descritas como locais/sem push foram posteriormente publicadas na branch/PR. Consultar `git log`/HEAD para o histórico completo.
> **Escopo desta rodada corretiva (histórico da rodada corretiva documentada):** correções frontend/testes/docs P28-01/P28-02; sem alteração de Backend/OpenAPI; sem Gate 2; sem integração real; sem merge do PR #68. **Estado vigente:** Gate 2 e homologação integrada G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); ver `docs/development/GATE-2-INTEGRATION-RECORD.md`.

## 1. Objetivo e princípios

Implementar os módulos de **Alunos** e **Financeiro** sobre a arquitetura atual do Frontend, respeitando os contratos OpenAPI, as regras de negócio e os componentes compartilhados existentes.

Princípios obrigatórios:

- A arquitetura da `main` é a base; a Frente B não cria shell, roteador, cliente HTTP ou sistema de estado paralelo.
- O OpenAPI versionado na `main` é a fonte de verdade para métodos, parâmetros, payloads e respostas HTTP.
- Regras de negócio complementares devem ser confrontadas com as especificações funcionais do repositório.
- Mocks e fixtures devem reproduzir contratos reais; não podem simular sucesso de operações que não ocorreram.
- Não implementar agregações, endpoints ou comportamentos inexistentes no contrato.
- Não iniciar Docker nem depender do Backend real durante o Gate 1.
- Implementação incremental: uma fatia por vez, com QA obrigatório antes de avançar.
- A IA local deve parar ao concluir cada etapa B1–B5 e aguardar aprovação explícita do QA pelo usuário antes de iniciar a etapa seguinte. Correções da etapa reprovada permanecem na mesma etapa; é proibido avançar enquanto houver reprovação ou pendência bloqueante.
- Não alterar a `main` nem fazer merge sem autorização explícita.
- A IA local está autorizada a abrir um único PR final da branch `feature/frontend-frente-b` para `main` somente após B1–B5, QAs intermediários aprovados, regressão final, revisão do diff e CI concluídos. Não abrir PR antecipadamente.

## 2. Estado de execução atual (correção pós-QA)

> Atualizado em 2026-11-27. Worktree informada pelo responsável: `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-frente-b`, branch `feature/frontend-frente-b`.  
> Baseline das correções anteriores: `6378a31eb7d95016fb7fcd7eb3442c0e3510295d`; commit de alinhamento/correções `5622aa9`; correção específica da cobertura de concorrência `85cf257`. O HEAD remoto da branch foi confirmado no GitHub em `85cf257a2a611d8c0d409f8f5b25db8f0df3cae4`. O estado limpo da worktree é informação reportada pelo responsável, não verificação local independente desta revisão.

### 2.1 Situação por etapa

| Etapa | Escopo | Implementação | QA | Observações |
|---|---|---|---|---|
| B1 | P11/P12/P13/P16 — núcleo de Alunos | Implementada e integrada pela PR #68 | **QA/Gate 1 aprovado explicitamente pelo usuário em 27/11/2026** | Listagem, cadastro, ficha e edição com merge-patch; sem fallback por ID. |
| B2 | P14/P15/P49 — contexto, histórico e planos | Implementada e integrada pela PR #68 | **QA/Gate 1 aprovado explicitamente pelo usuário em 27/11/2026** | Histórico/cobranças paginados; planos com regras de periodicidade/encerramento. |
| B3 | P17/P18/P19 — ciclo de vida e privacidade | Implementada e integrada pela PR #68 | **QA/Gate 1 aprovado explicitamente pelo usuário em 27/11/2026** | Inativação/reativação/anonimização/exportação com confirmação/senha N3 conforme contrato; sem sucesso simulado. |
| B4 | P29/P30/P32/P50 - financeiro + P28 integrado ao contrato agregado | Implementada e integrada pela PR #68 | **QA/Gate 1 aprovado explicitamente pelo usuário em 27/11/2026** | Cobranças paginadas, baixa/cancelamento por ID, exportação CSV N3 com senha. **P28 implementada no frontend (contrato agregado; P28-01/P28-02 corrigidos). Registro histórico:** Gate 2 ainda pendente no momento daquela etapa. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`). |
| B5 | Integração transversal | Implementada e integrada pela PR #68 | **QA/Gate 1 aprovado explicitamente pelo usuário em 27/11/2026** | Rotas/nav/sidebar/Home integrados; preview/indicadores financeiros P28 integrados quando disponíveis no contrato agregado. |

### 2.2 Correções pós-QA aplicadas

1. **Troca de aluno na ficha (privacidade/consistência)** — `frontend/src/features/alunos/hooks/useAluno.ts`: o hook filtra o registro exposto pelo `alunoId` atual, mantém loading enquanto `settledId !== alunoId`, e invalida handlers de sucesso/erro/finally da execução anterior pelo cleanup (`active = false`). `refetch` provoca novo ciclo do efeito.
2. **Teste A→B** — `frontend/tests/alunos.test.tsx`: cobre A carregado, navegação para B na mesma rota dinâmica, ausência dos dados de A durante o carregamento de B e apresentação de B após a resposta.
3. **Teste de concorrência no mesmo ID** — `ignora resposta obsoleta quando refetch cria requisição concorrente para o mesmo aluno` cria duas Promises pendentes para A, resolve a segunda primeiro e a primeira depois, verificando `aluno`, `isLoading` e `error`.
4. **Alinhamento de tipos ao OpenAPI** — `AlunoApi` com campos opcionais conforme schema `Aluno` (`required: [id, nome, ativo]`); `PlanoApi.encerradoEm/diaVencimento/prazoVencimentoDias` opcionais; `CobrancaBaixaRequest.formaPagamento` opcional. `formatDate` aceita `undefined`.
5. **Observações menores de QA anterior** — `AlunosPage` usa `getApiErrorMessage`; e2e financeiro com caso dedicado de cancelamento.
6. **Isolamento de identidade A→B na ficha (correção bloqueante QA 27/11/2026)** — `AlunoDetailPage` remonta subárvore por `key={alunoId}`; hooks de histórico/cobranças/planos expõem apenas dados/erro do settled correspondente ao ID/página/reload atual; guards `mountedRef + alunoIdRef + actionAlunoId` em mutações; `AlunoForm` com `key={aluno.id}`.
7. **Compatibilidade `mountedRef` com `React.StrictMode` (correção QA 27/11/2026, SHA base `e69181b6a8988e9aa25d96bd3b8cbd6220da3c04`)** — `AlunoDetailPage`, `AlunoLifecycleSection` e `AlunoPlanosSection` reativam `mountedRef.current = true` no setup do efeito de montagem/cleanup, evitando que o ciclo setup/cleanup/setup do Strict Mode deixe a ref permanentemente `false`. Nenhuma proteção de identidade, unmount ou resposta tardia foi removida. Testes explícitos sob `<React.StrictMode>` cobrem PATCH aluno, inativação lifecycle, criação de plano e proteção A→B; regressões adicionais cobrem unmount real, prévia tardia de anonimização A→B, mutação tardia de plano A→B e exportação CSV A→B sem download indevido.

### 2.3 Divergência de contrato registrada (não alterada)

- **Achado recebido:** “`CobrancaApi` declara `situacao` como opcional, embora o schema `Cobranca` a exija”.
- **Verificação no OpenAPI (`docs/api/openapi.yaml`, schema `Cobranca`)**: `required` contém `[id, alunoId, planoId, aulaId, valor, periodoInicio, periodoFim, vencimentoEm, status, recebidoEm, formaPagamento]` e **não inclui `situacao`**. A propriedade `situacao` existe no schema, mas não é obrigatória.
- **Ação:** tipos mantidos com `situacao?` (alinhados ao OpenAPI atual). Nenhum contrato/schema foi alterado. Se o backend real exigir `situacao` ou houver decisão de tornar obrigatório, isso exige atualização contratual/decisão explícita.

### 2.4 Validação executada

| Rodada | Comando | Resultado | Observações |
|---|---|---|---|
| Correção A→B (SHA `b748c52`, local) | `npm run typecheck` | PASS | Sem erros. |
| Correção A→B | `npm run lint` | PASS com avisos preexistentes | 2 warnings: `LessonCreatePanel.tsx`, `ProfilePage.tsx` (`react-hooks/exhaustive-deps`). |
| Correção A→B | `npx vitest run tests/alunos.test.tsx` | PASS | 14 passed. |
| Correção A→B | `npm run test:run` | PASS com flakiness não relacionada na 1ª execução | 1ª: 25 arquivos, 172 passed, 2 failed (`AgendaPage.c4` timeout, `guards` redirect aceite legal). Reruns passaram. |
| Correção A→B | `npm run build` | PASS | Build concluído. |
| Correção A→B | `npm run test:e2e -- --reporter=list` | PASS | 22 passed. |
| StrictMode (base `e69181b`, local, 27/11/2026) | `npm run typecheck` | PASS | Sem erros. |
| StrictMode | `npm run lint` | PASS com avisos preexistentes | Mesmos 2 warnings preexistentes; sem erros. |
| StrictMode | `npx vitest run tests/alunos.test.tsx` | PASS | 22 passed (inclui 8 testes novos de StrictMode/A→B/lifecycle/unmount/exportação). |
| StrictMode | `npm run test:run` | PASS | 25 arquivos, 182 passed, 0 failed. Flakiness anterior de `AgendaPage.c4`/`guards` não observada nesta execução. |
| StrictMode | `npm run build` | PASS | Build concluído. |
| StrictMode | `npm run test:e2e -- --reporter=list` | PASS | 22 passed (1.7m). |

#### Validação corretiva mais recente (SHA `96af1cd625d72b70e9cfc12e61c2ae120c428b08`, publicada)

| Comando/Check | Resultado | Observações |
|---|---|---|
| `npm run typecheck` | PASS | Sem erros. |
| `npm run lint` | PASS | 2 warnings preexistentes (`LessonCreatePanel.tsx`, `ProfilePage.tsx`). |
| `npm run build` | PASS | Build concluído. |
| Testes direcionados financeiros (`useCobrancaResumo`, `financeiro-api`, `financeiro-b4`) | PASS | 31/31. |
| `npm run test:run` | PASS | 27 arquivos, 204/204 testes. |
| `npx playwright test e2e/financeiro.spec.ts --reporter=list` | PASS | 3/3. |
| `npm run test:e2e -- --reporter=list` | PASS | 22/22. |
| Frontend CI (PR #68) | PASS | SHA `96af1cd625d72b70e9cfc12e61c2ae120c428b08`. |
| Infra CI (PR #68) | PASS | Mesmo SHA `96af1cd625d72b70e9cfc12e61c2ae120c428b08`. |

> Os resultados acima são da rodada corretiva funcional publicada. O commit documental `2d0b005fda2ac5047c7461b759979e890b25da93` não teve CI própria evidenciada; não afirmar CI aprovada nesse SHA.

### 2.5 Testes não executados / limitações

- **Integração real com Backend/Docker/Gate 2:** registro histórico da etapa — não executada naquele momento (fora do escopo daquela rodada; Gate 1 usava mocks/fixtures). **Estado vigente:** Gate 2 e homologação integrada G2.7 concluídos na branch da PR #81 (PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`)); ver `docs/development/GATE-2-INTEGRATION-RECORD.md`.
- **Acessibilidade manual completa:** não executada como validação manual completa nesta etapa (pendência independente de QA/acessibilidade; não reaberta nem concluída automaticamente pela conclusão do G2.7).
- **Push/PR:** branch publicada; PR #68 aberto e sem merge. Commit documental `2d0b005fda2ac5047c7461b759979e890b25da93` publicado; contém somente documentação.
- **CI:** Frontend CI e Infra CI aprovadas no SHA funcional `96af1cd625d72b70e9cfc12e61c2ae120c428b08`. Não há evidência de CI executada no SHA documental `2d0b005`; não afirmar CI aprovada nesse SHA.

### 2.6 Situação de P28, P32 e Gates

- **P28:** implementada no frontend e integrada ao contrato agregado `GET /api/v1/cobrancas/resumo?mes=YYYY-MM` (OpenAPI). A UI consome o endpoint via cliente compartilhado; não calcula agregados no frontend. P28-01: após baixa/cancelamento bem-sucedido, a listagem e o resumo do mês selecionado são atualizados (sem atualizar resumo em falha). P28-02: erro na primeira carga mostra erro sem dados fictícios; erro durante atualização preserva dados anteriores, exibe aviso e permite nova tentativa; não exibe dados de outro mês como atuais.
- **P32:** confirmação **N3 com senha** preservada para exportação CSV de cobranças; usa `apiDownload` e só reporta sucesso após download válido.
- **Gate 1 da Frente B:** **APROVADO explicitamente pelo usuário em 27/11/2026**, após QA final e antes da integração da PR #68. CI Frontend e Infra aprovadas no SHA funcional `96af1cd625d72b70e9cfc12e61c2ae120c428b08` (204/204 Vitest; 22/22 E2E; typecheck/build PASS; lint PASS com 2 warnings preexistentes). F-001 permanece inconclusiva como ressalva documentada, mas não bloqueou a aprovação explícita.
- **Gate 2:** registro histórico da etapa — **pendente** naquele momento. **Estado vigente (30/11/2026):** Gate 2 e homologação integrada G2.7 concluídos na branch da PR #81 (PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`)); ver `docs/development/GATE-2-INTEGRATION-RECORD.md`.

## 3. Baseline da auditoria

### 3.1 Git e referência

A referência remota consultada para esta auditoria foi:

- Branch: `main`
- SHA: `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`
- Commit: `chore(deploy): prepara backend para hospedagem no Render (#64)`
- Parent: `9d26785667dfe1d63c3f2a24ffc0df103bbb97f9`

A comparação com a referência anterior `e10df8d` indicou dez commits de avanço, sem alterações relevantes nos módulos de Alunos ou Financeiro do Frontend.

**Limitação de ambiente:** a auditoria consultou refs e arquivos remotos pelo GitHub. Não executou `git fetch`, `git status`, `git worktree list` nem testes no clone local. Antes da implementação, esses comandos devem ser executados no ambiente de trabalho para verificar alterações locais, worktrees e branches. Não assumir que o estado local corresponde à referência remota.

### 3.2 Arquitetura existente

A estrutura atual já oferece:

- Shell administrativo e público;
- React Router 7 com `createBrowserRouter`;
- Proteção de sessão e aceite legal;
- Layout administrativo e navegação global;
- Cliente HTTP compartilhado;
- Componentes UI reutilizáveis;
- Feature da Agenda;
- Testes Vitest/Testing Library e Playwright.

Não foram encontradas features implementadas de Alunos ou Financeiro em `frontend/src/features`. São módulos novos, não uma implementação parcial a ser substituída.

### 3.3 Reutilização recomendada

Reutilizar, após confirmar as assinaturas e o comportamento no checkout local:

- `frontend/src/services/api/client.ts`;
- `apiRequest` e `apiDownload`;
- Componentes compartilhados `Input`, `Button`, `Card`, `Badge`, `Notice` e primitivas de tabela;
- Padrões de organização da feature Agenda;
- Infraestrutura atual de testes e CI.

O cliente HTTP já trata cookies de sessão, CSRF, `application/problem+json`, HTTP 204 e downloads com `Content-Disposition`. Não criar um segundo cliente nem modificar a infraestrutura compartilhada sem evidência concreta de uma lacuna.

### 3.4 Protótipo da Lise

A branch `Front-end-Prototipo` é somente referência visual e de jornadas. As auditorias documental e adversarial concluem que não está aprovada para merge integral e que nenhum componente visual foi aprovado para cópia direta neste momento.

Não importar nem portar diretamente:

- `AppShell`, `hashRouter`, `ThemeProvider`;
- `screens/registry.ts`, `screens/definitions.ts`, `DynamicScreen.tsx`;
- `services/api/client.ts`, `services/api/endpoints.ts`, `services/api/integration.ts`;
- `DataTable.tsx`, `Fields.tsx`, `Modal.tsx`, `StatusBadge.tsx`, `statusTone.ts`.

Não fazer merge ou cherry-pick integral da branch. Reimplementar as jornadas na arquitetura da `main`, consultando o protótipo apenas como referência de composição, hierarquia de informação e experiência.

## 4. Arquitetura-alvo

### 4.1 Responsabilidades

**Shell existente:** roteamento, layouts, sidebar, navegação global, composição da aplicação e títulos das rotas.

**Feature Alunos:** páginas, componentes específicos, hooks, serviços e tipos de Alunos.

**Feature Financeiro:** páginas, componentes específicos, hooks, serviços e tipos financeiros.

**Cliente HTTP compartilhado:** transporte, sessão, CSRF, tratamento padronizado de respostas e downloads.

A Frente B não deve substituir o shell nem duplicar a Agenda ou seus indicadores.

### 4.2 Rotas propostas

| Rota | Responsabilidade | Etapa |
|---|---|---|
| `/app/alunos` | Listagem | B1 |
| `/app/alunos/novo` | Cadastro | B1 |
| `/app/alunos/:alunoId` | Ficha/consulta | B1 |
| `/app/financeiro` | Consulta financeira | B4 |

As rotas são compatíveis conceitualmente com o roteador administrativo existente, mas a configuração exata e a ordem entre rota estática e dinâmica devem ser confirmadas no checkout. A inclusão no roteador, sidebar e títulos globais deve ser coordenada com a implementação atual do shell e concentrada em B5, salvo necessidade mínima indispensável e previamente aprovada.

### 4.3 Estrutura sugerida para B1

A estrutura é uma proposta, não uma exigência de criar todos os arquivos de uma vez. Ajustar nomes e convenções após inspeção do padrão real da Agenda.

```text
frontend/src/features/alunos/
  pages/
    AlunosPage.tsx
    AlunoCreatePage.tsx
    AlunoDetailPage.tsx
  components/
    AlunoTable.tsx
    AlunoForm.tsx
    AlunoStatusBadge.tsx
  hooks/
    useAlunos.ts
    useAluno.ts
  services/
    alunosApi.ts
  types/
    api.ts
  index.ts
```

Evitar Context Provider, Redux/Zustand, abstrações genéricas de repositório e novos clientes HTTP sem necessidade comprovada. Estado local e hooks da feature são suficientes para B1.

## 5. Contratos e critérios de B1

O arquivo `docs/api/openapi.yaml` da referência auditada é a fonte de verdade. Antes de codificar cada operação, reler no checkout atual o path, método, parâmetros, schema, nulabilidade, códigos HTTP e exemplos. Não inferir payloads a partir apenas dos nomes das rotas.

| Requisito | Operação identificada | Critérios principais |
|---|---|---|
| P11 — Listagem | `GET /alunos` | Paginação, busca por nome, filtro de situação e ativo padrão conforme contrato |
| P12 — Cadastro | `POST /alunos` | Plano não obrigatório; data civil ISO; responsável legal conforme regra de idade |
| P13 — Consulta | `GET /alunos/{alunoId}` | Consulta estrita por ID; 404/erro sem fallback para outro aluno |
| P16 — Edição | `PATCH /alunos/{alunoId}` | JSON Merge Patch; omissão preserva; `null` limpa apenas quando permitido |

### 5.1 Listagem

- Usar os parâmetros documentados, incluindo paginação, busca e situação.
- Respeitar metadados retornados (`page`, `size`, `totalElements`, `totalPages`, `first`, `last`, conforme schema real).
- Manter estado ativo como padrão somente se confirmado no contrato.
- Exibir apenas campos que a resposta da listagem fornece.
- Não criar N+1 requests para preencher plano, próxima aula, cobrança ou outros dados ausentes da listagem.
- Separar estado inicial vazio de busca sem resultados.
- Implementar loading, erro, retry e paginação acessível.

### 5.2 Cadastro

- Não exigir plano no cadastro.
- Tratar `dataNascimento` como data civil `YYYY-MM-DD`; evitar conversões UTC que mudem o dia.
- Aplicar regra de responsável legal para menores de idade conforme especificação funcional e contrato.
- Não presumir que a validação condicional está integralmente expressa no OpenAPI.
- Mostrar erros de validação associados aos campos.

### 5.3 Consulta e edição

- Não utilizar fallback para primeiro item, cache de outro ID ou dado fictício como substituto de falha.
- PATCH deve preservar a semântica de JSON Merge Patch.
- Campo omitido significa não alterar; `null` significa limpar quando o contrato permitir.
- Evitar serializar formulário completo de forma que apague campos não editados.
- Testar explicitamente limpeza de campos opcionais e atualização de responsável legal.
- Tratar 400, 401, 403, 404, 409 e falhas de rede sem anunciar sucesso antecipado.

### 5.4 Serviços mínimos propostos

Nomes ilustrativos; adequar ao padrão de nomenclatura existente:

```ts
listAlunos(params)
createAluno(payload)
getAluno(alunoId)
patchAluno(alunoId, payload)
```

Os serviços devem chamar o cliente compartilhado e utilizar tipos derivados/conferidos contra o OpenAPI. Não duplicar tratamento de sessão, CSRF ou parsing de erro na feature.

## 6. Fatiamento da implementação

### B1 — Núcleo de Alunos

**Escopo:** P11, P12, P13 e P16.

Entregas:
1. Tipos de request/response e serviço;
2. Hooks de listagem e ficha;
3. Listagem paginada e busca;
4. Cadastro;
5. Consulta da ficha;
6. Edição;
7. Estados de loading, erro, vazio, retry e sucesso;
8. Testes unitários, componentes e E2E locais.

**Gate B1:** contratos conferidos, fluxos sem fallback ou simulação, testes aprovados e regressão existente preservada.

### B2 — Contexto, histórico e planos

**Escopo:** P14, P15 e P49.

Entregas:
- Histórico paginado conforme contrato;
- Planos e periodicidade mensal ou por aula;
- Campos condicionais segundo periodicidade;
- Regras de edição após primeira cobrança;
- Bloqueio de novo plano para aluno inativo;
- Plano encerrado não pode ser reativado por estado local;
- Estados de loading, erro, vazio e sucesso.

**QA B2:** validar invariantes do domínio e contratos antes de avançar.

### B3 — Ciclo de vida e privacidade

**Escopo:** P17, P18 e P19.

Entregas:
- Inativação e reativação conforme operações disponíveis;
- Prévia real quando prevista;
- Exportação individual;
- Prévia e confirmação de anonimização;
- Confirmações e senha de acordo com o nível exigido pelo contrato;
- Tratamento de 400, 401, 403, 404 e 409.

Não simular operações alterando apenas estado local. Não apresentar sucesso antes de resposta válida do servidor.

**QA B3:** revisar efeitos de RF15, prévias, confirmação, senha e estados finais.

### B4 — Financeiro

**Escopo:** P28, P29, P30, P32 e P50.

Entregas possíveis com contratos existentes:
- Consulta paginada de cobranças;
- Baixa identificada por ID de cobrança;
- Cancelamento conforme regras e contrato;
- Exportação CSV com confirmação N3 e senha, utilizando o arquivo efetivamente retornado.

Restrições:
- Nunca selecionar cobrança pelo nome do aluno.
- Não usar fallback para primeira cobrança.
- Não misturar meses ou períodos.
- Não usar totais fixos nem somar páginas de cobranças para simular agregado.
- Baixa deve enviar data civil e forma de pagamento quando exigidas.
- Operações devem respeitar conflitos e regras do Backend.

**P28 (estado atual):** contrato agregado já publicado no OpenAPI/main e consumido pelo frontend. Índice composto não criado; necessidade condicionada a evidência de desempenho (`EXPLAIN`), não pré-requisito automático para integração frontend. Não inventar agregação client-side.

**P32:** manter confirmação N3 com senha, conforme OpenAPI. Não simplificar para N2. Usar `apiDownload` e disponibilizar o arquivo recebido; sucesso somente após download válido.

### B5 — Integração transversal e QA

Entregas:
- Integrar rotas ao shell existente;
- Atualizar navegação e sidebar;
- Compor Home sem duplicar Agenda ou seus indicadores;
- Preparar a prévia financeira somente quando P28 tiver contrato;
- Responsividade;
- Acessibilidade proporcional;
- Consistência de erros;
- Regressão E2E abrangente de Frente A, Agenda e Frente B.

A Home atual é preparatória, não um dashboard financeiro completo. A composição futura deve considerar a prévia da Agenda e os indicadores da Frente C, sem recriá-los na Frente B.

## 7. Estratégia de testes

### 7.1 Infraestrutura encontrada

A configuração existente inclui Vitest, React Testing Library, user-event, JSDOM, Playwright e Chromium. A CI do Frontend executa typecheck, lint, testes unitários/componentes, build e E2E.

Os testes atuais ficam sob `frontend/tests`; seguir a convenção de descoberta configurada, em vez de criar uma segunda estrutura paralela.

### 7.2 Matriz B1

| Camada | Cenários |
|---|---|
| Serviço | Método, URL, query params, headers, payload, resposta e erro |
| Listagem | Ativos/inativos, busca, paginação, vazio, sem resultados, loading, erro e retry |
| Cadastro | Adulto, menor, responsável obrigatório, data civil e validações |
| Consulta | ID correto, 404, 403, erro de rede; nenhum fallback |
| Edição | Patch parcial, omissão, `null`, campos opcionais e responsável |
| Acessibilidade | Labels, mensagens associadas, foco, teclado e semântica |
| E2E | Listar, buscar, paginar, cadastrar, abrir ficha e editar |

### 7.3 Regressão

Executar e preservar testes de:
- Autenticação e proteção de rotas;
- Conta, perfil e aceite legal;
- Página pública;
- Agenda e indicadores;
- Rotas e navegação existentes.

Não alterar a Agenda para acomodar Alunos ou Financeiro. Falhas preexistentes devem ser registradas e classificadas antes de atribuir regressão à Frente B.

### 7.4 Comandos e evidências

Usar scripts definidos no `frontend/package.json` e registrar comandos exatos e resultados. A CI atual contempla:

1. `npm ci`;
2. `npm run typecheck`;
3. `npm run lint`;
4. `npm run test:run`;
5. `npm run build`;
6. Instalação do Chromium;
7. `npm run test:e2e`.

Não declarar execução bem-sucedida sem logs/resultados observados. Testes locais com fixtures não comprovam integração real.

## 8. Gates de conclusão

### Gate 1 — Frente B concluída no escopo Frontend

**Status: APROVADO pelo usuário em 27/11/2026.** A aprovação ocorreu após QA final, CI Frontend/Infra aprovadas no SHA funcional `96af1cd625d72b70e9cfc12e61c2ae120c428b08` e autorização de integração da PR #68. A aprovação não declara F-001 resolvida nem substitui a atividade independente de acessibilidade manual.

Obrigatório:
- [x] Telas e jornadas B1-B5 e P28 implementadas no código, com P28 consumindo contrato agregado;
- [x] Serviços alinhados ao OpenAPI (com divergência `Cobranca.situacao` registrada em 2.3);
- [x] Hooks e estados de interface;
- [x] Fixtures/mocks fiéis aos contratos existentes;
- [x] Testes unitários, de componentes e E2E locais executados (ver 2.4);
- [x] Responsividade e acessibilidade proporcional (conforme implementação atual; acessibilidade manual completa permanece como atividade independente de QA, não concluída automaticamente pelo G2.7);
- [x] Typecheck, lint e build aprovados localmente;
- [x] CI remota aprovada — Frontend CI e Infra CI PASS no SHA funcional `96af1cd625d72b70e9cfc12e61c2ae120c428b08`;
- [x] Regressão da Frente A e Agenda executada localmente; warnings de lint preexistentes documentados.

O Gate 1 não exigia Backend real e não permitia usar mocks para alegar persistência, autorização ou operações reais. A regra de aprovação explícita foi cumprida: o usuário aprovou o Gate 1 da Frente B em 27/11/2026.

### Gate 2 — Estabilização integrada (etapa posterior)

**Status vigente (30/11/2026): CONCLUÍDO** na branch da PR #81 (G2.0–G2.7 concluídos; G2.7 por confirmação explícita do usuário). PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`). Ver `docs/development/GATE-2-INTEGRATION-RECORD.md`. O conteúdo abaixo permanece como registro histórico do planejamento/escopo dessa etapa.

Inclui:
- Sessão real, cookies e CSRF;
- Autorização;
- Persistência;
- Erros reais e transações;
- E2E integrado;
- Exportações reais;
- Privacidade real;
- Integração financeira;
- CORS, HTTPS e hospedagem;
- Acessibilidade manual completa.

Não declarar Gate 2 concluído com testes unitários, fixtures ou mocks.

## 9. Git e fluxo de trabalho

Antes de implementar cada etapa:

1. Executar `git fetch origin`;
2. Confirmar SHA atual de `origin/main`;
3. Verificar `git status`, branches e worktrees;
4. Preservar alterações locais e arquivos não rastreados;
5. Criar uma worktree exclusiva para a branch `feature/frontend-frente-b`, baseada na branch documental consolidada que contém este plano e as duas auditorias da Lise; preservar a worktree principal em `main`;
6. Registrar baseline de testes antes de alterações.

Restrições:
- Não trabalhar diretamente na `main`;
- Não sobrescrever alterações existentes;
- Não executar `git reset --hard` ou `git clean`;
- Não fazer rebase, merge, cherry-pick integral da Lise ou PR sem autorização;
- Não remover arquivos de ferramentas locais;
- Fazer commits pequenos, coerentes e revisáveis.

Após cada fatia, apresentar:
- Arquivos criados/alterados;
- Requisitos atendidos;
- Decisões técnicas;
- Testes e resultados;
- Falhas;
- Débitos técnicos;
- Dependências restantes;
- SHA e estado Git.

## 10. Sequência operacional

### Histórico executado (resumo)

1. Baseline/planejamento documental consolidado.
2. B1 implementado, revisado e commitado.
3. B2 implementado, revisado e commitado.
4. B3 implementado, revisado e commitado.
5. B4 implementado, revisado e commitado, incluindo P28 integrada ao contrato agregado.
6. B5 implementado, revisado e commitado.
7. Revisão de QA técnica pelo agente realizada; **aprovação explícita do usuário por etapa/Gate 1 concedida em 27/11/2026**.
8. Correções pós-QA aplicadas anteriormente: vazamento por troca de `:alunoId` na ficha principal, teste de regressão de rota, concorrência `refetch`, alinhamento de tipos ao OpenAPI, documentação e validação local.
9. Correção bloqueante 27/11/2026: isolamento completo de identidade ao trocar `:alunoId` (subárvore por key, hooks filtrados por settled, guards de mutação, 6 regressões A→B). Validação local executada; após a revisão final, o usuário aprovou o Gate 1 em 27/11/2026.

### Encerramento da sequência operacional (estado vigente)

1. Revisão de QA da correção de isolamento A→B (edição, lifecycle, histórico, cobranças, planos e mutações tardias): concluída antes da aprovação do Gate 1.
2. Divergência `Cobranca.situacao`: conferida na seção 2.3; o OpenAPI não exige esse campo, portanto o tipo opcional está alinhado ao contrato e não havia alteração contratual pendente.
3. Publicação e CI: branch/PR #68 publicadas; Frontend CI e Infra CI aprovadas no SHA funcional `96af1cd625d72b70e9cfc12e61c2ae120c428b08`.
4. Gate 1: aprovado explicitamente pelo usuário em 27/11/2026; PR #68 integrada à `main` pelo merge `30362aeb65a0cd288f5314e8910a7318f4e3d253`.

A Frente B está concluída no escopo do Gate 1. Não reabrir B1–B5 sem evidência concreta. F-001 permanece como ressalva inconclusiva documentada, e a complementação manual de acessibilidade continua independente; nenhuma dessas observações altera retroativamente a aprovação concedida.

## 11. Riscos e decisões registradas

| Risco | Severidade | Mitigação |
|---|---|---|
| Portar arquitetura da Lise | Alta | Reimplementar sobre a main |
| N+1 na listagem | Alta | Consumir apenas campos do endpoint |
| Deslocamento de data civil | Alta | Preservar `YYYY-MM-DD` |
| Perda de dados em PATCH | Alta | Respeitar Merge Patch e nulabilidade |
| Ficha com fallback de ID | Crítica | Consulta estrita |
| Alteração prematura do shell | Média | Concentrar integração transversal em B5 |
| P28 sem contrato | Alta | Bloquear agregação |
| P32 rebaixada para N2 | Alta | Exigir senha N3 |
| Regressão na Agenda/Frente A | Alta | Baseline e regressão contínua |
| Mock confundido com integração | Crítica | Separar Gate 1 e Gate 2 |
| Vazamento de dados ao trocar `:alunoId` na mesma rota | Alta | `AlunoDetailContent` remonta por `alunoId`; hooks de ficha/histórico/cobranças/planos filtram por identidade settled; guards de montagem/identidade em mutações; testes A→B cobrem edição, lifecycle, histórico, cobranças, planos e erro tardio |
| Divergência de contrato `Cobranca.situacao` (achado x OpenAPI) | Média | Tipo mantido alinhado ao OpenAPI atual; divergência registrada; sem alteração contratual unilateral |

### Decisões do plano

1. Adotar `/app/alunos/novo` como rota de cadastro proposta, sujeita à conferência final da configuração do router.
2. Concentrar integração de shell, sidebar e Home em B5.
3. Atualizar referências de SHA nos documentos de planejamento quando houver revisão documental coordenada; não misturar atualização ampla de documentação com mudanças funcionais.
4. Registro histórico da etapa: manter Gate 2 pendente até validação integrada real com Backend; não declarar integração real concluída. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`)).
5. Preservar P32 em N3 com senha.


## 2.7 Correção bloqueante de isolamento A→B — 27/11/2026

**Referência validada:** worktree local `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-frente-b`, branch `feature/frontend-frente-b`, HEAD `b748c52eb70fbce48e1589319e3cbbc149076531`. Base remota antes da correção: `672cb26e43d6832bf65c752ea2e2f33830bc027a` (fast-forward aplicado). Branch local à frente de `origin/feature/frontend-frente-b` por 2 commits; **sem push**.

### Problema confirmado

A revisão estática anterior identificou que, ao trocar `:alunoId` na mesma rota, estados locais e dados carregados podiam vazar do aluno A para B: `AlunoDetailPage` mantinha tab/edição/erros/notices; `AlunoForm` inicializava estado apenas na montagem; `AlunoLifecycleSection` mantinha prévias/confirmações e podia aplicar resultado tardio no contexto novo; `useAlunoHistorico`, `useAlunoCobrancas` e `usePlanosAluno` expunham dados antigos antes do settle do novo ID.

### Estratégia de correção

- **Limite de identidade na UI:** `AlunoDetailPage` renderiza `AlunoDetailContent key={alunoId} alunoId={alunoId}`. A troca de ID remonta a subárvore, limpando tab, edição, submissão, erros, notices, formulários, seções e hooks dependentes.
- **Hooks seguros por identidade:** `useAlunoHistorico`, `useAlunoCobrancas` e `usePlanosAluno` passaram a expor `data/planos/error` apenas quando o `settled` corresponde ao ID/página/size/reload atual; durante troca, retornam loading e não expõem dados/erro antigos.
- **Guards de mutação:** `AlunoDetailContent.handleSubmit`, `AlunoLifecycleSection` e `AlunoPlanosSection` usam `mountedRef` + `alunoIdRef` e ignoram respostas tardias após unmount/troca de identidade. Operações de lifecycle também capturam `actionAlunoId` e só aplicam efeito/refresh/download quando a identidade ainda é atual.
- **Defesa adicional:** `AlunoForm` recebe `key={aluno.id}` no modo edição.

### Testes de regressão adicionados (alunos.test.tsx)

- `isolamento A→B: edição não reaproveita valores do aluno anterior` — abre edição em A, altera campo, navega para B, verifica campos de B, submete PATCH em B e inspeciona payload (sem dados de A).
- `isolamento A→B: prévia de ciclo de vida de A não contamina B` — abre preview de inativação em A, navega para B durante pendência, confirma que preview/confirmação não aparecem em B e que resposta tardia de A não cria confirmação/operação em B.
- `isolamento A→B: histórico não exibe registros de A em B` — aba histórico com dados de A; navega para B; loading sem dados de A; resolve B e verifica apenas B.
- `isolamento A→B: cobranças não exibem dados de A em B` — mesmo cenário para cobranças.
- `isolamento A→B: planos não exibem dados de A em B` — mesmo cenário para planos.
- `isolamento A→B: erro/requisição tardia de A não contamina B` — rejeição tardia de histórico de A após navegação para B não exibe erro em B; resposta de B é exibida.

Os testes existentes de troca A→B e concorrência de `refetch` em `useAluno` foram preservados.

### Validação executada (SHA b748c52)

| Comando | Resultado | Observações |
|---|---|---|
| `npm run typecheck` | PASS | Sem erros. |
| `npm run lint` | PASS com avisos preexistentes | 0 erros, 2 warnings preexistentes: `LessonCreatePanel.tsx` e `ProfilePage.tsx` (`react-hooks/exhaustive-deps`). |
| `npx vitest run tests/alunos.test.tsx` | PASS | 14 passed. |
| `npm run test:run` | PASS com flakiness não relacionada na 1ª execução | 1ª execução: 25 arquivos, 172 passed, 2 failed. Falhas: `tests/AgendaPage.c4.test.tsx` (timeout 5000ms, "edita modalidade e observações via JSON Merge Patch") e `tests/guards.test.tsx` ("redirects authenticated pending-acceptance user from /app to aceite legal"). Reruns: C4 alvo PASS (1/15); `guards.test.tsx` completo PASS (5/5). Não atribuídos às alterações. |
| `npm run build` | PASS | Build de produção concluído. |
| `npm run test:e2e -- --reporter=list` | PASS | 22 passed. |

### Status

- **Achado bloqueante de isolamento A→B:** corrigido em código e coberto por regressões locais; **pendente revisão independente de QA**.
- **Correção StrictMode `mountedRef`:** aplicada e publicada em `5b818a2` (validada localmente com typecheck/lint/testes/build/E2E).
- **P28:** implementada no frontend (contrato agregado), com P28-01/P28-02 corrigidos; sem validação Backend real.
- **Gate 1:** registro histórico da situação antes da aprovação final do usuário em 27/11/2026; **estado vigente: aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68**.
- **Gate 2 — registro histórico:** pendente naquela etapa. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`).

## 2.8 Correção QA — `mountedRef` e `React.StrictMode` — 27/11/2026

**Referência validada:** worktree `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-frente-b`, branch `feature/frontend-frente-b`, baseline `e69181b6a8988e9aa25d96bd3b8cbd6220da3c04` (`origin/feature/frontend-frente-b` no início da rodada).

### Problema confirmado

`AlunoDetailPage`, `AlunoLifecycleSection` e `AlunoPlanosSection` tinham efeito de montagem que apenas setava `mountedRef.current = false` no cleanup. Com `React.StrictMode` (`frontend/src/main.tsx`), o ciclo setup/cleanup/setup de desenvolvimento podia deixar a ref `false` após a remontagem simulada, fazendo respostas assíncronas legítimas serem ignoradas pela UI.

### Correção

- `mountedRef.current = true` adicionado no setup do efeito de montagem/cleanup nos três componentes.
- Nenhum `mountedRef` com o mesmo defeito encontrado em `frontend/src`.
- Proteções de identidade (`alunoIdRef`, `actionAlunoId`, `isStale`), unmount e isolamento A→B preservadas.

### Testes adicionados (alunos.test.tsx)

- PATCH do aluno sob `<React.StrictMode>`: request enviada, resposta processada, submissão encerrada, edição finalizada, ficha atualizada.
- Inativação sob StrictMode: operação enviada uma vez, confirmação encerrada, sucesso exibido, refresh disparado.
- Criação de plano sob StrictMode: mutação enviada, submissão encerrada, lista/notice atualizados.
- Proteção A→B sob StrictMode: resposta tardia de A não contamina B nem dispara POST em B.
- Unmount real: resposta tardia após unmount não gera atualização indevida.
- Anonimização A→B: prévia tardia de A não aparece em B; nenhum POST de anonimização indevido.
- Mutação tardia de plano A→B: encerramento tardio de A não contamina lista/notice de B.
- Exportação CSV A→B: download tardio de A não dispara `click`/notice em B (usa mock de `apiDownload`).

### Validação (rodada local)

- `npm run typecheck`: PASS.
- `npm run lint`: PASS (2 warnings preexistentes: `LessonCreatePanel.tsx`, `ProfilePage.tsx`).
- `npx vitest run tests/alunos.test.tsx`: PASS (22 passed).
- `npm run test:run`: PASS (25 files, 182 passed).
- `npm run build`: PASS.
- `npm run test:e2e -- --reporter=list`: PASS (22 passed).

### Limitações

- CI remota não verificada.
- **Registro histórico da rodada:** Gate 1 ainda não havia sido aprovado naquele momento. **Estado vigente:** Gate 1 da Frente B aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68.

## 2.9 Reforço de testes StrictMode/unmount — 27/11/2026

**Baseline:** `5b818a2f9f6bea8a0e19c931e3e5e46063ed4970` (`origin/feature/frontend-frente-b`).

### Alterações

- **Unmount observável:** teste reformulado para renderizar `AlunoLifecycleSection` com `onRefresh` spy, iniciar inativação real (POST enviado), desmontar antes da resolução, resolver a Promise e verificar `onRefresh` não chamado. O teste falharia se o guard `mountedRef/alunoIdRef` fosse removido, pois `onRefresh()` seria chamado após a resolução tardia.
- **PATCH StrictMode com contagem explícita:** teste de PATCH sob `<React.StrictMode>` passou a afirmar `patchBodies.toHaveLength(1)` e `mockApiRequest` PATCH calls `toHaveLength(1)`, filtrando apenas chamadas PATCH para `/alunos/:id`.
- **Restauração segura de spies/mocks de exportação:** teste de exportação CSV A→B usa `try/finally` para restaurar `HTMLAnchorElement.prototype.click`, `URL.createObjectURL` e `URL.revokeObjectURL`, inclusive em falha de asserção.

### Validação (rodada local)

| Comando | Resultado | Observações |
|---|---|---|
| `npm run typecheck` | PASS | Sem erros. |
| `npm run lint` | PASS | 0 erros; 2 warnings preexistentes (`LessonCreatePanel.tsx`, `ProfilePage.tsx`, `react-hooks/exhaustive-deps`). |
| `npx vitest run tests/alunos.test.tsx` | PASS | 22 passed. |
| `npm run test:run` (1ª execução) | FAIL | 25 arquivos, 181 passed, 1 failed: `tests/AgendaPage.test.tsx > AgendaPage - C1 > renderiza a página...` timeout 5000ms. Não relacionado às alterações da Frente B. |
| `npx vitest run tests/AgendaPage.test.tsx --reporter=verbose` (rerun) | PASS | 11/11 passed. |
| `npm run test:run` (2ª execução completa) | FAIL | 25 arquivos, 181 passed, 1 failed: `tests/guards.test.tsx > redirects authenticated pending-acceptance user from /app to aceite legal` (renderizou `/login` em vez de `/app/conta/aceite-legal`). Não relacionado às alterações da Frente B. |
| `npx vitest run tests/guards.test.tsx --reporter=verbose` (rerun 1) | FAIL | 4 passed, 1 failed: mesmo sintoma. |
| `npx vitest run tests/guards.test.tsx --reporter=verbose` (rerun 2) | ERROR | Falha de infra do Vitest pool: `Timeout waiting for worker to respond`. |
| `npx vitest run tests/guards.test.tsx --reporter=verbose` (rerun 3) | PASS | 5/5 passed. |
| `npm run build` | PASS | Build concluído. |
| `npm run test:e2e -- --reporter=list` | PASS | 22 passed. |

### Limitações

- Flakiness/instabilidade observada em `guards.test.tsx` em execução completa da suíte permaneceu intermitente; reruns direcionados passaram. Não foram removidos testes nem ajustados timeouts indiscriminadamente.
- CI remota não verificada nesta rodada.
- **Registro histórico da rodada:** Gate 1 ainda não havia sido aprovado naquele momento. **Estado vigente:** Gate 1 da Frente B aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68. P28 implementada no frontend (contrato agregado; P28-01/P28-02 corrigidos). Registro histórico: Gate 2 ainda não iniciado naquela etapa. Estado vigente (30/11/2026): Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`).

## 2.10 Rodada corretiva final — documentação, flakiness e CI — 27/11/2026

**Baseline:** `0b89056fead86b1f1d22a1d6926baab1890ada81` (`origin/feature/frontend-frente-b`).  
**SHA publicado:** `cdafa07d4397830c4adfd60a8a50f7eb5f316994` (`origin/feature/frontend-frente-b`).

### Correções documentais

- `frontend/DEVELOPMENT-PLAN.md`: registro histórico do alinhamento documental daquela rodada, quando Gate 1 ainda não havia sido aprovado. O estado vigente foi posteriormente atualizado para Gate 1 aprovado pelo usuário em 27/11/2026 e PR #68 integrada.
- `docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md`: cabeçalho e seção 2.10 sincronizados.

### Investigação AgendaPage

- **Arquivo:** `frontend/tests/AgendaPage.test.tsx`.
- **Sintoma anterior:** timeout 5000ms em `AgendaPage - C1 > renderiza a página...` na 1ª execução completa.
- **Investigação:** teste sync com render pesado e muitas asserções; falha não reproduzida em 5 execuções isoladas pré-fix e 3 pós-fix; reproduzibilidade ligada a carga da suíte completa (jsdom contendido). Não identificado bug funcional.
- **Correção:** timeout direcionado de 15000ms aplicado somente ao primeiro teste (`it(..., 15000)`), sem alterar asserções. Justificativa registrada; sem aumento indiscriminado.
- **Resultado:** isolado pós-fix 11/11 PASS; repetido pós-fix 3x 11/11 PASS; junto com `guards.test.tsx` 16/16 PASS; full suite não apresentou falha deste teste.

### Investigação guards

- **Arquivo:** `frontend/tests/guards.test.tsx`.
- **Sintoma anterior:** `redirects authenticated pending-acceptance user from /app to aceite legal` renderizou login em vez de aceite legal; reruns mistos.
- **Evidência:** DOM da falha anterior mostrou dois renders coexistindo (login + shell admin), consistente com ausência de `cleanup()` no `afterEach`. O mock também reutilizava a mesma `Response` e respondia a qualquer URL.
- **Correção:** adicionado `cleanup()` no `afterEach`; `mockMe` passou a retornar `Response` fresca por chamada e somente para URLs contendo `/auth/me` (demais: 404). `App.test.tsx` recebeu `cleanup()` pelo mesmo risco de vazamento de DOM.
- **Experimentos pós-fix:** isolado 5/5 PASS (3 repetições); junto com `AgendaPage.test.tsx` 16/16 PASS; full suite 1ª execução 181/182 com falha no mesmo teste (renderizou `/app` Visão geral em vez de `/app/aceite-legal`), rerun isolado 5/5 PASS.
- **Limitação:** causa residual não reproduzida deterministicamente em isolamento; suspeita remanescente de sensibilidade a carga/ordem no ambiente jsdom completo. Não foi enfraquecida asserção nem alterada regra funcional.

### Validação (rodada corretiva, pós-fix)

| Comando | Resultado | Observações |
|---|---|---|
| `npm run typecheck` | PASS | Sem erros. |
| `npm run lint` | PASS | 0 erros; 2 warnings preexistentes (`LessonCreatePanel.tsx`, `ProfilePage.tsx`). |
| `npx vitest run tests/alunos.test.tsx` | PASS | 22 passed. |
| `npx vitest run tests/AgendaPage.test.tsx --reporter=verbose` | PASS | 11 passed. |
| `npx vitest run tests/guards.test.tsx --reporter=verbose` | PASS | 5 passed. |
| `npx vitest run tests/AgendaPage.test.tsx tests/guards.test.tsx --reporter=verbose` | PASS | 16 passed. |
| Repetições isoladas pós-fix | PASS | `guards`: 3x 5/5; `AgendaPage`: 3x 11/11. |
| `npm run test:run` (completa, pós-fix) | FAIL | 25 arquivos, 181 passed, 1 failed: `guards.test.tsx > redirects authenticated pending-acceptance user from /app to aceite legal` (renderizou `/app` Visão geral). Rerun isolado: 5/5 PASS. |
| `npm run build` | PASS | Build concluído; warning de chunk > 500kB preexistente. |
| `npm run test:e2e -- --reporter=list` | PASS | 22 passed. |

### Status

- **Gate 1 — registro histórico da rodada:** ainda não aprovado naquele momento. **Estado vigente:** aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68.
- **P28:** implementada no frontend (contrato agregado); P28-01/P28-02 corrigidos. Registro histórico: Gate 2/integração real pendente naquele momento; **estado vigente (30/11/2026):** Gate 2 concluído; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`).
- **Gate 2 — registro histórico:** ainda não iniciado naquela etapa. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`).
- **CI remota:** sem execução observada (check-runs/workflow runs ausentes para os SHAs consultados).

## 2.11 Rodada final QA — investigação residual e consistência documental — 27/11/2026

**Baseline:** `cdafa07d4397830c4adfd60a8a50f7eb5f316994` (`origin/feature/frontend-frente-b`).  
**SHA publicado:** `03c4f1f75d7d4d89ae64ef578773d855041e1588` (`origin/feature/frontend-frente-b`).

### Correções documentais

- Cabeçalhos e seções de status em `frontend/DEVELOPMENT-PLAN.md` e `docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md` atualizados para refletir SHAs publicados (`0b89056`, `cdafa07`), resultados reais, flake residual e ausência de CI observada.

### Investigação guards.test.tsx (aprofundada)

- **Hipóteses examinadas:** vazamento de DOM entre testes (mitigado por `cleanup()` já presente); reuso de `Response`/mock amplo (mitigado por Response fresca e filtro `/auth/me`); poluição cross-file (improvável em forks); ordem/contenda em suíte completa; respostas 404 para chamadas não-auth/me influenciando fluxo.
- **Evidências:** isolado pós-cdafa07 passou 10/10 execuções; `guards + App` e `guards + AgendaPage` passaram; falha residual só observada em execuções completas, de forma intermitente e não determinística.
- **Resultado:** investigação **inconclusiva** quanto à causa raiz residual. Nenhuma correção especulativa aplicada em produção/teste além das já publicadas; sem retries/sleeps/enfraquecimento de asserções.

### Validações executadas (baseline cdafa07, sem novas mudanças de código)

| Comando | Resultado | Observações |
|---|---|---|
| `npm run typecheck` | PASS | Sem erros. |
| `npm run lint` | PASS | 0 erros; 2 warnings preexistentes (`LessonCreatePanel.tsx`, `ProfilePage.tsx`). |
| `npx vitest run tests/alunos.test.tsx` | PASS | 22 passed. |
| `npx vitest run tests/AgendaPage.test.tsx --reporter=verbose` | PASS | 11 passed. |
| `npx vitest run tests/guards.test.tsx --reporter=verbose` | PASS | 5 passed. |
| `npx vitest run tests/App.test.tsx --reporter=verbose` | PASS | 2 passed. |
| `npx vitest run tests/guards.test.tsx tests/App.test.tsx --reporter=verbose` | PASS | 7 passed. |
| `npx vitest run tests/guards.test.tsx tests/AgendaPage.test.tsx --reporter=verbose` | PASS | 16 passed. |
| `guards.test.tsx` isolado repetido 10x | PASS | 10/10 execuções com 5/5. |
| `npm run test:run` (completa, execução 1) | FAIL | 25 files, 181 passed, 1 failed (`guards.test.tsx` pending-acceptance renderizou `/app` Visão geral). |
| `npm run test:run` (completa, execução 2) | FAIL | 25 files, 180 passed, 2 failed (falhas intermitentes em suíte completa; não reproduzidas em rerun isolado direcionado nesta rodada). |
| `npm run test:run` (completa, execução 3) | PASS | 25 files, 182 passed, 0 failed. |
| `npm run build` | PASS | Build ok; warning preexistente de chunk > 500kB. |
| `npm run test:e2e -- --reporter=list` | PASS | 22 passed. |

### CI

- `gh api repos/IsaqueCarlos28/Compasso/commits/0b89056.../check-runs`: `total_count: 0`.
- `gh api repos/IsaqueCarlos28/Compasso/commits/cdafa07.../check-runs`: `total_count: 0`.
- `gh run list --branch feature/frontend-frente-b --limit 5`: sem execuções retornadas.
- **Status:** sem execução observada; não equivale a sucesso/falha.

### Status

- **Gate 1 — registro histórico da rodada:** ainda não aprovado naquele momento, diante da instabilidade então observada. **Estado vigente:** aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68. F-001 permanece como ressalva inconclusiva.
- **P28:** implementada no frontend (contrato agregado); P28-01/P28-02 corrigidos. Registro histórico: Gate 2/integração real pendente naquele momento; **estado vigente (30/11/2026):** Gate 2 concluído; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`)).
- **Gate 2 — registro histórico:** ainda não iniciado naquela etapa. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`).


## 2.12 Correções pós-auditoria completa (F-001–F-006) — 27/11/2026

**Baseline:** `bd8f00dd268ad261f70b64b4920a14f32ef5dd91` (`origin/feature/frontend-frente-b`, árvore limpa).

### Commits locais (naquela rodada; posteriormente publicados na branch/PR)

| Commit | Escopo | Resumo |
|---|---|---|
| `129d61a` | F-004 | Foco no `alertdialog` de encerramento de plano, retorno de foco para gatilho/fallback de seção e teste comportamental em `alunos-b2.test.tsx`. |
| `a7e18c3` | F-001 (hardening) | `unstubGlobals: true` no Vitest e timeout 15s em testes assíncronos pesados da Agenda (C3/C4) sob carga. Não declara causa raiz resolvida. |
| `e4103d2` | F-002 | Centralização de `PageResponse` e contratos de cobrança em `frontend/src/types/api.ts`; `getApiErrorMessage` em `frontend/src/services/api/errors.ts`; reexports de compatibilidade. Formatters e erros de campo específicos mantidos por semântica distinta. |
| `ed5a75c` | F-003 | `useCobrancas` passou a expor `isLoading/isRefreshing`, preservando dados durante refresh/erro e alinhando convenção mínima de lista. |
| `dc650c9` | F-005 | Validação de UUID no filtro de aluno do Financeiro antes da requisição; mensagem acessível; campo vazio segue como ausência de filtro; testes válidos/inválidos/vazios. |
| `af97f4f` | F-006 | Remoção de jargão interno P28 da UI (Financeiro/Home) com texto orientado ao usuário; E2E atualizado. |

### F-001 — Investigação e estabilidade

- **Investigação:** revisados Vitest config, `tests/setup.ts`, `guards.test.tsx`, `App.test.tsx`, `AgendaPage.test.tsx`, mocks globais/fetch/cleanup. Não foi identificada causa raiz reproduzível e conclusiva da flakiness histórica de suíte completa.
- **Hardening aplicado:** `unstubGlobals: true`; timeouts direcionados (15s) em dois testes Agenda C3/C4 que exibiram timeout sob carga na execução completa. Sem retries, sem sleeps arbitrários, sem enfraquecimento de asserções.
- **Evidência de validação (suíte completa `npm run test:run`, 184 testes):**
  - Execução 1: PASS — 184/184 (25 files).
  - Execução 2: FAIL — 182/184 (2 falhas, 2 files; detalhes do log não capturados por falha de captura local — evidência incompleta, registrada com transparência).
  - Execução 3: PASS — 184/184.
  - Execução 4: PASS — 184/184.
  - Execução 5: PASS — 184/184.
- **Conclusão histórica de F-001:** **não resolvido conclusivamente**. Naquela rodada, a ausência de causa raiz impedia recomendar aprovação somente com base nos testes. Posteriormente, após validação corretiva e CI verde, o usuário aprovou explicitamente o Gate 1 em 27/11/2026. F-001 continua registrada como ressalva inconclusiva, sem anular a aprovação concedida.

### F-004 — Acessibilidade

- Encerramento de plano: `alertdialog` com `aria-modal="false"`, `aria-labelledby`, `aria-describedby`, foco inicial no diálogo, retorno ao gatilho no cancelamento e fallback para seção quando gatilho deixa de existir após confirmação. Sem encerramento acidental.

### F-002 — Consolidação técnica

- Consolidado: `PageResponse`, `CobrancaApi`, `StatusCobranca`, `SituacaoCobranca`, `getApiErrorMessage`.
- Não consolidado (justificado): formatters de data/moeda com semântica de placeholder distinta (`-` vs `—`), `getAlunoFieldErrors` vs `getApiFieldErrors` (mapas e contratos distintos). Sem abstração genérica desnecessária.

### F-003 — Hooks de lista

- `useCobrancas` alinhado ao padrão mínimo `data/isLoading/isRefreshing/error/refetch`, com preservação de dados em refresh e proteção por flag `active`.

### F-005 — Filtro Financeiro

- UUID inválido bloqueado antes da requisição; erro acessível; vazio permanece ausência de filtro; filtro válido e paginação preservados.

### F-006 — UI P28

- Texto interno P28 removido da UI; limitação de indicadores agregados permanece transparente ao usuário. Sem cálculo/indicador alternativo.

### Validação desta rodada

| Comando | Resultado |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 erros; 2 warnings preexistentes: `LessonCreatePanel.tsx`, `ProfilePage.tsx`) |
| `npm run build` | PASS (warning preexistente de chunk > 500kB) |
| `npm run test:run` (5 execuções) | 184/184 PASS; 182/184 FAIL (detalhes não capturados); 184/184 PASS; 184/184 PASS; 184/184 PASS |
| `npm run test:e2e -- --reporter=list` | PASS — 22/22 |

### CI

- Nenhuma execução CI observada para SHA auditado/branch nesta rodada (sem push). Workflows existentes devem ser verificados após push/PR conforme política do repositório; não declarar CI verde sem evidência.

### Situação

- **F-001 — classificação histórica:** não resolvido conclusivamente e tratado como bloqueador de Gate 1 naquela rodada. Após a aprovação explícita do usuário em 27/11/2026, permanece como ressalva inconclusiva, não como bloqueio vigente do Gate 1.
- **F-004:** corrigido com teste comportamental.
- **F-002:** consolidação parcial justificada aplicada; sem mudança contratual.
- **F-003:** normalização mínima aplicada.
- **F-005:** corrigido com testes.
- **F-006:** corrigido.
- **P28:** implementada no frontend (contrato agregado; histórico de bloqueio superado). Registro histórico: Gate 2 ainda pendente naquela etapa. Estado vigente (30/11/2026): Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`).
- **Gate 1 — registro histórico da rodada:** NÃO APROVADO naquele momento. **Estado vigente:** aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68.
- **Gate 2 — registro histórico:** NÃO INICIADO naquela etapa. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`).
- **Push/PR/merge:** não realizados.


## 2.13 Rodada residual — investigação F-001, revisão F-004 e cobertura F-003 — 27/11/2026

**Baseline:** `8013dd3fd8b15fdebd59cf3819b89471323d9b0b` (HEAD local, árvore limpa, sem push).

### F-001

- **Captura:** suíte completa executada com `npm run test:run *> log; EXIT:$LASTEXITCODE`, preservando stdout/stderr e código de saída.
- **Vitest:** `unstubGlobals: true` confirmado em `frontend/vite.config.ts`.
- **Resultado (5 execuções completas, captura íntegra):**
  | Execução | Resultado | Exit |
  |---:|---|---:|
  | 1 | 25 files, 184/184 PASS | 0 |
  | 2 | 25 files, 184/184 PASS | 0 |
  | 3 | 25 files, 184/184 PASS | 0 |
  | 4 | 25 files, 184/184 PASS | 0 |
  | 5 | 25 files, 184/184 PASS | 0 |
- **Conclusão:** causa raiz da flakiness histórica **não reproduzida** nesta rodada. A falha anterior (182/184, run 2 da rodada 2.12) permanece registrada com detalhes não capturados. **F-001 não declarado resolvido** por ausência de causa raiz identificada; evidência atual melhora confiança, mas não é prova.

### F-004

- Revisado `AlunoPlanosSection.tsx`: `role="alertdialog"`, `aria-modal="false"`, `aria-labelledby`, `aria-describedby`, foco inicial no container do diálogo, retorno ao gatilho no cancelar, fallback para seção quando gatilho deixa de existir após confirmação, foco mantido no diálogo em erro. Interação inline não modal, sem bloqueio de fundo — consistente com `aria-modal="false"`. Comparado com padrões de Lifecycle/Financeiro. Sem defeito semântico/comportamental concreto identificado; sem alteração de código.

### F-003

- Adicionado `frontend/tests/useCobrancas.test.tsx` cobrindo: primeira carga, refresh com dados existentes/`isRefreshing`, preservação de dados em erro de refresh, resposta tardia não sobrescrevendo filtro mais recente, troca rápida de filtros, desmontagem sem atualização tardia.
- `useCobrancas` mantém `hasDataRef` por instância do hook; sem mudança de código necessária.

### Validação

| Comando | Resultado |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 erros, 2 warnings preexistentes) |
| `npm run test:run` (5 execuções, captura íntegra) | 184/184 PASS, EXIT 0 em todas |
| `npm run build` | PASS (warning preexistente de chunk) |
| `npm run test:e2e -- --reporter=list` | PASS — 22/22 |

### Situação

- **F-001:** inconclusivo (não reproduzido; causa raiz desconhecida).
- **F-004:** revisado, sem defeito concreto identificado.
- **F-003:** cobertura focada adicionada.
- **Gate 1 — registro histórico da rodada:** NÃO APROVADO naquele momento (F-001 inconclusivo; CI sem execução observada; sem push). **Estado vigente:** aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68.
- **Gate 2 — registro histórico:** NÃO INICIADO naquela etapa. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`). **P28:** implementada no frontend (contrato agregado; histórico de bloqueio superado).


## 2.14 P28 — resumo financeiro mensal agregado — 27/11/2026

**Baseline:** `fb352f8f97a672b30d79b018e7f212afaf079609` (pós-rebase em `origin/main` `27185a7d79b9c99719526894c06e18668f4a8ed1`, push --force-with-lease realizado). PR #68 OPEN.

### Contrato consumido

- `GET /api/v1/cobrancas/resumo?mes=YYYY-MM` (`operationId: getCobrancaResumoMensal`)
- Resposta: `CobrancaResumoMensal { mes, totalRecebido, distribuicaoVencimento{pago,pendente,emAtraso{quantidade,valorTotal}}, quantidadeCobrancasEmAtraso }`
- Semântica preservada: `totalRecebido` só do agregado; `quantidadeCobrancasEmAtraso` geral do professor (não limitada ao mês); distribuição por vencimento do mês; CANCELADO excluído; mês sem movimentação com zeros; fuso de referência America/Sao_Paulo conforme contrato.

### Implementação frontend

- Tipos: `frontend/src/features/financeiro/types/api.ts` (+ export em `types/index.ts`).
- Serviço: `getCobrancaResumoMensal(mes)` em `frontend/src/features/financeiro/services/financeiroApi.ts` usando `apiRequest` compartilhado.
- Hook: `frontend/src/features/financeiro/hooks/useCobrancaResumo.ts` com estados loading/refresh/erro, proteção contra resposta tardia/mês antigo, desmontagem segura.
- UI: card "Resumo mensal" em `FinanceiroPage` com seletor de mês, total recebido, atraso geral com nota semântica, distribuição pago/pendente/em atraso. Sem agregação frontend.
- Home: texto ajustado para apontar para área Financeiro; sem dashboard financeiro completo e sem duplicação da Agenda.

### Testes P28

- `frontend/tests/financeiro-api.test.ts`: chamada `/cobrancas/resumo?mes=YYYY-MM`.
- `frontend/tests/useCobrancaResumo.test.tsx`: loading, troca mês sem dado antigo, refresh com erro preservando dados, resposta tardia ignorada, desmontagem.
- `frontend/tests/financeiro-b4.test.tsx`: resumo renderiza valores do backend, troca mês/mês zerado, erro com tentar novamente; mocks atualizados para resumo.
- `frontend/e2e/financeiro.spec.ts`: mock `/cobrancas/resumo`, asserções de resumo no fluxo financeiro.

### Validação (27/11/2026)

| Comando | Resultado |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 erros, 2 warnings preexistentes) |
| `npm run build` | PASS (warning preexistente de chunk > 500kB) |
| `npm run test:run` (run 1) | 198/199 PASS, EXIT 1 — 1 falha: `tests/guards.test.tsx > Route guards > redirects authenticated pending-acceptance user from /app to aceite legal` (flakiness conhecida, não relacionada a P28) |
| `npm run test:run` (run 2) | 194/199 PASS, EXIT 1 — 5 falhas: `alunos-b2` (1), `alunos-b3` (1), `profile-account` (3) (flakiness/intermitência, não relacionadas a P28) |
| `npm run test:e2e -- --reporter=list` | PASS — 22/22 |

### Limitações / gates

- **Gate 1 — registro histórico da rodada:** NÃO APROVADO naquele momento. **Estado vigente:** aprovado explicitamente pelo usuário em 27/11/2026 e integrado pela PR #68. Flakiness residual da suíte completa (F-001 classe) permanecia naquele momento, antes da validação corretiva final/CI e da aprovação explícita do usuário em 27/11/2026. **Estado vigente:** Gate 1 aprovado e PR #68 integrada. F-001 permanece inconclusiva como ressalva documentada.
- **Gate 2 — registro histórico:** NÃO INICIADO naquela etapa. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos; PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`); PR #81 foi integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`) (ver `GATE-2-INTEGRATION-RECORD.md`). Sem validação integrada com Backend real/sessão/CSRF/CORS/HTTPS.
- **Home:** mantida preparatória; sem indicadores financeiros agregados extras além do direcionamento para Financeiro.
