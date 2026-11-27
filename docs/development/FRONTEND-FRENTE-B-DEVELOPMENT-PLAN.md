# Plano de desenvolvimento — Frente B (Alunos e Financeiro)

> **Status:** implementação B1–B5 presente na branch `feature/frontend-frente-b`; revisão final de QA em andamento. **Gate 1 NÃO aprovado.**  
> **Data de atualização:** 27/11/2026.  
> **Repositório:** `IsaqueCarlos28/Compasso`  
> **Branch de implementação:** `feature/frontend-frente-b`  
> **SHA remoto verificado:** `85cf257a2a611d8c0d409f8f5b25db8f0df3cae4` (`test(frontend): cobre concorrencia de refetch no useAluno`).  
> **Baseline da correção de concorrência:** `5622aa9dfab97188f64a4362dd75a9e4071921b3`; commit corretivo `85cf257`.  
> **Escopo:** implementação frontend B1–B5, revisão estática de QA, atualização documental e correções pendentes identificadas. Sem integração real, PR ou merge.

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
| B1 | P11/P12/P13/P16 — núcleo de Alunos | Implementada no código | Revisão técnica pelo agente; **aprovação explícita do usuário pendente** | Listagem, cadastro, ficha e edição com merge-patch; sem fallback por ID. |
| B2 | P14/P15/P49 — contexto, histórico e planos | Implementada no código | Revisão técnica pelo agente; **aprovação explícita do usuário pendente** | Histórico/cobranças paginados; planos com regras de periodicidade/encerramento. |
| B3 | P17/P18/P19 — ciclo de vida e privacidade | Implementada no código | Revisão técnica pelo agente; **aprovação explícita do usuário pendente** | Inativação/reativação/anonimização/exportação com confirmação/senha N3 conforme contrato; sem sucesso simulado. |
| B4 | P29/P30/P32/P50 — financeiro (P28 bloqueado) | Implementada no código | Revisão técnica pelo agente; **aprovação explícita do usuário pendente** | Cobranças paginadas, baixa/cancelamento por ID, exportação CSV N3 com senha. **P28 permanece bloqueado.** |
| B5 | Integração transversal | Implementada no código | Revisão técnica pelo agente; **aprovação explícita do usuário pendente** | Rotas/nav/sidebar/Home integrados; sem preview financeiro P28. |

### 2.2 Correções pós-QA aplicadas nesta atividade

1. **Troca de aluno na ficha (privacidade/consistência)** — `frontend/src/features/alunos/hooks/useAluno.ts`: o hook filtra o registro exposto pelo `alunoId` atual, mantém loading enquanto `settledId !== alunoId`, e invalida handlers de sucesso/erro/finally da execução anterior pelo cleanup (`active = false`). `refetch` provoca novo ciclo do efeito. A proteção do hook foi revisada estaticamente no SHA `85cf257`; nenhuma alteração de implementação foi necessária nessa correção.
2. **Teste A→B** — `frontend/tests/alunos.test.tsx`: cobre A carregado, navegação para B na mesma rota dinâmica, ausência dos dados de A durante o carregamento de B e apresentação de B após a resposta. O antigo ramo condicional de resposta atrasada de A foi removido porque não disparava uma segunda requisição e não exercitava concorrência real.
3. **Teste de concorrência no mesmo ID** — o teste `ignora resposta obsoleta quando refetch cria requisição concorrente para o mesmo aluno` cria duas Promises pendentes para A, resolve a segunda primeiro e a primeira depois, verificando o estado observável do hook (`aluno`, `isLoading` e `error`).
3. **Alinhamento de tipos ao OpenAPI** — `frontend/src/features/alunos/types/api.ts`: `AlunoApi` passou a ter `telefone`, `email`, `dataNascimento`, `observacoes`, `responsavelLegal` opcionais, alinhando ao schema `Aluno` (`required: [id, nome, ativo]`); `PlanoApi.encerradoEm/diaVencimento/prazoVencimentoDias` opcionais conforme schema `Plano/PlanoCreate` (campos não exigidos). `frontend/src/features/financeiro/types/api.ts`: `CobrancaBaixaRequest.formaPagamento` opcional, alinhando ao request body de `POST /cobrancas/{cobrancaId}/baixa` (`required: [recebidoEm]`). Ajustes de compatibilidade: `formatDate` aceita `undefined` onde campos opcionais podem ser exibidos.
4. **Observações menores de QA anterior** — `AlunosPage` usa `getApiErrorMessage`; e2e financeiro renomeado e com caso dedicado de cancelamento.

### 2.3 Divergência de contrato registrada (não alterada)

- **Achado recebido:** “`CobrancaApi` declara `situacao` como opcional, embora o schema `Cobranca` a exija”.
- **Verificação no OpenAPI (`docs/api/openapi.yaml`, schema `Cobranca`)**: `required` contém `[id, alunoId, planoId, aulaId, valor, periodoInicio, periodoFim, vencimentoEm, status, recebidoEm, formaPagamento]` e **não inclui `situacao`**. A propriedade `situacao` existe no schema, mas não é obrigatória.
- **Ação:** tipos mantidos com `situacao?` (alinhados ao OpenAPI atual). Nenhum contrato/schema foi alterado. Se o backend real exigir `situacao` ou houver decisão de tornar obrigatório, isso exige atualização contratual/decisão explícita.

### 2.4 Validação executada

| Comando | Resultado | Observações |
|---|---|---|
| `git status`, `git branch --show-current`, `git rev-parse HEAD`, `git worktree list`, `git branch -vv`, `git remote -v`, `git fetch origin` | PASS | Worktree `compasso-bootstrap-frente-b`, branch `feature/frontend-frente-b`, SHA inicial `6378a31`, árvore limpa antes das correções, up to date com origin. |
| `npm run typecheck` | PASS | Executado após correções de tipos/hook. |
| `npm run lint` | PASS com avisos preexistentes | 2 warnings preexistentes: `src/features/agenda/components/LessonCreatePanel.tsx` (`react-hooks/exhaustive-deps`) e `src/pages/professor/ProfilePage.tsx` (`react-hooks/exhaustive-deps`). Sem erros. |
| `npm run test:run` | PASS (conforme relatório local do responsável) | 25 arquivos, 168 testes aprovados no SHA `85cf257` (+1 teste de concorrência). Não houve execução independente nesta revisão. |
| `npm run build` | PASS | Build de produção concluído. |
| `npm run test:e2e -- --reporter=list` | PASS | 22 testes aprovados. Inclui Alunos, Financeiro (consulta/baixa, cancelamento, exportação CSV) e regressões Frente A/admin layout/smoke. |
| `npx vitest run tests/alunos.test.tsx` | PASS (conforme relatório local do responsável) | 8 testes aprovados; inclui A→B e concorrência de `refetch`. |

### 2.5 Testes não executados / limitações

- **Integração real com Backend/Docker/Gate 2:** não executada (fora do escopo; Gate 1 usa mocks/fixtures).
- **CI remota:** não comprovada. A consulta ao status/checks do commit `85cf257` não retornou verificações registradas; não classificar como CI aprovada nem como CI falha.
- **Acessibilidade manual completa:** não executada (Gate 2/QA manual).

### 2.6 Situação de P28, P32 e Gates

- **P28:** permanece **bloqueado**. Não existe endpoint agregado/contrato/índice composto no backend; a UI não inventa indicador, soma de páginas, prévia financeira ou fixture como contrato.
- **P32:** confirmação **N3 com senha** preservada para exportação CSV de cobranças; usa `apiDownload` e só reporta sucesso após download válido.
- **Gate 1:** **não aprovado**. Implementação e validações locais existem, mas falta aprovação explícita do QA/usuário e o fechamento formal do gate.
- **Gate 2:** **pendente**. Sem integração real com backend, sessão/CSRF/CORS/HTTPS reais, persistência/autorização real ou E2E integrado.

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

**Bloqueio P28:** indicadores financeiros agregados dependem de futura alteração no Backend (rota agregada e índice composto no banco). Não inventar endpoint, schema, cálculo ou fixture como se o contrato existisse. P28 e a prévia financeira correspondente na Home permanecem pendentes até o contrato ser publicado e revisado. B4 pode entregar os demais recursos com contrato disponível.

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

**Status: NÃO APROVADO.** Revisão explícita do usuário pendente. CI remota não confirmada nesta correção.

Obrigatório:
- [x] Telas e jornadas B1–B5 implementadas no código, exceto P28 enquanto não houver contrato;
- [x] Serviços alinhados ao OpenAPI (com divergência `Cobranca.situacao` registrada em 2.3);
- [x] Hooks e estados de interface;
- [x] Fixtures/mocks fiéis aos contratos existentes;
- [x] Testes unitários, de componentes e E2E locais executados (ver 2.4);
- [x] Responsividade e acessibilidade proporcional (conforme implementação atual; acessibilidade manual completa fica para Gate 2);
- [x] Typecheck, lint e build aprovados localmente;
- [ ] CI remota aprovada — não verificada nesta sessão;
- [x] Regressão da Frente A e Agenda executada localmente; warnings de lint preexistentes documentados.

O Gate 1 não exige Backend real e não pode usar mocks para alegar persistência, autorização ou operações reais. **Não declarar Gate 1 aprovado antes da revisão do usuário.**

### Gate 2 — Estabilização integrada (etapa posterior)

**Status: PENDENTE.** Não iniciado. Sem integração real presumida.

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
5. B4 implementado, revisado e commitado (P28 bloqueada).
6. B5 implementado, revisado e commitado.
7. Revisão de QA técnica pelo agente realizada; **aprovação explícita do usuário por etapa/Gate 1 ainda pendente**.
8. Correções pós-QA aplicadas nesta atividade: vazamento por troca de `:alunoId`, teste de regressão de rota, alinhamento de tipos ao OpenAPI, documentação e validação local.

### Próximos passos (aguardando usuário)

1. Revisão de QA do usuário sobre B1–B5 e correções pós-QA.
2. Confirmar decisão sobre divergência `Cobranca.situacao` (OpenAPI x achado) se necessário.
3. Verificar CI remota da branch.
4. Somente após aprovação explícita: declarar Gate 1 aprovado e seguir para abertura de PR final conforme política já definida.

Não começar nova etapa funcional enquanto a revisão de QA/correções pós-QA não for concluída.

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
| Vazamento de dados ao trocar `:alunoId` na mesma rota | Alta | `useAluno` expõe apenas aluno do ID atual; `isLoading` até settle do ID atual; teste de regressão de rota real |
| Divergência de contrato `Cobranca.situacao` (achado x OpenAPI) | Média | Tipo mantido alinhado ao OpenAPI atual; divergência registrada; sem alteração contratual unilateral |

### Decisões do plano

1. Adotar `/app/alunos/novo` como rota de cadastro proposta, sujeita à conferência final da configuração do router.
2. Concentrar integração de shell, sidebar e Home em B5.
3. Atualizar referências de SHA nos documentos de planejamento quando houver revisão documental coordenada; não misturar atualização ampla de documentação com mudanças funcionais.
4. Manter P28 bloqueada até existir contrato agregado publicado e revisado.
5. Preservar P32 em N3 com senha.


## 2.7 Revisão final de QA — 27/11/2026

**Referência revisada:** branch remota `feature/frontend-frente-b`, SHA `85cf257a2a611d8c0d409f8f5b25db8f0df3cae4`. A comparação com `main` (`bb7f7281fbf67534a05233b0bb4b782adf64f3ac`) indica 14 commits à frente e zero atrás. A revisão foi estática via GitHub; não houve checkout local nem execução independente dos testes nesta revisão.

**Achados encerrados:**

- A cobertura de concorrência de `useAluno` foi corrigida: duas requisições simultâneas para o mesmo ID são controladas por Promises manuais; a resposta mais recente é aplicada antes da antiga; o teste verifica que a antiga não substitui o estado atualizado.
- O teste A→B continua cobrindo a troca de ID na mesma rota, sem dados cadastrais do aluno anterior durante o carregamento do próximo.
- A revisão anterior de tipos de Aluno, Plano e Cobrança permanece coerente com os schemas OpenAPI inspecionados; `Cobranca.situacao` não está na lista `required`; `formaPagamento` é opcional e nullable no request de baixa.

**Achado bloqueante novo — estado local associado ao aluno não é reinicializado ao trocar `:alunoId`:**

- `AlunoDetailPage` mantém estado local (`tab`, `isEditing`, `serverError`, `serverFieldErrors` e `notice`) enquanto o React Router reutiliza o mesmo elemento de rota dinâmica.
- Se a ficha de A estiver em edição e a navegação ocorrer para B sem desmontar a página, `AlunoForm` pode permanecer montado com os valores locais de A, embora receba `initialValue` de B. Como o formulário inicializa seu estado apenas na montagem, existe risco de submeter dados de A como alterações de B.
- `AlunoLifecycleSection` também mantém estado local de prévias/confirmações. Uma prévia carregada para A pode permanecer associada à instância do componente quando a rota passa para B; a ação posterior usa o `aluno.id` atual, podendo aplicar em B uma confirmação que foi apresentada para A.
- `useAlunoHistorico`, `useAlunoCobrancas` e `usePlanosAluno` mantêm dados anteriores no estado quando o `alunoId` muda. A proteção `active` impede resposta tardia, mas não filtra imediatamente os dados já armazenados pelo novo ID; a renderização pode reutilizar dados antigos antes de o efeito atualizar `isLoading`.
- O teste A→B atual cobre apenas a troca na aba padrão, sem formulário de edição aberto, prévia sensível aberta ou abas de histórico/cobranças/planos selecionadas. Portanto, não cobre esses estados persistentes.

**Classificação:** alta — risco de contaminação entre fichas e de operação confirmada com prévia de outro aluno. **Gate 1 permanece bloqueado** até que os estados dependentes do aluno sejam resetados/remontados por ID e existam testes de regressão para os cenários descritos.

**Correção recomendada para a próxima atividade:** tratar a identidade do aluno como limite de ciclo de vida da UI. Ao mudar `alunoId`, desmontar/remontar ou limpar explicitamente formulários, prévias, confirmações, erros e notices; filtrar dados dos hooks de histórico/cobranças/planos pelo ID atual ou limpá-los imediatamente. Adicionar testes que naveguem A→B na mesma rota com: (a) edição aberta; (b) prévia de inativação/anonimização aberta; (c) aba de histórico, cobranças ou planos ativa e dados de A carregados. Verificar que nenhum dado/ação de A permanece associado a B e que não é possível enviar payload de A para B.

**Demais limitações:** Gate 2 não executado; P28 continua bloqueado pela futura rota agregada e índice composto no Backend; acessibilidade manual completa não foi executada; status CI remoto não comprovado. Os resultados locais (168 unitários, 22 E2E, typecheck, lint e build) são registrados como informação do relatório fornecido pelo responsável, não como execução independente desta revisão.