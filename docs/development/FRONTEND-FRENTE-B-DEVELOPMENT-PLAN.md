# Plano de desenvolvimento — Frente B (Alunos e Financeiro)

> **Status:** planejamento aprovado para detalhamento; implementação ainda não iniciada.  
> **Repositório:** `IsaqueCarlos28/Compasso`  
> **Branch única de implementação:** `feature/frontend-frente-b`  
> **Base da auditoria:** `bb7f7281fbf67534a05233b0bb4b782adf64f3ac` (`main`, 2026-11-26)  
> **Escopo desta etapa:** conclusão da Frente B no Frontend (Gate 1). A integração operacional com o Backend real pertence ao Gate 2.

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

## 2. Baseline da auditoria

### 2.1 Git e referência

A referência remota consultada para esta auditoria foi:

- Branch: `main`
- SHA: `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`
- Commit: `chore(deploy): prepara backend para hospedagem no Render (#64)`
- Parent: `9d26785667dfe1d63c3f2a24ffc0df103bbb97f9`

A comparação com a referência anterior `e10df8d` indicou dez commits de avanço, sem alterações relevantes nos módulos de Alunos ou Financeiro do Frontend.

**Limitação de ambiente:** a auditoria consultou refs e arquivos remotos pelo GitHub. Não executou `git fetch`, `git status`, `git worktree list` nem testes no clone local. Antes da implementação, esses comandos devem ser executados no ambiente de trabalho para verificar alterações locais, worktrees e branches. Não assumir que o estado local corresponde à referência remota.

### 2.2 Arquitetura existente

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

### 2.3 Reutilização recomendada

Reutilizar, após confirmar as assinaturas e o comportamento no checkout local:

- `frontend/src/services/api/client.ts`;
- `apiRequest` e `apiDownload`;
- Componentes compartilhados `Input`, `Button`, `Card`, `Badge`, `Notice` e primitivas de tabela;
- Padrões de organização da feature Agenda;
- Infraestrutura atual de testes e CI.

O cliente HTTP já trata cookies de sessão, CSRF, `application/problem+json`, HTTP 204 e downloads com `Content-Disposition`. Não criar um segundo cliente nem modificar a infraestrutura compartilhada sem evidência concreta de uma lacuna.

### 2.4 Protótipo da Lise

A branch `Front-end-Prototipo` é somente referência visual e de jornadas. As auditorias documental e adversarial concluem que não está aprovada para merge integral e que nenhum componente visual foi aprovado para cópia direta neste momento.

Não importar nem portar diretamente:

- `AppShell`, `hashRouter`, `ThemeProvider`;
- `screens/registry.ts`, `screens/definitions.ts`, `DynamicScreen.tsx`;
- `services/api/client.ts`, `services/api/endpoints.ts`, `services/api/integration.ts`;
- `DataTable.tsx`, `Fields.tsx`, `Modal.tsx`, `StatusBadge.tsx`, `statusTone.ts`.

Não fazer merge ou cherry-pick integral da branch. Reimplementar as jornadas na arquitetura da `main`, consultando o protótipo apenas como referência de composição, hierarquia de informação e experiência.

## 3. Arquitetura-alvo

### 3.1 Responsabilidades

**Shell existente:** roteamento, layouts, sidebar, navegação global, composição da aplicação e títulos das rotas.

**Feature Alunos:** páginas, componentes específicos, hooks, serviços e tipos de Alunos.

**Feature Financeiro:** páginas, componentes específicos, hooks, serviços e tipos financeiros.

**Cliente HTTP compartilhado:** transporte, sessão, CSRF, tratamento padronizado de respostas e downloads.

A Frente B não deve substituir o shell nem duplicar a Agenda ou seus indicadores.

### 3.2 Rotas propostas

| Rota | Responsabilidade | Etapa |
|---|---|---|
| `/app/alunos` | Listagem | B1 |
| `/app/alunos/novo` | Cadastro | B1 |
| `/app/alunos/:alunoId` | Ficha/consulta | B1 |
| `/app/financeiro` | Consulta financeira | B4 |

As rotas são compatíveis conceitualmente com o roteador administrativo existente, mas a configuração exata e a ordem entre rota estática e dinâmica devem ser confirmadas no checkout. A inclusão no roteador, sidebar e títulos globais deve ser coordenada com a implementação atual do shell e concentrada em B5, salvo necessidade mínima indispensável e previamente aprovada.

### 3.3 Estrutura sugerida para B1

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

## 4. Contratos e critérios de B1

O arquivo `docs/api/openapi.yaml` da referência auditada é a fonte de verdade. Antes de codificar cada operação, reler no checkout atual o path, método, parâmetros, schema, nulabilidade, códigos HTTP e exemplos. Não inferir payloads a partir apenas dos nomes das rotas.

| Requisito | Operação identificada | Critérios principais |
|---|---|---|
| P11 — Listagem | `GET /alunos` | Paginação, busca por nome, filtro de situação e ativo padrão conforme contrato |
| P12 — Cadastro | `POST /alunos` | Plano não obrigatório; data civil ISO; responsável legal conforme regra de idade |
| P13 — Consulta | `GET /alunos/{alunoId}` | Consulta estrita por ID; 404/erro sem fallback para outro aluno |
| P16 — Edição | `PATCH /alunos/{alunoId}` | JSON Merge Patch; omissão preserva; `null` limpa apenas quando permitido |

### 4.1 Listagem

- Usar os parâmetros documentados, incluindo paginação, busca e situação.
- Respeitar metadados retornados (`page`, `size`, `totalElements`, `totalPages`, `first`, `last`, conforme schema real).
- Manter estado ativo como padrão somente se confirmado no contrato.
- Exibir apenas campos que a resposta da listagem fornece.
- Não criar N+1 requests para preencher plano, próxima aula, cobrança ou outros dados ausentes da listagem.
- Separar estado inicial vazio de busca sem resultados.
- Implementar loading, erro, retry e paginação acessível.

### 4.2 Cadastro

- Não exigir plano no cadastro.
- Tratar `dataNascimento` como data civil `YYYY-MM-DD`; evitar conversões UTC que mudem o dia.
- Aplicar regra de responsável legal para menores de idade conforme especificação funcional e contrato.
- Não presumir que a validação condicional está integralmente expressa no OpenAPI.
- Mostrar erros de validação associados aos campos.

### 4.3 Consulta e edição

- Não utilizar fallback para primeiro item, cache de outro ID ou dado fictício como substituto de falha.
- PATCH deve preservar a semântica de JSON Merge Patch.
- Campo omitido significa não alterar; `null` significa limpar quando o contrato permitir.
- Evitar serializar formulário completo de forma que apague campos não editados.
- Testar explicitamente limpeza de campos opcionais e atualização de responsável legal.
- Tratar 400, 401, 403, 404, 409 e falhas de rede sem anunciar sucesso antecipado.

### 4.4 Serviços mínimos propostos

Nomes ilustrativos; adequar ao padrão de nomenclatura existente:

```ts
listAlunos(params)
createAluno(payload)
getAluno(alunoId)
patchAluno(alunoId, payload)
```

Os serviços devem chamar o cliente compartilhado e utilizar tipos derivados/conferidos contra o OpenAPI. Não duplicar tratamento de sessão, CSRF ou parsing de erro na feature.

## 5. Fatiamento da implementação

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

## 6. Estratégia de testes

### 6.1 Infraestrutura encontrada

A configuração existente inclui Vitest, React Testing Library, user-event, JSDOM, Playwright e Chromium. A CI do Frontend executa typecheck, lint, testes unitários/componentes, build e E2E.

Os testes atuais ficam sob `frontend/tests`; seguir a convenção de descoberta configurada, em vez de criar uma segunda estrutura paralela.

### 6.2 Matriz B1

| Camada | Cenários |
|---|---|
| Serviço | Método, URL, query params, headers, payload, resposta e erro |
| Listagem | Ativos/inativos, busca, paginação, vazio, sem resultados, loading, erro e retry |
| Cadastro | Adulto, menor, responsável obrigatório, data civil e validações |
| Consulta | ID correto, 404, 403, erro de rede; nenhum fallback |
| Edição | Patch parcial, omissão, `null`, campos opcionais e responsável |
| Acessibilidade | Labels, mensagens associadas, foco, teclado e semântica |
| E2E | Listar, buscar, paginar, cadastrar, abrir ficha e editar |

### 6.3 Regressão

Executar e preservar testes de:
- Autenticação e proteção de rotas;
- Conta, perfil e aceite legal;
- Página pública;
- Agenda e indicadores;
- Rotas e navegação existentes.

Não alterar a Agenda para acomodar Alunos ou Financeiro. Falhas preexistentes devem ser registradas e classificadas antes de atribuir regressão à Frente B.

### 6.4 Comandos e evidências

Usar scripts definidos no `frontend/package.json` e registrar comandos exatos e resultados. A CI atual contempla:

1. `npm ci`;
2. `npm run typecheck`;
3. `npm run lint`;
4. `npm run test:run`;
5. `npm run build`;
6. Instalação do Chromium;
7. `npm run test:e2e`.

Não declarar execução bem-sucedida sem logs/resultados observados. Testes locais com fixtures não comprovam integração real.

## 7. Gates de conclusão

### Gate 1 — Frente B concluída no escopo Frontend

Obrigatório:
- Telas e jornadas B1–B5 implementadas, exceto P28 enquanto não houver contrato;
- Serviços alinhados ao OpenAPI;
- Hooks e estados de interface;
- Fixtures/mocks fiéis aos contratos existentes;
- Testes unitários, de componentes e E2E locais;
- Responsividade e acessibilidade proporcional;
- Typecheck, lint e build aprovados;
- CI aprovada;
- Regressão da Frente A e Agenda aprovada ou divergências preexistentes claramente documentadas.

O Gate 1 não exige Backend real e não pode usar mocks para alegar persistência, autorização ou operações reais.

### Gate 2 — Estabilização integrada (etapa posterior)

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

## 8. Git e fluxo de trabalho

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

## 9. Sequência operacional

1. Confirmar estado local, fetch, SHA e baseline;
2. Implementar B1;
3. Parar e aguardar aprovação explícita do QA adversarial B1; corrigir e repetir QA se reprovado;
4. Implementar B2;
5. Parar e aguardar aprovação explícita do QA B2; corrigir e repetir QA se reprovado;
6. Implementar B3;
7. Parar e aguardar aprovação explícita do QA B3; corrigir e repetir QA se reprovado;
8. Implementar B4, mantendo P28 bloqueada;
9. Parar e aguardar aprovação explícita do QA B4; corrigir e repetir QA se reprovado;
10. Implementar B5;
11. Executar regressão abrangente e aguardar QA final do usuário;
12. Revisar diff, documentação, CI e apresentar relatório final do Gate 1.

Não começar a fatia seguinte enquanto a anterior não tiver relatório de QA e pendências explicitadas.

## 10. Riscos e decisões registradas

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

### Decisões do plano

1. Adotar `/app/alunos/novo` como rota de cadastro proposta, sujeita à conferência final da configuração do router.
2. Concentrar integração de shell, sidebar e Home em B5.
3. Atualizar referências de SHA nos documentos de planejamento quando houver revisão documental coordenada; não misturar atualização ampla de documentação com mudanças funcionais.
4. Manter P28 bloqueada até existir contrato agregado publicado e revisado.
5. Preservar P32 em N3 com senha.

## 11. Estado inicial e próximos passos

- Esta branch contém apenas o plano documental.
- Nenhuma implementação da Frente B foi iniciada.
- Nenhum teste foi executado como parte desta documentação.
- Nenhum Docker ou Backend real foi iniciado.
- Nenhuma alteração foi feita na `main`.
- Nenhum PR ou merge foi criado.

**Próxima atividade após aprovação:** preparação Git no ambiente de trabalho, confirmação do estado local e baseline. Depois disso, iniciar somente B1.
