# Plano temporÃ¡rio â€” IntegraÃ§Ã£o real Frontend + Backend (Gate 2)

> **Status:** documento temporÃ¡rio de planejamento; nÃ£o autoriza implementaÃ§Ã£o nem substitui as fontes de verdade do projeto.
> **Data-base:** 28/11/2026.
> **Branch:** docs/gate-2-frontend-backend-integration-plan.
> **Base:** main em 407659ded6573474846aab0f108b4eca308d88a3 (apÃ³s merge do PR #73).
> **Destino documental:** apÃ³s aprovaÃ§Ã£o, extrair decisÃµes durÃ¡veis para frontend/DEVELOPMENT-PLAN.md e documentos especializados existentes. Este arquivo temporÃ¡rio deverÃ¡ ser removido em uma etapa documental explÃ­cita.

---

## 1. Contexto e decisÃµes estabelecidas

- As implementaÃ§Ãµes das Frentes A, B e C estÃ£o integradas Ã  main e foram validadas no escopo de preparaÃ§Ã£o com mocks.
- Isso nÃ£o equivale Ã  aprovaÃ§Ã£o formal do Gate 1: frontend/DEVELOPMENT-PLAN.md mantÃ©m essa aprovaÃ§Ã£o pendente, e o plano especÃ­fico da Frente B tambÃ©m registra Gate 1 como nÃ£o aprovado. O avanÃ§o do planejamento do Gate 2 nÃ£o altera esse status.
- O Backend estÃ¡ concluÃ­do para o MVP e possui endpoints, seguranÃ§a, regras de negÃ³cio e contrato OpenAPI no repositÃ³rio.
- A homologaÃ§Ã£o anterior com mocks nÃ£o comprova integraÃ§Ã£o real Frontendâ€“Backend.
- A prioridade passa a ser funcionamento ponta a ponta com dados reais.
- Pequenas pendÃªncias visuais, de responsividade e acessibilidade que nÃ£o impeÃ§am fluxos funcionais permanecem registradas para etapa posterior; nÃ£o devem bloquear o inÃ­cio do Gate 2.
- NÃ£o introduzir JWT: a autenticaÃ§Ã£o do Backend Ã© stateful, baseada em sessÃ£o.
- NÃ£o remover mocks nem fixtures antes de comprovar a integraÃ§Ã£o correspondente.
- NÃ£o alterar regras de negÃ³cio, endpoints, migrations ou contrato para acomodar o Frontend sem evidÃªncia tÃ©cnica e aprovaÃ§Ã£o.
- A IA local serÃ¡ utilizada posteriormente como implementadora, a partir de prompts especÃ­ficos. Esta fase Ã© de auditoria e planejamento.

## 2. Estado de referÃªncia do repositÃ³rio

### 2.1 Git

InspeÃ§Ã£o local informada em 28/11/2026:

- Worktree principal: C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap.
- Branch: main, upstream origin/main.
- HEAD local apÃ³s fast-forward: 407659ded6573474846aab0f108b4eca308d88a3.
- Working tree limpo.
- origin/main alinhada com o HEAD local (0 commits ahead / 0 behind).
- Worktree compasso-bootstrap-frontend-r1-homologation-corrections removida com autorizaÃ§Ã£o.
- Branch fix/frontend-r1-homologation-corrections preservada; nÃ£o foi excluÃ­da.

A referÃªncia remota main foi conferida novamente durante a criaÃ§Ã£o deste plano e permaneceu em 407659ded6573474846aab0f108b4eca308d88a3.

### 2.2 Fontes de referÃªncia

- Plano principal do Frontend: frontend/DEVELOPMENT-PLAN.md.
- Contrato: docs/api/openapi.yaml e docs/api/README.md.
- Arquitetura Backend: docs/architecture/BACKEND-ARCHITECTURE.md e documentos especializados existentes.
- Deploy: docs/development/DEPLOYMENT-DOCKER-CD.md.
- Plano da Frente B: docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md.
- DecisÃµes de seguranÃ§a: SDAs existentes, especialmente SDA-007.
- Notion: jornadas funcionais, integraÃ§Ã£o Agendaâ€“Financeiroâ€“Aluno, andamento/pendÃªncias e SDA-007.

Em caso de divergÃªncia, requisitos, regras de negÃ³cio aprovadas, implementaÃ§Ã£o efetiva do Backend e contrato OpenAPI devem ser comparados explicitamente. NÃ£o assumir que documentaÃ§Ã£o ou mocks provam comportamento executado.

## 3. DiagnÃ³stico tÃ©cnico preliminar

### 3.1 Arquitetura de comunicaÃ§Ã£o do Frontend

Foi identificada uma base de comunicaÃ§Ã£o jÃ¡ estruturada:

- Cliente HTTP centralizado em frontend/src/services/api/client.ts.
- Base URL configurÃ¡vel por VITE_API_BASE_URL, cujo default no cÃ³digo Ã© /api/v1 (relativo Ã  origem atual).
- frontend/.env.example define VITE_API_BASE_URL=http://localhost:8080/api/v1 para desenvolvimento com Vite e Backend acessÃ­vel diretamente na porta 8080. Essa URL Ã© incorporada ao bundle e nÃ£o deve ser reutilizada no build de hospedagem.
- vite.config.ts nÃ£o configura proxy de API. Portanto, com Vite, a variÃ¡vel de ambiente precisa apontar explicitamente ao Backend; sem ela, /api/v1 serÃ¡ resolvido na origem do Vite.
- O modo Docker full-stack jÃ¡ estÃ¡ documentado e implementado: compose.fullstack.yaml publica o Nginx do Frontend em http://localhost:8080, e frontend/nginx.conf encaminha /api e /api/* ao serviÃ§o Backend. Nesse modo, o default relativo /api/v1 produz comunicaÃ§Ã£o same-origin.
- credentials: include para envio de cookies.
- Leitura do cookie XSRF-TOKEN e envio do header X-XSRF-TOKEN em operaÃ§Ãµes mutÃ¡veis.
- Tratamento de respostas sem corpo (204), erros e downloads CSV.
- ServiÃ§os separados por domÃ­nio em frontend/src/services/api/ e frontend/src/features/*/services/.
- Hooks e tipos especÃ­ficos por funcionalidade.
- SessionProvider e guardas de navegaÃ§Ã£o.

A arquitetura existente deve ser validada e evoluÃ­da incrementalmente. NÃ£o hÃ¡ justificativa preliminar para substituir o cliente HTTP nem introduzir outra biblioteca de estado/requisiÃ§Ãµes sem necessidade comprovada.

### 3.2 Mapeamento preliminar de mÃ³dulos

| DomÃ­nio | Estruturas identificadas no Frontend | FamÃ­lias de endpoints do Backend/contrato | ObservaÃ§Ã£o |
|---|---|---|---|
| AutenticaÃ§Ã£o e sessÃ£o | auth.ts, SessionProvider, guards | /auth/* | Base existente; precisa homologaÃ§Ã£o real |
| Aceite legal | legal.ts, guard legal | /legal/acceptances | Validar bloqueio e retorno ao fluxo |
| Professor/perfil | professor.ts | /professor | Validar DTOs e atualizaÃ§Ã£o |
| Alunos | alunosApi.ts e hooks de alunos | /alunos/* | CRUD, histÃ³rico, inativaÃ§Ã£o, reativaÃ§Ã£o e exportaÃ§Ã£o |
| Planos | serviÃ§os/hooks associados a alunos | /alunos/{alunoId}/planos, /planos/* | Validar ciclo e efeitos de negÃ³cio |
| Agenda | agendaApi.ts, hooks de aulas | /aulas/* | Validar paginaÃ§Ã£o, filtros, prÃ©vias e mutaÃ§Ãµes |
| Financeiro | financeiroApi.ts e hooks | /cobrancas/* | Validar resumo, filtros, baixa, cancelamento e CSV |
| PÃ¡gina pÃºblica | public-page.ts | /publico/* | Separar endpoints administrativos e pÃºblicos |
| Indicadores pÃºblicos | hook de indicadores | /publico/indicadores e eventos pÃºblicos | Escopo limitado a visitas e cliques no CTA WhatsApp |
| ExportaÃ§Ã£o da conta | account.ts | /account/exportacao | Validar CSV e reautenticaÃ§Ã£o |
| Encerramento da conta | serviÃ§o ainda nÃ£o identificado | /account/encerramento | Lacuna no Frontend; operaÃ§Ã£o sensÃ­vel |

A tabela Ã© um mapa de domÃ­nios, nÃ£o uma declaraÃ§Ã£o de equivalÃªncia completa de DTOs. Para cada etapa, conferir mÃ©todo, path, query, headers, status HTTP, request/response schema, regras de autorizaÃ§Ã£o e implementaÃ§Ã£o efetiva no controller/service do Backend.

### 3.3 SeguranÃ§a e sessÃ£o

O Backend utiliza sessÃ£o HTTP stateful e CSRF por cookie/header:

- Cookie de sessÃ£o JSESSIONID (HttpOnly).
- Cookie CSRF XSRF-TOKEN.
- Header X-XSRF-TOKEN nas operaÃ§Ãµes protegidas.
- credentials: include no cliente Frontend.
- CORS com origens explÃ­citas e credenciais. SecurityConfig permite Content-Type, Accept e X-XSRF-TOKEN, e atualmente expÃµe somente X-Request-Id ao JavaScript.
- Content-Disposition nÃ£o estÃ¡ na lista de exposedHeaders. Em chamadas cross-origin, o navegador nÃ£o permite que o Frontend leia esse header para obter o nome do CSV. O conteÃºdo do download pode funcionar mesmo assim; a leitura do nome do arquivo, nÃ£o. Em same-origin via Nginx esse bloqueio CORS nÃ£o se aplica. Se o modo Vite cross-origin for suportado como fluxo de homologaÃ§Ã£o, serÃ¡ necessÃ¡rio decidir e aprovar a exposiÃ§Ã£o do header no Backend.
- SessionProvider executa GET /auth/me na inicializaÃ§Ã£o. A resposta 401 define o estado anÃ´nimo; isso nÃ£o comprova, por si sÃ³, que o token CSRF foi obtido de forma compatÃ­vel com a orientaÃ§Ã£o documental para clientes anÃ´nimos.
- O Backend possui CsrfCookieFilter, que forÃ§a a resoluÃ§Ã£o do token CSRF em toda requisiÃ§Ã£o, e CookieCsrfTokenRepository com cookie XSRF-TOKEN, HttpOnly=false e Path=/. A documentaÃ§Ã£o da API orienta clientes anÃ´nimos a obter o cookie por uma rota pÃºblica GET, enquanto clientes autenticados podem usar /auth/me. A diferenÃ§a entre essa orientaÃ§Ã£o e o filtro global precisa ser validada por teste HTTP real, inclusive na resposta 401 de /auth/me; nÃ£o presumir nem alterar o fluxo antes dessa verificaÃ§Ã£o.
- Login, logout e operaÃ§Ãµes sensÃ­veis precisam ser observados com a sessÃ£o real.

NÃ£o utilizar JWT nem adicionar Bearer Token.

Pontos a validar durante a fundaÃ§Ã£o:
1. ObtenÃ§Ã£o e renovaÃ§Ã£o do CSRF antes/depois do login.
2. Cookies efetivamente enviados em chamadas cross-origin no ambiente local.
3. Logout e invalidaÃ§Ã£o da sessÃ£o no servidor.
4. ExpiraÃ§Ã£o por inatividade e resposta 401.
5. DiferenÃ§a entre sessÃ£o invÃ¡lida (401) e indisponibilidade/erro de servidor; falha de rede nÃ£o pode ser tratada como usuÃ¡rio anÃ´nimo.
6. CORS, preflight e headers expostos.
7. ReautenticaÃ§Ã£o em operaÃ§Ãµes sensÃ­veis.
8. Aceite legal e bloqueio de rotas.
9. ConfiguraÃ§Ã£o Secure/SameSite em HTTPS e topologia de deploy.

A inspeÃ§Ã£o do cÃ³digo confirmou que SessionProvider.refresh() trata 401 como anÃ´nimo, mas tambÃ©m define status='anonymous' para qualquer outro erro, guardando a mensagem em error. O cliente HTTP central (sendApiRequest) apenas lanÃ§a ApiError; ele nÃ£o notifica o SessionProvider quando uma chamada posterior recebe 401. Assim, falhas de rede/5xx podem levar o estado de sessÃ£o a ser representado como anÃ´nimo durante a inicializaÃ§Ã£o, e um 401 ocorrido depois da inicializaÃ§Ã£o nÃ£o possui sincronizaÃ§Ã£o global comprovada. Corrigir isso sem confundir indisponibilidade da API com logout real.

O download CSV utiliza Content-Disposition para obter o nome do arquivo. A configuraÃ§Ã£o atual de SecurityConfig expÃµe `X-Request-Id`, `Content-Disposition` e `Retry-After` em CORS. Portanto, a leitura do nome do arquivo nÃ£o depende de uma alteraÃ§Ã£o adicional de exposedHeaders para o modo Vite cross-origin planejado. Ainda Ã© necessÃ¡rio validar em navegador real, durante G2.7, o fluxo completo de preflight, cookies, sessÃ£o/CSRF e download.

### 3.4 Topologia e modos de execuÃ§Ã£o

A decisÃ£o para esta etapa estÃ¡ definida:

1. **Desenvolvimento local inicial â€” Vite + Backend direto (cross-origin):** Vite serve o Frontend em http://localhost:5173 e o cliente aponta para http://localhost:8080/api/v1 por meio de VITE_API_BASE_URL. O vite.config.ts nÃ£o possui proxy de API. Esse serÃ¡ o primeiro modo homologado, mantendo Frontend e Backend como processos independentes. Exige CORS com credenciais e cookies compatÃ­veis com as origens locais.
2. **Deploy/apresentaÃ§Ã£o â€” configuraÃ§Ã£o especÃ­fica a validar em seguida:** apÃ³s a integraÃ§Ã£o local estar funcional, configurar e homologar a topologia de publicaÃ§Ã£o escolhida. A alternativa Vercel + Render com proxy same-origin permanece candidata, nÃ£o uma configuraÃ§Ã£o jÃ¡ validada.
3. **Docker Compose full-stack local (same-origin):** permanece como modo adicional jÃ¡ existente. Frontend/Nginx Ã© servido em http://localhost:8080 e encaminha /api e /api/* ao Backend dentro da rede Compose. O cliente usa o default relativo /api/v1. O overlay configura CORS_ALLOWED_ORIGINS=http://localhost:8080, SESSION_COOKIE_SECURE=false e SESSION_COOKIE_SAME_SITE=lax para esse cenÃ¡rio HTTP local. NÃ£o Ã© o primeiro modo de desenvolvimento escolhido.

**Banco de dados:** o PostgreSQL utilizado serÃ¡ o projeto Supabase jÃ¡ existente e documentado como ambiente de desenvolvimento e testes do Compasso. NÃ£o criar outro projeto Supabase nem provisionar PostgreSQL local/descartÃ¡vel para esta integraÃ§Ã£o. A mesma base serÃ¡ utilizada pelo desenvolvimento local e, quando aplicÃ¡vel, pelo Compose full-stack, respeitando a configuraÃ§Ã£o de conexÃ£o e migrations jÃ¡ estabelecida no projeto.

O runbook docs/development/DEPLOYMENT-DOCKER-CD.md confirma que o Compose full-stack utiliza o Supabase de desenvolvimento externo e mantÃ©m FLYWAY_ENABLED=false. Isso deve ser preservado e entendido como caracterÃ­stica da configuraÃ§Ã£o atual; nÃ£o Ã© motivo para criar outro banco. Antes de executar a suÃ­te integrada, controlar a massa de teste, utilizar contas/registros fictÃ­cios identificÃ¡veis e evitar operaÃ§Ãµes destrutivas sobre dados compartilhados. OperaÃ§Ãµes irreversÃ­veis, especialmente encerramento de conta e anonimizaÃ§Ã£o, devem usar contas descartÃ¡veis de teste e seguir procedimento previamente revisado.

A topologia candidata de hospedagem continua sendo Vercel + Render com proxy same-origin, ainda nÃ£o homologada. A alternativa de navegador cross-site direto precisa de revisÃ£o prÃ³pria de CORS, SameSite, Secure e cookies. NÃ£o assumir que SameSite=None Ã© sempre necessÃ¡rio: depende da topologia efetiva.

A preparaÃ§Ã£o de deploy ocorrerÃ¡ logo apÃ³s a integraÃ§Ã£o local funcional e validada. NÃ£o provisionar nem alterar deploy antes dessa etapa.

## 4. Incompatibilidades, riscos e lacunas observados

| ID | Achado confirmado ou questÃ£o em aberto | ClassificaÃ§Ã£o | Tratamento proposto |
|---|---|---|---|
| G2-01 | Vite usa URL absoluta no .env.example, o default do cliente Ã© relativo e nÃ£o hÃ¡ proxy no vite.config.ts; o Compose full-stack oferece same-origin via Nginx | DecisÃ£o local resolvida | ComeÃ§ar com Vite + Backend direto (cross-origin); configurar e homologar o deploy logo depois da integraÃ§Ã£o local |
| G2-02 | Encerramento de conta existe no Backend/contrato, mas nÃ£o foi identificado serviÃ§o Frontend correspondente em frontend/src/services/api/account.ts; o fluxo de interface permanece pendente/desabilitado no estado auditado | Lacuna funcional importante | Implementar no domÃ­nio Conta na etapa final, apÃ³s validar confirmaÃ§Ã£o e reautenticaÃ§Ã£o |
| G2-03 | frontend/e2e/frente-a.spec.ts simula 409 para cadastro duplicado e 201 para cadastro bem-sucedido; o OpenAPI e frontend/tests/auth-pages.test.tsx usam 202 para a resposta genÃ©rica | Incompatibilidade confirmada de fixtures E2E com o contrato | Corrigir fixtures para refletir 202; nÃ£o alterar contrato nem inferir defeito no Backend |
| G2-04 | getAlunoNome() converte qualquer erro em null; useAgendaLessons converte falhas de listAlunosResumo e listModalidadesResumo em arrays vazias; fetchLessonDetails tambÃ©m oculta falha de modalidades | Risco confirmado de mascarar falhas/dependÃªncias incompletas | Distinguir vazio legÃ­timo, erro e dados parciais durante integraÃ§Ã£o da Agenda |
| G2-05 | Os testes Playwright inspecionados interceptam /api/v1/** com page.route; playwright.config.ts inicia apenas o servidor Vite Preview e nÃ£o sobe Backend | Bloqueador para declarar Gate 2 concluÃ­do, nÃ£o para comeÃ§ar a integraÃ§Ã£o | Criar suÃ­te integrada separada, sem interceptar a API alvo, apontando para ambiente isolado |
| G2-06 | Paridade integral OpenAPI Ã— implementaÃ§Ã£o Ã— DTOs consumidos ainda nÃ£o foi demonstrada endpoint a endpoint | DependÃªncia importante | Auditoria de contrato por fluxo antes/depois da integraÃ§Ã£o de cada mÃ³dulo |
| G2-07 | Timeout, cancelamento e retry centralizados nÃ£o foram identificados no cliente HTTP | Melhoria a avaliar, nÃ£o bloqueador geral | Avaliar por caso; nÃ£o adicionar retry indiscriminado em operaÃ§Ãµes mutÃ¡veis |
| G2-08 | FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md ainda descreve PR #68 como aberta/sem merge, enquanto frontend/DEVELOPMENT-PLAN.md registra a integraÃ§Ã£o; hÃ¡ trechos histÃ³ricos que apresentam etapas jÃ¡ concluÃ­das como futuras | PendÃªncia documental confirmada | Atualizar status atual e marcar etapas antigas como histÃ³rico, preservando evidÃªncias |
| G2-09 | SessionProvider.refresh() representa qualquer falha nÃ£o-401 como anonymous; chamadas posteriores com 401 nÃ£o atualizam globalmente o contexto de sessÃ£o | Risco confirmado de estado de autenticaÃ§Ã£o incorreto/inconsistente | Definir polÃ­tica central de sessÃ£o e erro, com testes de 401, rede e 5xx |
| G2-10 | O diagnÃ³stico inicial registrou ausÃªncia de Content-Disposition em exposedHeaders, mas a configuraÃ§Ã£o atual de SecurityConfig expÃµe X-Request-Id, Content-Disposition e Retry-After | Achado histÃ³rico superado pela configuraÃ§Ã£o atual; validar o comportamento integrado | NÃ£o Ã© necessÃ¡ria nova alteraÃ§Ã£o de exposedHeaders para esse header; confirmar leitura real no navegador durante G2.7 |
| G2-11 | O Backend CsrfCookieFilter resolve o token em toda requisiÃ§Ã£o, mas docs/api/README.md orienta clientes anÃ´nimos a obter o cookie por GET pÃºblico e autenticados por /auth/me | QuestÃ£o de comportamento/documentaÃ§Ã£o a reconciliar | Testar se GET anÃ´nimo /auth/me (401) tambÃ©m emite cookie; manter a orientaÃ§Ã£o pÃºblica atÃ© haver evidÃªncia e atualizar docs somente apÃ³s confirmaÃ§Ã£o |
| G2-12 | O ambiente local e o Compose full-stack utilizam o projeto Supabase jÃ¡ definido como banco de desenvolvimento e testes | DecisÃ£o de arquitetura confirmada; exige disciplina com dados compartilhados | Reutilizar o Supabase existente, sem criar outro projeto ou PostgreSQL local; usar contas/registros fictÃ­cios, controlar a massa de teste e restringir operaÃ§Ãµes irreversÃ­veis a contas descartÃ¡veis |

ClassificaÃ§Ãµes devem ser revisadas com inspeÃ§Ã£o local do cÃ³digo e evidÃªncia de execuÃ§Ã£o antes de converter riscos em defeitos confirmados.

## 5. PrincÃ­pios de integraÃ§Ã£o

1. Uma etapa por domÃ­nio/fluxo, com dependÃªncias explÃ­citas.
2. Antes de alterar um serviÃ§o, comparar o DTO Frontend com schema OpenAPI e implementaÃ§Ã£o do Backend.
3. NÃ£o criar endpoint, campo, status ou regra por suposiÃ§Ã£o.
4. NÃ£o adaptar silenciosamente incompatibilidades de contrato no Frontend.
5. Preservar fixtures e testes com mocks para testes unitÃ¡rios, componentes e E2E isolados.
6. Adicionar testes integrados reais sem transformar toda a suÃ­te em dependente do Backend.
7. Utilizar dados fictÃ­cios e o projeto Supabase existente, jÃ¡ definido como banco de desenvolvimento e testes, com controle da massa de dados e das contas utilizadas.
8. NÃ£o executar encerramento de conta, anonimizaÃ§Ã£o ou outras operaÃ§Ãµes irreversÃ­veis em dados reais.
9. Toda operaÃ§Ã£o sensÃ­vel deve seguir a reautenticaÃ§Ã£o, confirmaÃ§Ã£o e regras existentes no Backend.
10. Registrar defeitos visuais/acessibilidade nÃ£o bloqueadores no plano principal ou registro de pendÃªncias jÃ¡ existente, sem criar listas paralelas.
11. Atualizar documentaÃ§Ã£o junto com cada etapa aceita.
12. NÃ£o fazer merge/deploy sem revisÃ£o, checks verdes e aprovaÃ§Ã£o do responsÃ¡vel.

## 6. Ordem proposta de execuÃ§Ã£o

### Gate 2.0 â€” FundaÃ§Ã£o de comunicaÃ§Ã£o e seguranÃ§a

**Escopo**
- Homologar o modo local jÃ¡ escolhido: Vite cross-origin com VITE_API_BASE_URL e Backend direto, incluindo CORS e cookies. O Compose full-stack same-origin via Nginx permanece como modo adicional, nÃ£o como alternativa ainda pendente de decisÃ£o. Para testes integrados, preparar ambiente controlado e contas descartÃ¡veis, preservando o Supabase de desenvolvimento existente.
- Revisar configuraÃ§Ã£o de ambiente e base URL em ambos os modos.
- Homologar cliente HTTP, cookies, credenciais e CSRF, incluindo o bootstrap anÃ´nimo e a emissÃ£o do cookie em respostas 401.
- Validar CORS/preflight local; se cross-origin, validar exposiÃ§Ã£o de Content-Disposition para nome de CSV.
- Validar login, logout, consulta de sessÃ£o e expiraÃ§Ã£o.
- Definir tratamento consistente de 401, falha de rede e 5xx.
- Confirmar leitura de headers e downloads.

**CritÃ©rios de aceite**
- Login e logout funcionam contra Backend real.
- SessÃ£o persiste apÃ³s navegaÃ§Ã£o/reload conforme comportamento do Backend.
- RequisiÃ§Ãµes mutÃ¡veis passam pela validaÃ§Ã£o CSRF.
- SessÃ£o invÃ¡lida Ã© distinguida de indisponibilidade da API; 401 posterior Ã  inicializaÃ§Ã£o atualiza corretamente o contexto de sessÃ£o.
- Cliente anÃ´nimo obtÃ©m CSRF conforme contrato e comportamento efetivo confirmado do Backend.
- No modo cross-origin, headers necessÃ¡rios ao Frontend (incluindo Content-Disposition para nome de CSV) sÃ£o legÃ­veis; no modo same-origin, downloads tambÃ©m sÃ£o validados.
- Nenhum JWT/Bearer foi introduzido.
- Testes automatizados cobrem sucesso, 401, 403/CSRF, 5xx e falha de rede.

### Gate 2.1 â€” Identidade, professor e aceite legal

**Escopo**
- Cadastro e verificaÃ§Ã£o de e-mail.
- Reenvio de verificaÃ§Ã£o.
- RecuperaÃ§Ã£o e redefiniÃ§Ã£o de senha.
- Consulta/ediÃ§Ã£o do professor.
- Aceite legal e guardas de navegaÃ§Ã£o.

**CritÃ©rios de aceite**
- DTOs e status coincidem com contrato e implementaÃ§Ã£o.
- Fluxo de conta nÃ£o verificada e aceite pendente respeita filtros do Backend.
- Estados de loading, sucesso, erro e repetiÃ§Ã£o sÃ£o coerentes.
- Fluxos crÃ­ticos cobertos por E2E integrado com conta descartÃ¡vel.

### Gate 2.2 â€” Alunos e planos

**Escopo**
- Listagem, busca, paginaÃ§Ã£o e detalhes.
- Cadastro e ediÃ§Ã£o.
- HistÃ³rico de aulas.
- Planos: consulta, criaÃ§Ã£o/ediÃ§Ã£o e encerramento.
- Estados vazios e erros.
- OperaÃ§Ãµes de inativaÃ§Ã£o/reativaÃ§Ã£o conforme escopo de produto.

**CritÃ©rios de aceite**
- PersistÃªncia e leitura apÃ³s reload confirmadas.
- Filtros/paginaÃ§Ã£o correspondem ao contrato.
- Regras de aluno inativo e plano sÃ£o respeitadas.
- Falhas nÃ£o sÃ£o apresentadas como listas vazias.
- Sem vazamento entre professores/tenants.

### Gate 2.3 â€” Financeiro

**Escopo**
- Listagem e filtros de cobranÃ§as.
- Resumo mensal.
- Baixa e cancelamento.
- ExportaÃ§Ã£o mensal CSV.

**CritÃ©rios de aceite**
- Estados PAGO/PENDENTE/CANCELADO exibidos de acordo com a API.
- Filtros e resumo conferem com dados persistidos.
- Baixa/cancelamento respeitam transiÃ§Ãµes vÃ¡lidas e proteÃ§Ã£o contra repetiÃ§Ã£o.
- CSV e nome de arquivo sÃ£o validados.

### Gate 2.4 â€” Agenda e fluxo transacional

**Escopo**
- Listagem paginada e filtros.
- PrÃ©via/criaÃ§Ã£o de aulas.
- EdiÃ§Ã£o, remarcaÃ§Ã£o, cancelamento e status.
- IntegraÃ§Ã£o com alunos, planos e cobranÃ§as.
- ConcorrÃªncia e atualizaÃ§Ãµes apÃ³s mutaÃ§Ãµes.

**CritÃ©rios de aceite**
- Ciclo aluno â†’ plano â†’ aula â†’ cobranÃ§a validado com dados de teste.
- Regras de negÃ³cio e transiÃ§Ãµes do Backend respeitadas.
- PrÃ©via e resultado efetivo sÃ£o coerentes.
- Erros de dependÃªncias nÃ£o sÃ£o ocultados.
- OperaÃ§Ãµes concorrentes e repetidas tÃªm comportamento previsÃ­vel.

### Gate 2.5 â€” PÃ¡gina pÃºblica e indicadores

**Escopo**
- Consultar/editar perfil pÃºblico.
- PrÃ©via local e publicaÃ§Ã£o.
- Consulta pÃºblica por slug.
- Registro de visitas e cliques no CTA WhatsApp.
- Indicadores administrativos.

**CritÃ©rios de aceite**
- PÃ¡gina pÃºblica Ã© acessÃ­vel sem sessÃ£o quando previsto.
- OperaÃ§Ãµes administrativas continuam protegidas.
- MÃ©tricas limitadas ao escopo aprovado: visitas Ã  pÃ¡gina e cliques no CTA WhatsApp.
- NÃ£o introduzir analytics de outras categorias.

### Gate 2.6 â€” Privacidade e operaÃ§Ãµes sensÃ­veis

**Escopo**
- InativaÃ§Ã£o/reativaÃ§Ã£o de aluno, caso nÃ£o concluÃ­das em 2.2.
- ExportaÃ§Ã£o individual.
- PrÃ©via e anonimizaÃ§Ã£o de aluno, conforme regras existentes.
- ExportaÃ§Ã£o de dados da conta.
- ImplementaÃ§Ã£o do encerramento da conta no Frontend.
- ReautenticaÃ§Ã£o, confirmaÃ§Ãµes e tratamento de sessÃ£o invalidada.

**CritÃ©rios de aceite**
- OperaÃ§Ãµes respeitam exatamente as regras do Backend e contratos.
- ExportaÃ§Ãµes nÃ£o incluem dados proibidos pelo escopo de privacidade.
- Encerramento validado exclusivamente com conta descartÃ¡vel.
- Depois do encerramento, sessÃ£o e navegaÃ§Ã£o refletem a invalidaÃ§Ã£o do servidor.
- Nenhum teste destrutivo utiliza conta/dado real.

### Gate 2.7 â€” HomologaÃ§Ã£o integrada ponta a ponta

**Escopo**
- RegressÃ£o integrada entre mÃ³dulos.
- Fluxos completos de autenticaÃ§Ã£o e sessÃ£o.
- Isolamento entre professores.
- CSRF/CORS/cookies no ambiente-alvo.
- Downloads, erros, estados vazios e paginaÃ§Ã£o.
- Fluxos alunoâ€“planoâ€“agendaâ€“financeiro.
- PÃ¡gina pÃºblica e Analytics.
- OperaÃ§Ãµes de privacidade e conta.
- VerificaÃ§Ã£o de CI e documentaÃ§Ã£o.

**CritÃ©rios de aceite**
- Fluxos crÃ­ticos funcionam contra Backend real e banco isolado.
- Nenhuma funcionalidade do escopo depende de mocks para comprovar integraÃ§Ã£o.
- Testes com mocks continuam passando e preservados.
- Testes de contrato e E2E integrados passam.
- Sem regressÃµes crÃ­ticas de seguranÃ§a, autorizaÃ§Ã£o ou regras de negÃ³cio.
- DocumentaÃ§Ã£o e pendÃªncias atualizadas.
- AprovaÃ§Ã£o explÃ­cita do responsÃ¡vel pelo projeto.

A pÃ¡gina pÃºblica pode ser desenvolvida em paralelo com mÃ³dulos administrativos apÃ³s a fundaÃ§Ã£o 2.0, desde que a separaÃ§Ã£o entre rotas pÃºblicas e administrativas seja mantida.

## 7. EstratÃ©gia de testes

Manter nÃ­veis complementares:

| NÃ­vel | Ferramenta | Responsabilidade |
|---|---|---|
| UnitÃ¡rio | Vitest | FunÃ§Ãµes, mapeadores e lÃ³gica isolada |
| Componentes | React Testing Library | Estados e interaÃ§Ãµes de UI |
| ServiÃ§os | Vitest | MÃ©todo, URL, query, headers, body, status e parsing |
| E2E isolado | Playwright com route mocks | RegressÃ£o de navegaÃ§Ã£o e comportamento visual/funcional |
| Contrato | OpenAPI + validaÃ§Ãµes automatizadas | Compatibilidade request/response e status |
| E2E integrado | Playwright sem interceptar a API alvo | Fluxos reais Frontendâ€“Backend |
| Backend API | SuÃ­te existente do Backend | SeguranÃ§a, regras, persistÃªncia e autorizaÃ§Ã£o |

### Ambiente integrado proposto

- Frontend local via Vite.
- Backend local.
- PostgreSQL do projeto Supabase jÃ¡ existente, utilizado pelo Compasso para desenvolvimento e testes.
- Dados fictÃ­cios e contas de teste controladas, distinguÃ­veis dos registros de uso manual.
- ConfiguraÃ§Ã£o explÃ­cita de variÃ¡veis de ambiente; credenciais do Supabase permanecem fora do repositÃ³rio e do bundle do Frontend.
- NÃ£o criar projeto Supabase adicional nem PostgreSQL local para esta integraÃ§Ã£o.
- Preparar rotina de identificaÃ§Ã£o e limpeza cuidadosa dos registros de teste; nÃ£o usar limpeza global nem operaÃ§Ãµes destrutivas sobre dados compartilhados.
- Encerramento de conta, anonimizaÃ§Ã£o e demais operaÃ§Ãµes irreversÃ­veis somente com contas descartÃ¡veis de teste, apÃ³s revisÃ£o do cenÃ¡rio.

Antes da primeira execuÃ§Ã£o integrada, apresentar o ambiente, portas, variÃ¡veis, projeto/banco, massa de dados e efeitos dos testes para aprovaÃ§Ã£o. O uso do Supabase de desenvolvimento/testes estÃ¡ autorizado como decisÃ£o arquitetural, mas isso nÃ£o equivale a autorizaÃ§Ã£o irrestrita para executar qualquer operaÃ§Ã£o destrutiva.

### Casos transversais obrigatÃ³rios

- 200/201/202/204 conforme contrato.
- 400 de validaÃ§Ã£o e propriedades desconhecidas.
- 401 sessÃ£o ausente/expirada.
- 403 CSRF/autorizaÃ§Ã£o.
- 404 recurso ausente.
- 409 conflito/transiÃ§Ã£o invÃ¡lida quando aplicÃ¡vel.
- 5xx e falha de rede.
- PaginaÃ§Ã£o, filtros e ordenaÃ§Ã£o.
- Cookies e headers CSRF, inclusive bootstrap anÃ´nimo e renovaÃ§Ã£o apÃ³s login.
- CORS/preflight e Content-Disposition quando o modo cross-origin for usado.
- Isolamento entre professores.
- RepetiÃ§Ã£o de aÃ§Ãµes e concorrÃªncia.
- CSV e Content-Disposition.

## 8. DocumentaÃ§Ã£o a atualizar

A atualizaÃ§Ã£o documental deve acontecer apÃ³s aprovaÃ§Ã£o do plano, sem duplicar fontes de verdade.

| Documento existente | AtualizaÃ§Ã£o proposta |
|---|---|
| frontend/DEVELOPMENT-PLAN.md | Fonte operacional principal: registrar implementaÃ§Ãµes A/B/C integradas, preparaÃ§Ã£o com mocks, Gate 1 ainda pendente de aprovaÃ§Ã£o formal, Gate 2, ordem, critÃ©rios, dependÃªncias e pendÃªncias |
| docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md | Corrigir o status da PR #68 (integrada), preservar os SHAs/evidÃªncias histÃ³ricas e distinguir claramente preparaÃ§Ã£o com mocks de integraÃ§Ã£o real pendente; nÃ£o declarar Gate 1 aprovado |
| docs/api/README.md | Atualizar apenas se a auditoria endpoint a endpoint confirmar discrepÃ¢ncia documental |
| docs/api/openapi.yaml | NÃ£o alterar preventivamente; sÃ³ modificar mediante divergÃªncia comprovada entre requisito, contrato e implementaÃ§Ã£o, com aprovaÃ§Ã£o |
| docs/development/DEPLOYMENT-DOCKER-CD.md | Atualizar quando a topologia de hospedagem for decidida e testada |
| Documentos de arquitetura/seguranÃ§a e SDAs | Preservar decisÃµes; atualizar status/evidÃªncias de aplicaÃ§Ã£o, especialmente SDA-007, sem declarÃ¡-la concluÃ­da antes da homologaÃ§Ã£o de cookies/deploy |
| Notion: jornadas funcionais e integraÃ§Ã£o Agendaâ€“Financeiroâ€“Aluno | Sincronizar status de implementaÃ§Ã£o e pendÃªncias, preservando histÃ³rico e decisÃµes |

NÃ£o criar documentaÃ§Ã£o paralela permanente. Este arquivo existe apenas para discussÃ£o e preparaÃ§Ã£o do Gate 2 e deverÃ¡ ser consolidado nos documentos acima depois da aprovaÃ§Ã£o.

## 9. CritÃ©rios para iniciar a implementaÃ§Ã£o

Antes do primeiro PR de integraÃ§Ã£o:

- [ ] Worktree local confirmada limpa e sincronizada com a base aprovada.
- [ ] Branch de implementaÃ§Ã£o dedicada criada a partir da main atualizada.
- [x] Modo inicial escolhido: Vite + Backend direto (cross-origin), com VITE_API_BASE_URL e variÃ¡veis locais documentadas.
- [x] Banco escolhido: PostgreSQL do projeto Supabase jÃ¡ existente para desenvolvimento e testes; nÃ£o criar outro projeto nem PostgreSQL local.
- [ ] Massa fictÃ­cia, contas de teste e procedimento de limpeza/reversibilidade documentados e revisados antes dos primeiros testes integrados.
- [ ] EstratÃ©gia de bootstrap CSRF e exposiÃ§Ã£o CORS de headers definida para o modo escolhido.
- [ ] Auditoria endpoint a endpoint do primeiro fluxo concluÃ­da.
- [ ] DTOs e schemas comparados com OpenAPI e implementaÃ§Ã£o real.
- [ ] Testes existentes relevantes identificados e baseline registrado.
- [ ] Prompt de implementaÃ§Ã£o delimita escopo, arquivos, testes e proibiÃ§Ãµes.
- [ ] PendÃªncias nÃ£o bloqueadoras registradas no documento existente apropriado.

## 10. Fora de escopo deste plano temporÃ¡rio

- Implementar integraÃ§Ãµes ou alterar cÃ³digo.
- Alterar endpoints, DTOs, migrations ou regras de negÃ³cio sem auditoria e aprovaÃ§Ã£o.
- Introduzir JWT.
- Remover mocks/fixtures da suÃ­te de testes.
- Executar testes integrados sem autorizaÃ§Ã£o do ambiente.
- Utilizar dados reais.
- Provisionar ou alterar serviÃ§os de hospedagem.
- Resolver pendÃªncias puramente visuais/acessibilidade que nÃ£o bloqueiem fluxos integrados.
- Abrir PR de implementaÃ§Ã£o ou fazer merge.

## 11. DecisÃµes ainda sujeitas Ã  aprovaÃ§Ã£o

1. A escolha do modo inicial local estÃ¡ resolvida: Vite + Backend direto (cross-origin).
2. A escolha do banco estÃ¡ resolvida: Supabase PostgreSQL jÃ¡ existente, conforme a arquitetura de desenvolvimento/testes documentada; nÃ£o criar banco ou projeto adicional.
3. A topologia final de deploy ainda precisa ser confirmada e homologada apÃ³s a integraÃ§Ã£o local; a intenÃ§Ã£o Ã© fazÃª-lo logo em seguida.
4. Aprovar a sequÃªncia Gate 2.0â€“2.7 e a possibilidade de paralelismo limitado da pÃ¡gina pÃºblica.
5. Revisar massa de teste, contas fictÃ­cias e procedimento seguro de limpeza antes dos primeiros testes integrados.
6. Confirmar o encerramento de conta na Ãºltima etapa, sempre com conta descartÃ¡vel.
7. Resolver por teste a emissÃ£o do cookie CSRF para cliente anÃ´nimo e decidir exposiÃ§Ã£o de Content-Disposition para o modo cross-origin.
8. Aprovar a consolidaÃ§Ã£o posterior deste plano temporÃ¡rio em frontend/DEVELOPMENT-PLAN.md e documentos especializados.

**Este documento nÃ£o constitui autorizaÃ§Ã£o para comeÃ§ar a implementaÃ§Ã£o.** O Gate 2 sÃ³ comeÃ§a apÃ³s discussÃ£o, refinamento e aprovaÃ§Ã£o explÃ­cita do plano pelo responsÃ¡vel pelo projeto.


## 12. Auditoria complementar G2.0 â€” fluxo de sessÃ£o e autenticaÃ§Ã£o

**Data da inspeÃ§Ã£o:** 28/11/2026.  
**ReferÃªncia de cÃ³digo:** branch `fix/gate-2-g2-0-session-communication`, derivada diretamente de `docs/gate-2-frontend-backend-integration-plan`.  
**Natureza:** inspeÃ§Ã£o estÃ¡tica de arquivos no GitHub; nenhuma alteraÃ§Ã£o de cÃ³digo, chamada HTTP, teste integrado ou operaÃ§Ã£o no Supabase foi executada nesta auditoria.

### 12.1 Fluxos confirmados por inspeÃ§Ã£o

- `App.tsx` envolve o roteador em `SessionProvider`; o Provider executa `GET /auth/me` ao montar.
- `RequireAuth` redireciona para `/login` sempre que o status Ã© `anonymous`.
- `RequireAnonymous` redireciona usuÃ¡rios autenticados para a rota de destino ou `/app`; para estados diferentes de `loading` e `authenticated`, libera as pÃ¡ginas pÃºblicas de autenticaÃ§Ã£o.
- `LoginPage` chama `POST /auth/login` e depois `refresh()`. Como o mÃ©todo atual `refresh()` captura qualquer erro e retorna `null`, uma indisponibilidade apÃ³s o login pode ser interpretada pela pÃ¡gina como se o usuÃ¡rio nÃ£o tivesse sido autenticado e levar Ã  navegaÃ§Ã£o incorreta.
- `AppLayout` chama `logout()` e navega para `/login` somente quando a Promise resolve. PorÃ©m, o `SessionProvider.logout()` limpa o estado local em `finally`, inclusive quando a requisiÃ§Ã£o falha. Nesse caso, a navegaÃ§Ã£o pode nÃ£o ocorrer, mas o contexto jÃ¡ se declarou anÃ´nimo e a falha nÃ£o Ã© apresentada de forma controlada.
- O Backend implementa `POST /auth/logout` invalidando a sessÃ£o HTTP, limpando o SecurityContext e expirando o cookie `JSESSIONID`; o endpoint Ã© protegido por autenticaÃ§Ã£o e CSRF global.
- `POST /auth/login` retorna 204, registra a sessÃ£o, renova o identificador quando hÃ¡ sessÃ£o anterior e emite um novo cookie CSRF. `GET /auth/me` retorna 200 com `CurrentUserResponse` quando autenticado e 401 quando nÃ£o hÃ¡ sessÃ£o vÃ¡lida.
- Cadastro retorna 202; verificaÃ§Ã£o de e-mail retorna 204; reenvio de verificaÃ§Ã£o retorna 202; recuperaÃ§Ã£o de senha retorna 202; confirmaÃ§Ã£o da redefiniÃ§Ã£o retorna 204. Os status observados no Controller coincidem com o OpenAPI consultado.
- A tela de cadastro trata 202 como sucesso genÃ©rico; as telas de verificaÃ§Ã£o e recuperaÃ§Ã£o usam os endpoints/status definidos no contrato.
- A exportaÃ§Ã£o de conta consome `apiDownload`, lÃª `Content-Disposition` e usa nome alternativo quando o header nÃ£o estÃ¡ disponÃ­vel. O Backend CORS atualmente expÃµe somente `X-Request-Id`.

### 12.2 Problemas confirmados e correÃ§Ãµes propostas

| ID | Problema | CorreÃ§Ã£o proposta | Testes mÃ­nimos |
|---|---|---|---|
| G2.0-A | `SessionProvider.refresh()` define `anonymous` para qualquer erro diferente de 401, incluindo falha de rede e 5xx. | Introduzir estado explÃ­cito de indisponibilidade/erro de verificaÃ§Ã£o (por exemplo `unavailable`), mantendo `anonymous` exclusivamente para 401 de sessÃ£o. Expor mensagem e possibilidade de tentar novamente. | 200 autentica; 401 define anonymous; 5xx e rejeiÃ§Ã£o de rede definem unavailable, sem redirecionar como sessÃ£o expirada. |
| G2.0-B | `RequireAuth` trata indisponibilidade como redirecionamento para login, pois sÃ³ conhece loading/authenticated/anonymous. | Tratar o estado unavailable com uma tela/aviso de indisponibilidade e aÃ§Ã£o de repetir `refresh()`; nÃ£o liberar conteÃºdo protegido nem declarar logout. | Rota protegida com API indisponÃ­vel permanece protegida e oferece nova tentativa; apÃ³s recuperaÃ§Ã£o, usuÃ¡rio autenticado acessa a rota. |
| G2.0-C | ApÃ³s `POST /auth/login` 204, `LoginPage` chama `refresh()`; o tratamento atual pode converter erro de rede/5xx em `null` e navegar mesmo sem confirmar o usuÃ¡rio. | Separar falha de login de falha ao confirmar a sessÃ£o. ApÃ³s login 204, se `/auth/me` falhar transitoriamente, manter a tela em estado de verificaÃ§Ã£o/indisponibilidade, informar que a autenticaÃ§Ã£o foi aceita mas nÃ£o pÃ´de ser confirmada e permitir nova consulta; nÃ£o exibir mensagem falsa de credenciais invÃ¡lidas nem navegar para rota protegida sem identidade confirmada. | Login 204 + /me 200; login 204 + /me 401; login 204 + /me 5xx; login 204 + falha de rede. |
| G2.0-D | Chamadas de serviÃ§os apÃ³s a inicializaÃ§Ã£o podem receber 401 sem atualizar globalmente o SessionProvider. | Adicionar mecanismo central e desacoplado de notificaÃ§Ã£o de sessÃ£o expirada no cliente HTTP, registrado pelo Provider. A notificaÃ§Ã£o deve ser restrita ao erro de sessÃ£o `UNAUTHORIZED` do Problem Details; nÃ£o converter todo HTTP 401 em logout, pois endpoints de reautenticaÃ§Ã£o podem usar 401 para senha invÃ¡lida (`INVALID_CREDENTIALS`). Evitar loop/notificaÃ§Ã£o recursiva durante `GET /auth/me` e durante o prÃ³prio logout. | 401/`UNAUTHORIZED` em serviÃ§o protegido limpa sessÃ£o e redireciona; 401/`INVALID_CREDENTIALS` em operaÃ§Ã£o sensÃ­vel nÃ£o encerra sessÃ£o; chamadas pÃºblicas e login invÃ¡lido nÃ£o provocam transiÃ§Ã£o indevida. |
| G2.0-E | `logout()` limpa a sessÃ£o local em `finally`, mesmo quando a chamada de logout falha. A UI nÃ£o apresenta tratamento controlado da falha. | SÃ³ limpar estado local apÃ³s confirmaÃ§Ã£o 204 do Backend ou apÃ³s confirmaÃ§Ã£o posterior de que a sessÃ£o realmente deixou de existir. Em falha de rede/5xx, preservar estado como nÃ£o resolvido/autenticado, apresentar erro e permitir tentar novamente ou verificar sessÃ£o. NÃ£o afirmar que o logout foi concluÃ­do quando nÃ£o houve confirmaÃ§Ã£o. | Logout 204 limpa sessÃ£o; logout 403/5xx/rede nÃ£o declara sucesso nem limpa silenciosamente; sessÃ£o jÃ¡ expirada 401/`UNAUTHORIZED` converge para anonymous. |
| G2.0-F | `Content-Disposition` nÃ£o estÃ¡ em `Access-Control-Expose-Headers`, impedindo leitura do nome do CSV no modo Vite cross-origin. | Incluir `Content-Disposition` em `CorsConfiguration.exposedHeaders`, mantendo origens explÃ­citas e credenciais; nÃ£o alterar CORS para wildcard. | Preflight/CORS com credenciais e leitura JS do header em exportaÃ§Ã£o; confirmar tambÃ©m download same-origin no Compose. |
| G2.0-G | A emissÃ£o do cookie CSRF em `GET /auth/me` anÃ´nimo Ã© sugerida pelo filtro global, mas ainda nÃ£o foi comprovada no navegador/HTTP. | Manter a orientaÃ§Ã£o documental atual atÃ© teste real. Executar teste HTTP/browser que observe `Set-Cookie: XSRF-TOKEN` na resposta 401 e validar o POST subsequente com cookie/header. Se nÃ£o funcionar, usar GET pÃºblico documentado como bootstrap e sÃ³ entÃ£o ajustar o fluxo/documentaÃ§Ã£o. | GET /auth/me anÃ´nimo; inspeÃ§Ã£o do Set-Cookie; POST pÃºblico com par CSRF vÃ¡lido e invÃ¡lido. |

### 12.3 DecisÃµes de implementaÃ§Ã£o e limites

1. Preservar sessÃ£o stateful, `JSESSIONID`, CSRF double-submit e os nomes de cookie/header atuais. NÃ£o introduzir JWT, Bearer Token, biblioteca de estado ou cliente HTTP substituto.
2. A sincronizaÃ§Ã£o global deve distinguir `UNAUTHORIZED` de `INVALID_CREDENTIALS` usando o cÃ³digo estÃ¡vel do Problem Details. NÃ£o usar apenas o status numÃ©rico 401 como sinal de sessÃ£o expirada.
3. O estado de indisponibilidade nÃ£o deve conceder acesso a rotas protegidas nem ser convertido automaticamente em sessÃ£o anÃ´nima.
4. O logout deve refletir confirmaÃ§Ã£o do Backend; falha de comunicaÃ§Ã£o nÃ£o pode ser apresentada como logout concluÃ­do.
5. CORS deve continuar limitado a origens explÃ­citas e `allowCredentials=true`; somente acrescentar o header necessÃ¡rio `Content-Disposition` Ã  lista exposta.
6. NÃ£o alterar contrato OpenAPI, endpoints ou regras do Backend para resolver problemas que sÃ£o de estado do Frontend/CORS.
7. A confirmaÃ§Ã£o do bootstrap CSRF continua dependendo de teste real. NÃ£o afirmar que o cookie Ã© emitido em uma resposta 401 antes da evidÃªncia.
8. As alteraÃ§Ãµes devem incluir testes unitÃ¡rios/componentes de sessÃ£o e testes de integraÃ§Ã£o HTTP/browser para CORS, cookies e CSRF. Os testes reais contra o Supabase compartilhado permanecem bloqueados atÃ© aprovaÃ§Ã£o especÃ­fica da massa de dados e dos cenÃ¡rios.

### 12.4 Arquivos previstos para a implementaÃ§Ã£o

**Frontend**
- `frontend/src/app/providers/SessionProvider.tsx`
- `frontend/src/app/providers/sessionContext.ts`
- `frontend/src/app/guards/RequireAuth.tsx`
- `frontend/src/app/guards/RequireAnonymous.tsx` (somente se a nova semÃ¢ntica de estado exigir ajuste)
- `frontend/src/pages/auth/LoginPage.tsx`
- `frontend/src/app/layouts/AppLayout.tsx`
- `frontend/src/services/api/client.ts`
- testes correspondentes do Provider, guards, login, logout e cliente HTTP.

**Backend**
- `backend/src/main/java/br/com/compasso/application/security/SecurityConfig.java` (somente exposiÃ§Ã£o CORS de `Content-Disposition`).
- testes de configuraÃ§Ã£o CORS e, quando possÃ­vel sem acessar dados compartilhados, testes HTTP de CSRF/bootstrap.

NÃ£o alterar arquivos de outras funcionalidades nesta correÃ§Ã£o G2.0.

### 12.5 CritÃ©rios de conclusÃ£o desta correÃ§Ã£o

- [ ] Estado de sessÃ£o diferencia authenticated, anonymous, loading e unavailable.
- [ ] 401/`UNAUTHORIZED` em chamada protegida sincroniza o Provider globalmente.
- [ ] 401/`INVALID_CREDENTIALS` nÃ£o derruba sessÃ£o vÃ¡lida.
- [ ] Falhas de rede e 5xx nÃ£o provocam redirecionamento falso para login.
- [ ] Login aceito seguido de indisponibilidade de `/auth/me` nÃ£o Ã© reportado como credencial invÃ¡lida.
- [ ] Logout sÃ³ Ã© declarado concluÃ­do apÃ³s confirmaÃ§Ã£o ou verificaÃ§Ã£o equivalente.
- [ ] `Content-Disposition` Ã© legÃ­vel em chamadas cross-origin com credenciais.
- [ ] Testes unitÃ¡rios/componentes e checks existentes passam; nenhuma fixture de mocks Ã© removida.
- [ ] Bootstrap CSRF Ã© confirmado por evidÃªncia HTTP/browser antes de alterar documentaÃ§Ã£o.
- [ ] Nenhuma chamada real ao Supabase, operaÃ§Ã£o destrutiva, deploy, PR ou merge ocorre sem autorizaÃ§Ã£o especÃ­fica.

### 12.6 CorreÃ§Ã£o complementar â€” classificaÃ§Ã£o estrita de sessÃ£o expirada

**Data:** 28/11/2026.  
**Base revisada:** `d1c489c60b88455da82bac1f258e50cf661ef94c` (`fix/gate-2-g2-0-session-communication`).

#### Problema encontrado na revisÃ£o

1. `SessionProvider.isUnauthorized()` tratava como sessÃ£o invÃ¡lida qualquer 401 sem Problem Details ou com `problem.code` ausente, alÃ©m de `UNAUTHORIZED`. Isso podia classificar indevidamente como sessÃ£o expirada respostas 401 ambÃ­guas.
2. `isSessionExpiredNotificationTarget()` no cliente HTTP excluÃ­a genericamente caminhos contendo `/publico/`, `exportacao`, `anonimizacao` e `encerramento`, impedindo notificaÃ§Ã£o global legÃ­tima de `401 UNAUTHORIZED` nesses endpoints.

#### Regra estrita aplicada

- SessÃ£o considerada comprovadamente invÃ¡lida somente quando **HTTP 401 e `problem.code === "UNAUTHORIZED"`**.
- 401 sem Problem Details, 401 com `problem.code` ausente, 401 com `INVALID_CREDENTIALS`, 401 com qualquer outro cÃ³digo, 403, 429, 5xx e falhas de rede **nÃ£o** limpam usuÃ¡rio nem transitam para `anonymous`.
- Para falhas de verificaÃ§Ã£o de sessÃ£o no `refresh()`, o estado permanece/torna `unavailable`.
- A regra foi aplicada no `refresh()` e no `logout()` do `SessionProvider`.

#### NotificaÃ§Ã£o global

- Removidas as exclusÃµes genÃ©ricas por `/publico/`, `exportacao`, `anonimizacao` e `encerramento`.
- ExceÃ§Ãµes especÃ­ficas mantidas apenas para `/auth/me`, `/auth/login` e `/auth/logout`, alÃ©m de `skipSessionExpiredHandling` quando explicitamente solicitado.
- NotificaÃ§Ã£o global continua condicionada a: HTTP 401 + `problem.code === "UNAUTHORIZED"` + endpoint nÃ£o excluÃ­do pelas exceÃ§Ãµes especÃ­ficas.

#### Testes adicionados

Arquivo: `frontend/tests/session-g2-0.test.tsx`.

Cobertura adicionada:
- 401 + `UNAUTHORIZED` em endpoint autenticado: notificaÃ§Ã£o global e transiÃ§Ã£o para `anonymous`.
- 401 + `INVALID_CREDENTIALS`: sem notificaÃ§Ã£o e sem limpar sessÃ£o.
- 401 sem Problem Details: sem notificaÃ§Ã£o e sem limpar sessÃ£o.
- 401 com cÃ³digo ausente: sem notificaÃ§Ã£o e sem limpar sessÃ£o.
- 401 em `/publico/indicadores` + `UNAUTHORIZED`: notificaÃ§Ã£o global.
- 401 em `/publico/perfil` + `UNAUTHORIZED`: notificaÃ§Ã£o global.
- 401 em endpoint de exportaÃ§Ã£o + `UNAUTHORIZED`: notificaÃ§Ã£o global.
- 401 em endpoint de encerramento + `UNAUTHORIZED`: notificaÃ§Ã£o global.
- Logout com 401 + `UNAUTHORIZED`: limpa estado local e converge para anÃ´nimo.
- Logout com 401 sem cÃ³digo reconhecido: preserva estado local e apresenta erro.
- Logout com 401 `INVALID_CREDENTIALS`: preserva estado local e apresenta erro.
- Logout com 403, 5xx ou falha de rede: preserva estado local e permite nova tentativa.
- Refresh com 401 sem Problem Details/cÃ³digo ausente/`INVALID_CREDENTIALS`: permanece `unavailable`.
- NotificaÃ§Ãµes repetidas: cobertura de chamadas sequenciais respeitando o mecanismo atual.

Ajustes de contrato em testes preexistentes: `frontend/tests/guards.test.tsx`, `frontend/tests/auth-pages.test.tsx` e `frontend/tests/agenda-route.contract.test.tsx` passaram a representar `/auth/me` 401 anÃ´nimo como Problem Details `UNAUTHORIZED`, alinhando os mocks ao contrato.

#### CorreÃ§Ã£o complementar R1â€“R3 (revisÃ£o do commit b01217f)

**Base revisada:** `b01217f11d70e5826db84dfe0a0ab2fae681cd7e`.

- **R1 â€” preservar usuÃ¡rio durante verificaÃ§Ã£o inconclusiva:** `SessionProvider.refresh()` nÃ£o limpa mais `user` quando a falha nÃ£o Ã© `401 + UNAUTHORIZED`. Em 401 sem Problem Details, 401 sem `code`, 401 com `INVALID_CREDENTIALS`/outro cÃ³digo, 403, 429, 5xx ou falha de rede, o contexto preserva o usuÃ¡rio, define `unavailable` e expÃµe erro. `RequireAuth` continua bloqueando rotas protegidas enquanto `unavailable`. Retry com 200 recupera `authenticated`; retry com `UNAUTHORIZED` limpa usuÃ¡rio e vai para `anonymous`.
- **R2 â€” concorrÃªncia/notificaÃ§Ã£o por listener:** testes refinados para comprovar concorrÃªncia real com barreira (duas requisiÃ§Ãµes chegam ao `fetch` antes da liberaÃ§Ã£o das respostas), ambas rejeitando com 401 e produzindo exatamente 2 notificaÃ§Ãµes. O cenÃ¡rio de operaÃ§Ã£o iniciada pelo listener foi modelado como operaÃ§Ã£o assÃ­ncrona: a requisiÃ§Ã£o secundÃ¡ria Ã© aguardada explicitamente, rejeita com 401 e gera exatamente a 2Âª notificaÃ§Ã£o apÃ³s a notificaÃ§Ã£o original; nÃ£o hÃ¡ espera temporal arbitrÃ¡ria. RecursÃ£o sÃ­ncrona real nÃ£o Ã© exercitÃ¡vel pela API pÃºblica porque `sendApiRequest` aguarda `fetch` antes de notificar; essa limitaÃ§Ã£o permanece registrada.
- **R3 â€” recuperaÃ§Ã£o de logout:** cenÃ¡rio completo coberto: 403, 500, falha de rede e, na quarta tentativa, 204; apÃ³s falhas o estado/pÃ¡gina protegida permanecem preservados com erro e retry; apÃ³s 204 a sessÃ£o local Ã© limpa e navega para login.

#### Testes adicionados/ajustados (R1â€“R3)

Arquivo: `frontend/tests/session-g2-0.test.tsx`.

- PreservaÃ§Ã£o de usuÃ¡rio em `unavailable` com 5xx, falha de rede e 401 sem Problem Details; verificaÃ§Ã£o pelo contexto (`session-probe`) e pela UI bloqueada.
- RecuperaÃ§Ã£o por retry para `authenticated` e confirmaÃ§Ã£o de que `401 UNAUTHORIZED` limpa usuÃ¡rio.
- ConcorrÃªncia real: barreira garante 2 chamadas em `fetch` antes da liberaÃ§Ã£o; as 2 requisiÃ§Ãµes rejeitam com 401 e `listener` Ã© chamado exatamente 2 vezes.
- OperaÃ§Ã£o assÃ­ncrona iniciada por listener: requisiÃ§Ã£o secundÃ¡ria capturada e aguardada explicitamente; rejeita com 401 e resulta em exatamente 2 notificaÃ§Ãµes no total. LimitaÃ§Ã£o: recursÃ£o sÃ­ncrona nÃ£o comprovada via API pÃºblica (notificaÃ§Ã£o secundÃ¡ria ocorre apÃ³s a conclusÃ£o da notificaÃ§Ã£o original, dado o `await fetch`).
- Logout com recuperaÃ§Ã£o final atÃ© 204.

#### Resultado das validaÃ§Ãµes

RevalidaÃ§Ã£o apÃ³s refinamento R2 (base `47e87d802184bc584b6cbcd20e04387ecdd107b1`):

- `npx vitest run tests/session-g2-0.test.tsx`: **1 arquivo, 21 testes passaram** (exit 0).
- `npm run test:run` (frontend): **29 arquivos, 254 testes passaram** (exit 0).
- `npm run typecheck`: sucesso (exit 0).
- `npm run lint`: 0 erros, 2 warnings preexistentes (exit 0).
- `npm run build`: sucesso (exit 0).

#### PendÃªncias restantes

- ValidaÃ§Ã£o HTTP/browser real de CORS, cookies e bootstrap CSRF continua pendente.
- HomologaÃ§Ã£o integrada real contra Supabase nÃ£o executada.
- G2.0 **nÃ£o** estÃ¡ totalmente homologada.

### 12.7 G2.1 â€” Identidade, professor e aceite legal (implementaÃ§Ã£o inicial)

**Data:** 28/11/2026.  
**Branch:** `feat/gate-2-g2-1-identity-legal` (a partir de `origin/docs/gate-2-frontend-backend-integration-plan`, `c2bbd71282929939779846eb0362ea702f44a295`).  
**Escopo:** conexÃ£o frontendâ†”contrato/backend real para fluxos G2.1, com testes unitÃ¡rios/componentes mockados. Sem homologaÃ§Ã£o HTTP integrada Viteâ†”Backend, sem Supabase real.

#### O que foi conectado

- **Cadastro** (`POST /auth/register`, 202): validaÃ§Ã£o local alinhada ao contrato (CNPJ alfanumÃ©rico `^[0-9A-Z]{12}[0-9]{2}$`, senha 8-72 bytes UTF-8 com letra e dÃ­gito, campos obrigatÃ³rios). Resposta genÃ©rica preservada; 429 com `Retry-After` (segundos ou HTTP-date) exibido quando disponÃ­vel.
- **VerificaÃ§Ã£o de e-mail** (`POST /auth/verify-email`, 204): submissÃ£o manual/automÃ¡tica com guarda contra reenvio concorrente por estado `verifying`; tratamento claro para 409 token invÃ¡lido/expirado/usado e 400.
- **Reenvio de verificaÃ§Ã£o** (`POST /auth/verification/resend`, 202): resposta genÃ©rica preservada; 429 com `Retry-After`.
- **RecuperaÃ§Ã£o de senha** (`POST /auth/password-recovery`, 202): resposta genÃ©rica; 429 com `Retry-After`.
- **RedefiniÃ§Ã£o de senha** (`POST /auth/password-recovery/confirm`, 204): validaÃ§Ã£o local de polÃ­tica alinhada ao backend; 409 token invÃ¡lido/expirado/usado; 400 com erros de campo quando fornecidos.
- **Login** (`POST /auth/login`): preservado comportamento G2.0; 403 mapeado por `problem.code` (`EMAIL_NOT_VERIFIED` vs `ACCOUNT_DISABLED`/outros), sem presumir todo 403 como verificaÃ§Ã£o; 429 com `Retry-After`.
- **Professor** (`GET/PATCH /professor`): `PATCH` com `Content-Type: application/merge-patch+json`, enviando somente campos alterados; campos omitidos preservados; `nome/razaoSocial` nÃ£o sÃ£o apagados por `null`. 401 tratado estritamente por `UNAUTHORIZED` (nÃ£o limpa sessÃ£o em 401 sem `UNAUTHORIZED`).
- **Aceite legal** (`POST /legal/acceptances`, 204): envia `termosVersao`/`politicaVersao` vigentes; sÃ³ navega para destino original apÃ³s 204 + `refresh()` confirmar `termosAceitos=true`; preserva `from` seguro; trata 401/403/404 (`LEGAL_VERSION_NOT_FOUND`).

#### Base de cliente HTTP

- `ApiError` agora expÃµe `headers: Headers | null` e `retryAfterSeconds: number | null`.
- `parseRetryAfterSeconds` aceita segundos ou HTTP-date; valor invÃ¡lido resulta em fallback sem bloqueio global.
- Sem segundo mecanismo de erro; G2.0 `401 UNAUTHORIZED`/notificaÃ§Ã£o de sessÃ£o preservado.

#### DiferenÃ§as/ajustes encontrados

- Frontend de cadastro validava CNPJ apenas numÃ©rico; ajustado para alfanumÃ©rico conforme OpenAPI/backend.
- Login tratava qualquer 403 como e-mail nÃ£o verificado; ajustado para distinguir por `problem.code`.
- ProfilePage limpava sessÃ£o em qualquer 401; ajustado para limpar apenas `401 + UNAUTHORIZED`, preservando regra G2.0.
- `Retry-After` nÃ£o era exposto pelo cliente; adicionado sem alterar contrato.

#### Arquivos alterados

- `frontend/src/types/api.ts`
- `frontend/src/services/api/client.ts`
- `frontend/src/services/api/errors.ts`
- `frontend/src/pages/auth/RegisterPage.tsx`
- `frontend/src/pages/auth/LoginPage.tsx`
- `frontend/src/pages/auth/VerifyEmailPage.tsx`
- `frontend/src/pages/auth/PasswordRecoveryPage.tsx`
- `frontend/src/pages/auth/ResetPasswordPage.tsx`
- `frontend/src/pages/professor/ProfilePage.tsx`
- `frontend/src/pages/legal/LegalAcceptancePage.tsx`
- `frontend/tests/auth-pages.test.tsx`
- `frontend/tests/profile-account.test.tsx`
- `frontend/tests/legal-acceptance.test.tsx` (novo)
- `frontend/tests/client-retry-after.test.ts` (novo, follow-up)
- `backend/src/main/java/br/com/compasso/application/security/SecurityConfig.java` (follow-up CORS)
- `backend/src/test/java/br/com/compasso/application/security/SecurityConfigCorsValidationTest.java` (follow-up CORS)
- `docs/development/GATE-2-INTEGRATION-PLAN-TEMPORARY.md`

#### Testes executados

- `npx vitest run tests/auth-pages.test.tsx tests/profile-account.test.tsx tests/legal-acceptance.test.tsx tests/session-g2-0.test.tsx` â€” **4 arquivos, 42 testes passaram** (exit 0).
- `npm run test:run` â€” **30 arquivos, 265 testes passaram** (exit 0). Uma execuÃ§Ã£o anterior completa teve 1 timeout flaky em `tests/public-page.test.tsx` nÃ£o relacionado; rerun isolado e rerun completo passaram.
- `npm run typecheck` â€” **exit 0**.
- `npm run lint` â€” **exit 0**, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `frontend/src/features/agenda/components/LessonCreatePanel.tsx` e `frontend/src/pages/professor/ProfilePage.tsx`).
- `npm run build` â€” **exit 0** (warning preexistente de chunk grande).

#### LimitaÃ§Ãµes / pendÃªncias para G2.7

- Sem homologaÃ§Ã£o HTTP integrada real Viteâ†”Backend; sem cookies/CSRF/CORS reais no navegador contra backend rodando.
- Sem testes contra Supabase real; nenhuma operaÃ§Ã£o real no Supabase.
- G2.2+ nÃ£o implementados (alunos, planos, financeiro, agenda, pÃ¡gina pÃºblica, analytics, exportaÃ§Ã£o/encerramento).
- E2E/Playwright integrados nÃ£o executados nesta etapa.
- G2.1 nÃ£o deve ser declarada homologada ponta a ponta antes de G2.7.

#### Follow-up de revisÃ£o G2.1 (CORS / Retry-After / cobertura)

- **InspeÃ§Ã£o CORS:** `backend/src/main/java/br/com/compasso/application/security/SecurityConfig.java` expunha `X-Request-Id, Content-Disposition` em `Access-Control-Expose-Headers`; `Retry-After` estava ausente. `backend/src/test/java/br/com/compasso/application/security/SecurityConfigCorsValidationTest.java` validava apenas os dois headers anteriores.
- **CorreÃ§Ã£o Backend (mÃ­nima):** adicionado `Retry-After` a `setExposedHeaders`, preservando `X-Request-Id` e `Content-Disposition`, credenciais, origens explÃ­citas, allowed headers/methods e polÃ­tica de seguranÃ§a. Teste CORS atualizado para afirmar os trÃªs headers.
- **Headers expostos apÃ³s alteraÃ§Ã£o:** `X-Request-Id`, `Content-Disposition`, `Retry-After`.
- **Testes frontend adicionados:**
  - `frontend/tests/client-retry-after.test.ts`: `parseRetryAfterSeconds` com segundos inteiros, HTTP-date futura, HTTP-date passada (retorna 0, nunca negativo), ausente/vazio/invÃ¡lido/numÃ©rico assinado; fallback de `getRateLimitMessage` quando `retryAfterSeconds` indisponÃ­vel.
  - `frontend/tests/auth-pages.test.tsx`: login 429 com `Retry-After` vÃ¡lido (exibe espera e preserva formulÃ¡rio/estado), login 429 com `Retry-After` invÃ¡lido/ausente (fallback, sem indicaÃ§Ã£o de tempo, sem limpar sessÃ£o indevidamente).
- **ValidaÃ§Ãµes executadas:**
  - `frontend`: `npx vitest run tests/client-retry-after.test.ts tests/auth-pages.test.tsx` â€” **2 arquivos, 20 testes passaram** (exit 0).
  - `frontend`: `npm run test:run` â€” **31 arquivos, 272 testes passaram** (exit 0).
  - `frontend`: `npm run typecheck` â€” exit 0.
  - `frontend`: `npm run lint` â€” exit 0, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `LessonCreatePanel.tsx` e `ProfilePage.tsx`).
  - `frontend`: `npm run build` â€” exit 0, warning preexistente de chunk grande.
  - `backend`: `.\mvnw.cmd -Dtest=SecurityConfigCorsValidationTest test` â€” **1 classe, 5 testes, 0 falhas, 0 erros** (exit 0).
  - `backend`: `.\mvnw.cmd -Dtest="br.com.compasso.application.security.*Test" test` â€” **13 testes, 0 falhas, 6 erros, 2 classes passaram** (`SecurityConfigCorsValidationTest` 5/5, `SessionCookieSameSiteConfigurationBindingTest` 2/2). Os 6 erros foram em testes de integraÃ§Ã£o dependentes de Docker/Testcontainers (`ActuatorSecurityApiTest`, `CookieSecurityAttributesApiTest`, `CookieSecurityAttributesSecureNoneApiTest`, `CookieSecurityAttributesSecureStrictApiTest`, `SecurityHeadersApiIntegrationTest`, `SecurityHeadersApiTest`) com `IllegalStateException: Could not find a valid Docker environment`; limitaÃ§Ã£o de ambiente, nÃ£o causada pela alteraÃ§Ã£o CORS. Testes nÃ£o substituÃ­dos por versÃµes mais fracas.
- **LimitaÃ§Ã£o:** integraÃ§Ã£o HTTP real Viteâ†”Backend e testes reais contra Supabase continuam pendentes para G2.7.

### 12.8 G2.2 â€” Alunos e Planos (diagnÃ³stico read-only, corrigido apÃ³s revisÃ£o independente)

**Data:** 28/11/2026.  
**Branch/worktree de auditoria:** `audit/gate-2-g2-2-diagnosis` em `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-2-diagnosis`.  
**Base auditada:** `origin/docs/gate-2-frontend-backend-integration-plan` = `a3eec0f62901786cb21a81dfb41e34fc56fe887a` (PR #75). HEAD local da auditoria = mesmo SHA; `git status --short` limpo antes do diagnÃ³stico.  
**Escopo:** diagnÃ³stico e planejamento apenas. Nenhum cÃ³digo funcional, contrato, SPEC, migration, teste real HTTP/Supabase, deploy, PR ou merge foi alterado.

#### CorreÃ§Ã£o pÃ³s-revisÃ£o independente

A revisÃ£o independente apontou divergÃªncias entre o relatÃ³rio inicial e o cÃ³digo efetivo no SHA auditado. A revalidaÃ§Ã£o confirmou que **D1 e D2 nÃ£o sÃ£o divergÃªncias no SHA `a3eec0f`**: o cÃ³digo jÃ¡ estÃ¡ compatÃ­vel com OpenAPI/backend nesses pontos. D3 foi reavaliada com base na informaÃ§Ã£o disponÃ­vel no contrato/backend/frontend; D4 foi reclassificada como limite de escopo.

#### Estado Git

| Item | Valor |
|---|---|
| Worktrees inspecionadas | `git worktree list`; auditoria em worktree dedicada `compasso-bootstrap-g2-2-diagnosis` |
| `git fetch origin` | executado; `origin/docs/gate-2-frontend-backend-integration-plan` confirmado em `a3eec0f` |
| Branch auditada | `audit/gate-2-g2-2-diagnosis` |
| Upstream | `origin/docs/gate-2-frontend-backend-integration-plan` |
| HEAD inicial/final | `a3eec0f62901786cb21a81dfb41e34fc56fe887a` / `a3eec0f62901786cb21a81dfb41e34fc56fe887a` |
| Working tree final | apenas `docs/development/GATE-2-INTEGRATION-PLAN-TEMPORARY.md` modificado (registro documental) |

#### Fontes e mÃ³dulos inspecionados

- Contrato/SPEC: `docs/api/openapi.yaml`, `docs/specs/aluno.md`, `docs/specs/financeiro.md`.
- Frontend alunos: `frontend/src/features/alunos/services/alunosApi.ts`, `types/api.ts`, `hooks/useAlunos.ts`, `useAluno.ts`, `useAlunoHistorico.ts`, `useAlunoCobrancas.ts`, `usePlanosAluno.ts`, `pages/AlunosPage.tsx`, `AlunoCreatePage.tsx`, `AlunoDetailPage.tsx`, `components/AlunoForm.tsx`, `AlunoTable.tsx`, `AlunoHistoricoSection.tsx`, `AlunoCobrancasSection.tsx`, `AlunoPlanosSection.tsx`, `AlunoLifecycleSection.tsx`, `AlunoStatusBadge.tsx`, `utils/errors.ts`, `utils/aluno.ts`, rotas em `frontend/src/app/router.tsx`.
- Testes frontend inspecionados: `frontend/tests/alunos-api.test.ts`, `frontend/tests/alunos.test.tsx`, `frontend/tests/alunos-b2.test.tsx`, `frontend/tests/alunos-b3.test.tsx`.
- Backend aluno: `AlunoController.java`, `AlunoService.java`, `AlunoCreateRequest.java`, `AlunoPatchRequest.java`, `AlunoResponse.java`, `AlunoAnonimizacaoRequest.java`, `AlunoAnonimizacaoPreviaResponse.java`.
- Backend financeiro/planos: `FinanceiroController.java`, `FinanceiroService.java`, `PlanoCreateRequest.java`, `PlanoPatchRequest.java`, `PlanoResponse.java`.
- Testes backend inspecionados por evidÃªncia: `AlunoApiTest.java`, `AlunoOperacoesApiTest.java`, `FinanceiroApiTest.java` (casos de plano), referÃªncias em `FinanceiroRegrasIntegrationTest`, `AlunoInativacaoIntegrationTest`, `AgendaFinanceiroIntegrationTest`.

#### Resumo da arquitetura encontrada

- **Frontend:** feature `alunos` com pÃ¡ginas de lista/cadastro/ficha, hooks por recurso, camada `alunosApi.ts` usando `apiRequest/apiDownload`, DTOs tipados locais e componentes de histÃ³rico/cobranÃ§as/planos/ciclo de vida. Roteamento autenticado sob `/app/alunos`, `/app/alunos/novo`, `/app/alunos/:alunoId` (`router.tsx:67-69`).
- **Backend:** aluno em `br.com.compasso.aluno` com controller/service/use cases para inativaÃ§Ã£o/anonimizaÃ§Ã£o; planos/cobranÃ§as em `br.com.compasso.financeiro` com `FinanceiroController` expondo `/alunos/{alunoId}/planos`, `/planos/{planoId}`, `/planos/{planoId}/encerramento` e `/cobrancas*`. Regras transversais de inativaÃ§Ã£o coordenadas por application/use cases e serviÃ§o financeiro.
- **Contrato:** OpenAPI define alunos, inativaÃ§Ã£o/reativaÃ§Ã£o, exportaÃ§Ã£o, anonimizaÃ§Ã£o, histÃ³rico de aulas, planos e cobranÃ§as. `merge-patch+json` para PATCHs de aluno/plano.

#### RevalidaÃ§Ã£o solicitada (D1, D2, D3, D4)

| Item | EvidÃªncia | ConclusÃ£o |
|---|---|---|
| D1 â€” anonimizaÃ§Ã£o | `frontend/src/features/alunos/services/alunosApi.ts:131-135` envia `{ senha, confirmar: true }`. `openapi.yaml:591-594` exige `senha` e `confirmar` (`confirmar: boolean, const: true`). `backend/src/main/java/br/com/compasso/aluno/dto/AlunoAnonimizacaoRequest.java:11-12` exige `boolean confirmar` com `@AssertTrue`. `frontend/tests/alunos-api.test.ts:119-130` afirma body `{ senha: 'senha-segura', confirmar: true }`. Busca textual no worktree nÃ£o encontrou `confirmarIrreversibilidade` no fluxo de `alunosApi.ts`. | **DivergÃªncia nÃ£o confirmada no SHA auditado.** O relatÃ³rio anterior estava incorreto neste ponto. |
| D2 â€” cobranÃ§as do aluno | `alunosApi.ts:96-102` monta `page,size,alunoId` e chama `GET /cobrancas${query}`. `openapi.yaml:910-930` define `GET /cobrancas` com `mes,status,alunoId,page,size,sort`. `FinanceiroController.java:99-108` aceita `alunoId` e paginaÃ§Ã£o. `useAlunoCobrancas.ts` consome `listCobrancasAluno`; `AlunoCobrancasSection.tsx` renderiza paginaÃ§Ã£o read-only. `alunos-api.test.ts:74-76` afirma `/cobrancas?page=0&size=20&alunoId=a1`. | **DivergÃªncia nÃ£o confirmada no SHA auditado.** O cliente jÃ¡ estÃ¡ alinhado ao contrato existente; nÃ£o criar endpoint nem alterar backend. |
| D3 â€” imutabilidade de plano apÃ³s primeira cobranÃ§a | `openapi.yaml:1448-1452` declara que todos os campos do patch ficam imutÃ¡veis apÃ³s primeira cobranÃ§a, inclusive cancelada. `FinanceiroService.java:189` bloqueia atualizaÃ§Ã£o quando `cobrancaRepository.existsByPlanoId(plano.getId())` Ã© verdadeiro. `PlanoResponse.java`/`PlanoApi` (`types/api.ts:64-73`) nÃ£o expÃµem indicador de existÃªncia de cobranÃ§a. `FinanceiroApiTest` contÃ©m `patchDePlanoComCobrancaRetorna409`. `AlunoPlanosSection.tsx:158-176,232-247` permite editar plano ativo e trata erro da API. | **NÃ£o hÃ¡ informaÃ§Ã£o contratual confiÃ¡vel no `PlanoApi` para prÃ©-bloquear ediÃ§Ã£o no frontend.** O 409 do backend Ã© proteÃ§Ã£o funcional correta. Melhoria de UX prÃ©via sÃ³ seria segura com campo/endpoint contratual explÃ­cito. |
| D4 â€” cobranÃ§as na ficha | Escopo do Gate 2 inclui consulta de cobranÃ§as vinculadas ao aluno na ficha como dependÃªncia G2.2; baixa/cancelamento/resumo/exportaÃ§Ã£o mensal ficam em G2.3. `AlunoCobrancasSection.tsx` Ã© read-only. | **Reclassificado: limite de escopo, nÃ£o divergÃªncia tÃ©cnica.** |

#### Matriz funcional â€” Alunos

| Funcionalidade | Frontend | OpenAPI | Backend/testes | ClassificaÃ§Ã£o G2.2 |
|---|---|---|---|---|
| Listagem/paginaÃ§Ã£o/busca por nome/filtro ativo | Implementado (`AlunosPage.tsx`, `useAlunos.ts`) | `GET /alunos` com `page,size,sort,nome,ativo` | `AlunoController.listar`, `AlunoApiTest` | NecessÃ¡rio no G2.2 (integrar) |
| Ficha/detalhe | Implementado (`AlunoDetailPage.tsx`, `useAluno.ts`) | `GET /alunos/{alunoId}` | `AlunoController.obter`, testes 404/isolamento | NecessÃ¡rio no G2.2 |
| Cadastro | Implementado (`AlunoCreatePage.tsx`, `AlunoForm.tsx`) | `POST /alunos` | `AlunoService.criar`, `AlunoApiTest` | NecessÃ¡rio no G2.2 |
| EdiÃ§Ã£o parcial | Implementado (PATCH de campos alterados) | `PATCH /alunos/{alunoId}` merge-patch | `AlunoPatchRequest` com presenÃ§a; `AlunoApiTest` | NecessÃ¡rio no G2.2 |
| ResponsÃ¡vel legal <18 | Implementado | `responsavelLegal` create/patch; SPEC RN16 | `AlunoService.validarResponsavelLegal`, `AlunoApiTest` | NecessÃ¡rio no G2.2 |
| HistÃ³rico de aulas | Implementado read-only | `GET /alunos/{alunoId}/historico-aulas` | controller/serviÃ§o aluno | NecessÃ¡rio no G2.2 (dependÃªncia Agenda read-only) |
| CobranÃ§as do aluno na ficha | Implementado read-only | `GET /cobrancas?alunoId=...` | `FinanceiroController.listarCobrancas` | NecessÃ¡rio no G2.2 (consulta read-only; aÃ§Ãµes G2.3 excluÃ­das) |
| PrÃ©via inativaÃ§Ã£o / inativar | Implementado | `GET/POST /alunos/{alunoId}/inativacao*` | use case/controller; integraÃ§Ã£o de inativaÃ§Ã£o | NecessÃ¡rio no G2.2 |
| ReativaÃ§Ã£o | Implementado | `POST /alunos/{alunoId}/reativacao` | `AlunoOperacoesApiTest` | NecessÃ¡rio no G2.2 |
| ExportaÃ§Ã£o individual CSV | Implementado | `POST /alunos/{alunoId}/exportacao` `{senha}` | `AlunoOperacoesApiTest` | NecessÃ¡rio no G2.2 |
| PrÃ©via/anonimizaÃ§Ã£o | Implementado | `GET /anonimizacao/previa`, `POST /anonimizacao` `{senha,confirmar:true}` | `AlunoAnonimizacaoRequest`; `AlunoOperacoesApiTest` | NecessÃ¡rio no G2.2 (contrato compatÃ­vel no SHA) |

#### Matriz funcional â€” Planos

| Funcionalidade | Frontend | OpenAPI | Backend/testes | ClassificaÃ§Ã£o G2.2 |
|---|---|---|---|---|
| Listar planos do aluno | Implementado | `GET /alunos/{alunoId}/planos` | `FinanceiroController.listarPlanos` | NecessÃ¡rio no G2.2 |
| Criar plano | Implementado, bloqueio UI aluno inativo | `POST /alunos/{alunoId}/planos` | `FinanceiroService.criar` | NecessÃ¡rio no G2.2 |
| Editar plano | Implementado, merge-patch | `PATCH /planos/{planoId}` | `FinanceiroService.atualizar`; `existsByPlanoId` bloqueia apÃ³s primeira cobranÃ§a | NecessÃ¡rio no G2.2 |
| Encerrar plano | Implementado com confirmaÃ§Ã£o | `POST /planos/{planoId}/encerramento` 204 | `FinanceiroService.encerrar`; testes futuro/passado/atual | NecessÃ¡rio no G2.2 |
| MENSAL/POR_AULA condicionais | Implementado | `PlanoCreate/Plano/Patch` | `validarConfiguracao` (`FinanceiroService.java:853-882`) | NecessÃ¡rio no G2.2 |
| Imutabilidade apÃ³s primeira cobranÃ§a | 409 tratado; sem prÃ©-bloqueio confiÃ¡vel | ImutÃ¡vel apÃ³s primeira cobranÃ§a, inclusive cancelada | `existsByPlanoId` + teste 409 | **Melhoria de UX posterior / dependente de contrato**; proteÃ§Ã£o funcional existe |
| Aluno inativo nÃ£o recebe plano | Implementado | SPEC/RN20 | validaÃ§Ã£o no serviÃ§o | NecessÃ¡rio no G2.2 |

#### Matriz de compatibilidade Frontend Ã— OpenAPI Ã— Backend

| Fluxo | Frontend | OpenAPI | Backend | Status |
|---|---|---|---|---|
| `GET /alunos` | `alunosApi.ts:28-36` | `page,size,sort,nome,ativo` | `AlunoController.listar` | CompatÃ­vel |
| `POST/PATCH/GET /alunos*` | `alunosApi.ts:38-56` | `AlunoCreate/Aluno/AlunoPatch` | DTOs com presenÃ§a merge-patch | CompatÃ­vel |
| `GET /alunos/{id}/historico-aulas` | `alunosApi.ts:57-65` | paginado | controller aluno | CompatÃ­vel |
| `GET /cobrancas?alunoId=` (ficha) | `alunosApi.ts:96-102` | `openapi.yaml:910-930` | `FinanceiroController.java:99-108` | CompatÃ­vel |
| `POST /alunos/{id}/exportacao` | `alunosApi.ts:120-125` | `{senha}` | exportaÃ§Ã£o CSV | CompatÃ­vel |
| `POST /alunos/{id}/anonimizacao` | `alunosApi.ts:131-135` envia `confirmar:true` | `openapi.yaml:591-594` | `AlunoAnonimizacaoRequest.java:11-12` | CompatÃ­vel |
| InativaÃ§Ã£o/reativaÃ§Ã£o | `alunosApi.ts:104-118` | paths compatÃ­veis | controllers/use cases | CompatÃ­vel |
| Planos CRUD/encerramento | `alunosApi.ts:67-94` | `/alunos/{id}/planos`, `/planos/{id}`, `/encerramento` | `FinanceiroController` | CompatÃ­vel |

#### DivergÃªncias confirmadas, melhorias e limites

| ID | ClassificaÃ§Ã£o | Achado | EvidÃªncia | AÃ§Ã£o |
|---|---|---|---|---|
| D3 | **Melhoria de UX posterior / dependÃªncia contratual** | UI permite abrir ediÃ§Ã£o de plano ativo, mas backend pode rejeitar com 409 apÃ³s primeira cobranÃ§a (inclusive cancelada). NÃ£o hÃ¡ campo confiÃ¡vel em `PlanoApi` para prÃ©-bloqueio. | `openapi.yaml:1448-1452`; `FinanceiroService.java:189`; `PlanoResponse.java`; `frontend/src/features/alunos/types/api.ts:64-73`; `AlunoPlanosSection.tsx:232-247` | Manter 409 como proteÃ§Ã£o funcional. SÃ³ prÃ©-bloquear/desabilitar com informaÃ§Ã£o contratual confiÃ¡vel (campo/endpoint), decisÃ£o futura. |
| D4 | **Limite de escopo** | CobranÃ§as na ficha do aluno sÃ£o read-only em G2.2; baixa, cancelamento, resumo mensal, listagem operacional e exportaÃ§Ã£o financeira ficam em G2.3. | `AlunoCobrancasSection.tsx`; escopo Gate 2 | NÃ£o antecipar G2.3. |
| D5 | **Melhoria posterior** | Regex de e-mail no frontend Ã© mais simples que validaÃ§Ã£o backend. | `AlunoForm.tsx:90-94`; `AlunoCreateRequest.java:26-28` | Backend permanece autoritativo. |

#### Pontos compatÃ­veis confirmados

- AnonimizaÃ§Ã£o: body jÃ¡ usa `confirmar: true` no SHA auditado.
- CobranÃ§as da ficha: cliente jÃ¡ usa `GET /cobrancas?alunoId=...`, compatÃ­vel com OpenAPI/backend.
- Merge-patch aluno/plano: usado com `application/merge-patch+json`.
- Rotas, paginaÃ§Ã£o e fluxos sensÃ­veis de aluno/plano possuem cobertura de testes mockados/frontend e testes backend relevantes por evidÃªncia.

#### AvaliaÃ§Ã£o dos testes existentes

- **Frontend (Vitest, mockados):** `alunos-api.test.ts` cobre contratos de serviÃ§o, incluindo anonimizaÃ§Ã£o com `confirmar:true` e cobranÃ§as por `/cobrancas?alunoId=`; `alunos.test.tsx`, `alunos-b2.test.tsx`, `alunos-b3.test.tsx` cobrem UI, isolamento Aâ†’B, StrictMode, histÃ³rico/cobranÃ§as/planos e ciclo de vida. LimitaÃ§Ã£o: sem integraÃ§Ã£o HTTP real/Supabase/E2E integrado.
- **Backend (JUnit, majoritariamente Testcontainers):** `AlunoApiTest` (14 testes) cobre CRUD/validaÃ§Ã£o/merge-patch/isolamento; `AlunoOperacoesApiTest` (7 testes) cobre reativaÃ§Ã£o/exportaÃ§Ã£o/anonimizaÃ§Ã£o/415; `FinanceiroApiTest` inclui casos de plano (criaÃ§Ã£o, duplicidade, por aula, config invÃ¡lida, patch, 409 apÃ³s cobranÃ§a, encerramento futuro/passado/atual, 404 cross-tenant). NÃ£o executados nesta auditoria.

#### Riscos e dependÃªncias

- **OperaÃ§Ãµes sensÃ­veis:** inativaÃ§Ã£o, reativaÃ§Ã£o, exportaÃ§Ã£o e anonimizaÃ§Ã£o exigem validaÃ§Ã£o integrada real em G2.7; nÃ£o executar contra dados reais.
- **Imutabilidade de plano:** backend protege com 409; UX pode ser melhorada sÃ³ com informaÃ§Ã£o contratual confiÃ¡vel.
- **DependÃªncias:** histÃ³rico de aulas depende de leitura de agenda; cobranÃ§as da ficha dependem de financeiro read-only. NÃ£o antecipar G2.3/G2.4.

#### Escopo recomendado para G2.2

- Integrar alunos/planos ao backend real conforme contratos compatÃ­veis jÃ¡ identificados.
- Tratar 400/401/403/404/409/429/rede com padrÃµes G2.0; preservar sessÃ£o em falhas inconclusivas.
- Validar fluxos sensÃ­veis (exportaÃ§Ã£o, inativaÃ§Ã£o, reativaÃ§Ã£o, anonimizaÃ§Ã£o) com confirmaÃ§Ãµes e estados busy.
- Manter cobranÃ§a da ficha como consulta read-only; excluir aÃ§Ãµes G2.3.
- Registrar qualquer necessidade de campo contratual para UX de imutabilidade de plano como decisÃ£o futura, sem inventar heurÃ­stica.

#### Itens explicitamente excluÃ­dos

- G2.3 (baixa, cancelamento, resumo mensal, exportaÃ§Ã£o mensal, listagem operacional).
- G2.4, G2.5, G2.6.
- Migrations/Supabase real, integraÃ§Ã£o HTTP real, deploy, PR, merge.

#### ImplementaÃ§Ã£o G2.2 (incremental)

**Data:** 28/11/2026.  
**Branch:** `feat/gate-2-g2-2-students-plans` (baseada em `origin/docs/gate-2-frontend-backend-integration-plan` jÃ¡ atualizada com a correÃ§Ã£o documental 12.8, HEAD base documental `a3eec0f62901786cb21a81dfb41e34fc56fe887a` + commit documental `02166ff`).  
**Escopo:** implementar apenas lacunas comprovadas do G2.2, preservando fluxos compatÃ­veis jÃ¡ existentes.

##### Lacunas comprovadas antes da implementaÃ§Ã£o

- **Nenhuma divergÃªncia contratual confirmada** no SHA auditado (D1/D2 revalidadas como compatÃ­veis).
- **InconsistÃªncia pÃ³s-mutaÃ§Ã£o nÃ£o comprovada (revisÃ£o corretiva):** em `AlunoDetailPage.tsx`, as seÃ§Ãµes `historico/cobrancas/planos` sÃ£o renderizadas condicionalmente apenas quando a aba correspondente estÃ¡ ativa; `AlunoLifecycleSection` estÃ¡ na aba `dados`. Durante inativaÃ§Ã£o/reativaÃ§Ã£o/anonimizaÃ§Ã£o, as seÃ§Ãµes dependentes nÃ£o estÃ£o montadas. Ao trocar de aba, os componentes sÃ£o montados e os hooks (`useAlunoHistorico`, `useAlunoCobrancas`, `usePlanosAluno`) executam consulta no `useEffect` de montagem. Portanto, o `refreshKey` adicionado no commit `e7aa3d1` era redundante.

##### AlteraÃ§Ãµes realizadas

- **RevisÃ£o corretiva (atual):** removida a lÃ³gica redundante de `contentRefreshKey`/`handleAlunoChanged`/`refreshKey` de `AlunoDetailPage.tsx`, hooks e seÃ§Ãµes de histÃ³rico/cobranÃ§as/planos, restaurando as assinaturas anteriores desses componentes/hooks. `AlunoLifecycleSection` volta a receber `onRefresh={refetch}` do aluno.
- **Nenhuma alteraÃ§Ã£o funcional adicional necessÃ¡ria no G2.2** foi identificada apÃ³s inspeÃ§Ã£o objetiva dos fluxos de alunos/planos.

##### Funcionalidades verificadas e preservadas

- Contratos/serviÃ§os G2.2 compatÃ­veis: `alunosApi.ts` (anonimizaÃ§Ã£o `{senha, confirmar:true}`; cobranÃ§as da ficha via `GET /cobrancas?alunoId=...`; merge-patch aluno/plano; exportaÃ§Ã£o; inativaÃ§Ã£o/reativaÃ§Ã£o/prÃ©vias).
- Fluxos de listagem/paginaÃ§Ã£o/busca/filtro, cadastro, ediÃ§Ã£o parcial, responsÃ¡vel legal <18, detalhe/ficha, histÃ³rico read-only, cobranÃ§as read-only na ficha, planos (MENSAL/POR_AULA, condicionais, encerramento, 409 tratado), inativaÃ§Ã£o/reativaÃ§Ã£o/exportaÃ§Ã£o/anonimizaÃ§Ã£o.
- ExportaÃ§Ã£o CSV Ã© operaÃ§Ã£o de leitura/download; nÃ£o foi tratada como mutaÃ§Ã£o de dados do aluno e nÃ£o dispara invalidaÃ§Ã£o de seÃ§Ãµes dependentes.
- Tratamento G2.0/G2.1 preservado: sessÃ£o/CSRF/cookies/401 UNAUTHORIZED vs outros 401/unavailable/Retry-After/Content-Disposition, sem enfraquecimento.

##### Testes e validaÃ§Ãµes (apÃ³s revisÃ£o corretiva)

- `npx vitest run tests/alunos-api.test.ts tests/alunos.test.tsx tests/alunos-b2.test.tsx tests/alunos-b3.test.tsx` â€” **4 arquivos, 49 testes passaram** (exit 0).
- `npm run test:run` â€” **31 arquivos, 272 testes passaram**. Resumo Vitest verde; wrapper PowerShell retornou exit code 1 por `NativeCommandError` em stderr do jsdom (`Not implemented: navigation to another Document`), nÃ£o por falha de teste.
- `npm run typecheck` â€” **exit 0**.
- `npm run lint` â€” **exit 0**, 0 erros, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `frontend/src/features/agenda/components/LessonCreatePanel.tsx` e `frontend/src/pages/professor/ProfilePage.tsx`).
- `npm run build` â€” **exit 0** (build concluÃ­do); warning preexistente de chunk grande (>500kB).

##### LimitaÃ§Ãµes e pendÃªncias

- Sem integraÃ§Ã£o HTTP real Viteâ†”Backend; sem validaÃ§Ã£o contra Supabase real; sem mutaÃ§Ãµes reais.
- D3 permanece: imutabilidade de plano apÃ³s primeira cobranÃ§a (inclusive cancelada) Ã© protegida por 409 no backend; nÃ£o hÃ¡ campo contratual confiÃ¡vel para prÃ©-bloqueio em UX.
- D4 permanece como limite de escopo: G2.3 nÃ£o implementado (baixa/cancelamento/resumo/exportaÃ§Ã£o mensal/listagem operacional).
- HomologaÃ§Ã£o ponta a ponta reservada para G2.7.

#### ConfirmaÃ§Ã£o de limites

- Nenhum contrato OpenAPI, SPEC, backend, migration, deploy, PR ou merge foi alterado.
- Nenhum teste real HTTP/Supabase foi executado; nenhum dado real foi criado/alterado/exportado/anonimizado.
- DiagnÃ³stico e implementaÃ§Ã£o registrados no documento temporÃ¡rio existente, sem documento paralelo.

### 12.9 G2.3 â€” Financeiro (diagnÃ³stico read-only)

**Data:** 28/11/2026.  
**Worktree de auditoria:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis`.  
**Branch:** `audit/gate-2-g2-3-finance-diagnosis` (tracking `origin/docs/gate-2-frontend-backend-integration-plan`).  
**SHA auditado:** `e646d693f44a79864b80e92918c5bbf09d244a55` (merge PR #76 em `docs/gate-2-frontend-backend-integration-plan`, confirmado em `origin`).  
**Estado Git inicial/final:** `git fetch origin` executado; `git status --short` limpo no inÃ­cio e no final, exceto este registro documental em `docs/development/GATE-2-INTEGRATION-PLAN-TEMPORARY.md`. Nenhum cÃ³digo, contrato, SPEC, migration, configuraÃ§Ã£o, teste real, deploy, PR, merge ou push foi realizado.

#### Fontes e arquivos inspecionados

- **Contrato/SPEC:** `docs/api/openapi.yaml` (paths `/cobrancas`, `/cobrancas/resumo`, `/cobrancas/{cobrancaId}`, `/cobrancas/{cobrancaId}/baixa`, `/cobrancas/{cobrancaId}/cancelamento`, `/cobrancas/exportacao`; schemas `StatusCobranca`, `Cobranca`, `CobrancaResumoMensal*`), `docs/specs/financeiro.md`.
- **Frontend financeiro:** `frontend/src/features/financeiro/index.ts`, `pages/FinanceiroPage.tsx`, `services/financeiroApi.ts`, `hooks/useCobrancas.ts`, `hooks/useCobrancaResumo.ts`, `types/api.ts`, `types/index.ts`, `utils/errors.ts`, `utils/format.ts`.
- **Frontend compartilhado:** `frontend/src/services/api/client.ts`, `frontend/src/services/api/index.ts`, `frontend/src/utils/download.ts`, `frontend/src/types/api.ts`.
- **Backend financeiro:** `controller/FinanceiroController.java`, `service/FinanceiroService.java`, `repository/CobrancaRepository.java`, `entity/Cobranca.java`, `entity/CobrancaStatus.java`, `dto/CobrancaResponse.java`, `dto/CobrancaResumoMensalResponse.java`, `dto/CobrancaBaixaRequest.java`, `dto/CobrancaExportacaoRequest.java`, `dto/CobrancaCsv.java`, `dto/CobrancaExportacaoDados.java`.
- **CORS/seguranÃ§a:** `backend/src/main/java/br/com/compasso/application/security/SecurityConfig.java` (exposed headers).
- **Testes:** `frontend/tests/financeiro-api.test.ts`, `frontend/tests/financeiro-b4.test.tsx`; `backend/src/test/java/br/com/compasso/financeiro/FinanceiroApiTest.java`, `FinanceiroResumoApiTest.java`, `FinanceiroRegrasIntegrationTest.java`, referÃªncias em `AgendaFinanceiroIntegrationTest.java` e `EncerrarContaConcorrenciaAgendaFinanceiroIntegrationTest.java`.

#### Arquitetura financeira encontrada

- **Frontend:** feature `financeiro` com pÃ¡gina Ãºnica `FinanceiroPage` (resumo mensal, filtros, tabela paginada, diÃ¡logos de baixa/cancelamento, exportaÃ§Ã£o CSV). Hooks `useCobrancas`/`useCobrancaResumo` fazem fetch com `apiRequest`, controlam loading/refreshing/erro/stale data e expÃµem `refetch`. `financeiroApi.ts` usa `apiRequest`/`apiDownload` do cliente central; exportaÃ§Ã£o delega download ao `triggerDownload`. Erros exibidos via `getApiErrorMessage`/`getApiFieldErrors`.
- **Backend:** `FinanceiroController` expÃµe endpoints sob `/api/v1/cobrancas*`, valida `mes`/`sort`, aplica allowlist de sort (`id,vencimentoEm,periodoInicio,periodoFim,valor,status`), direÃ§Ã£o `asc|desc`, desempate por `id` quando ausente. `FinanceiroService` resolve professor pela sessÃ£o, aplica escopo por `professorId`, usa `Specification` para filtros, calcula resumo por queries agregadas (`somarRecebidoPorMes`, `resumirDistribuicaoVencimentoPorMes`, `contarEmAtrasoAtuais`), executa baixa/cancelamento com locks pessimistas e ordem de bloqueio contaâ†’planoâ†’aulaâ†’cobranÃ§a, exporta CSV com senha confirmada, BOM UTF-8, CRLF, escape RFC 4180 e neutralizaÃ§Ã£o de fÃ³rmula.
- **Contrato:** OpenAPI descreve paginaÃ§Ã£o `page/size/sort`, filtro `mes` YYYY-MM America/Sao_Paulo, `status` enum, `alunoId` UUID, resumo com `totalRecebido`, `distribuicaoVencimento` por vencimento/situaÃ§Ã£o atual (exclui CANCELADO) e `quantidadeCobrancasEmAtraso` global; baixa recebe `recebidoEm` + `formaPagamento?`; cancelamento sem body e 204; exportaÃ§Ã£o exige `mes`+`senha`, retorna `text/csv`, 200/400/401/403/429.

#### Matriz comparativa Frontend Ã— OpenAPI Ã— Backend

| Aspecto | Frontend | OpenAPI | Backend/Testes | ConclusÃ£o |
|---|---|---|---|---|
| Listagem `GET /cobrancas` | `financeiroApi.listCobrancas` envia `mes,status,alunoId,page,size,sort`; `FinanceiroPage` usa filtros mes/status/alunoId e paginaÃ§Ã£o, sem controle de sort UI. | Query `mes,status,alunoId,page,size,sort`; sort permitido `id,vencimentoEm,periodoInicio,periodoFim,valor,status`, padrÃ£o `id,asc`, desempate por id. | `FinanceiroController.listarCobrancas` valida sort allowlist/direÃ§Ã£o; `FinanceiroService.listarCobrancas` filtra por `professorId`, status, alunoId e vencimento no mÃªs. `FinanceiroApiTest` cobre filtros, ordenaÃ§Ã£o permitida/rejeitada, padrÃ£o/desempate, 404 inexistente/outro professor. | **CompatÃ­vel com lacuna funcional comprovada de UI:** ordenaÃ§Ã£o suportada por contrato/backend, mas UI nÃ£o expÃµe controle de sort. |
| Resumo `GET /cobrancas/resumo` | `getCobrancaResumoMensal(mes)`; `useCobrancaResumo` refetch por mÃªs/refreshKey; UI mostra total recebido, distribuiÃ§Ã£o pago/pendente/em atraso e indicador global de atraso. | `mes` obrigatÃ³rio YYYY-MM; campos `mes,totalRecebido,distribuicaoVencimento,quantidadeCobrancasEmAtraso`; atraso global sem recorte mensal; distribuiÃ§Ã£o por vencimento no mÃªs, exclui canceladas. | `resumirMes` usa `somarRecebidoPorMes` (PAGO por `dataPagamento` no mÃªs), `resumirDistribuicaoVencimentoPorMes` (vencimento no mÃªs, status<>cancelado, situaÃ§Ã£o atual por hoje), `contarEmAtrasoAtuais` global. `FinanceiroResumoApiTest` cobre regras, zeros, timezone/clock, isolamento, mÃªs sem pagamentos. | **CompatÃ­vel.** |
| Baixa `POST /cobrancas/{id}/baixa` | Envia `recebidoEm`, `formaPagamento` (vazioâ†’null). DiÃ¡logo com confirmaÃ§Ã£o, busy, disabled, refetch lista+resumo em sucesso; erro 409/validaÃ§Ã£o sem sucesso. | Body `recebidoEm` date obrigatÃ³rio, `formaPagamento` string|null max 30. 200 com Cobranca; 400/401/403/404/409. | `baixar` exige conta ativa, lock plano/aula/cobranÃ§a, rejeita nÃ£o-PENDENTE (409), rejeita `recebidoEm` futuro (400), grava baixa integral. Testes cobrem baixa OK, 409 jÃ¡ baixada, 404 outro professor, data futura, concorrÃªncia. | **CompatÃ­vel.** |
| Cancelamento `POST /cobrancas/{id}/cancelamento` | POST sem body, confirmaÃ§Ã£o, busy, refetch lista+resumo; 409 sem sucesso. | 204; 401/403/404/409. | `cancelar` exige conta ativa, locks, rejeita PAGO (409) e CANCELADO (409), cancela PENDENTE e salva. Testes cobrem 204, 409 pago/cancelado, 404 outro professor, concorrÃªncia baixa x cancelamento. | **CompatÃ­vel.** |
| ExportaÃ§Ã£o `POST /cobrancas/exportacao` | Envia `{mes, senha}`; usa `apiDownload`, lÃª `Content-Disposition`, `triggerDownload`; sucesso sÃ³ apÃ³s download; valida mÃªs/senha localmente; trata 403/429/erros. | Body `mes` YYYY-MM, `senha` minLength 1. 200 `text/csv` binary; 400/401/403/429; header `Content-Disposition` documentado na resposta 200 nesta etapa. | `exportarCsv` confirma senha (`403 FORBIDDEN`), filtra pagas por mÃªs (`buscarPagasPorMes` por `dataPagamento`), gera CSV BOM UTF-8, cabeÃ§alho fixo, CRLF, escape RFC4180, neutralizaÃ§Ã£o fÃ³rmula, nome `cobrancas-{mes}.csv`. Controller retorna `Content-Disposition: attachment; filename*=UTF-8''...` e `Content-Type: text/csv;charset=UTF-8`. | **CompatÃ­vel.** A lacuna documental identificada no diagnÃ³stico foi corrigida na implementaÃ§Ã£o G2.3; a leitura real no navegador permanece para G2.7. |
| Isolamento/erros/sessÃ£o | Usa cliente central com `credentials: include`, CSRF em mÃ©todos unsafe, tratamento `ApiError`/`Retry-After`/401 UNAUTHORIZED. | 401/403/404/409/429 problem+json; seguranÃ§a de sessÃ£o/CSRF global. | Services filtram por `professorId`; outro professor recebe 404 em cobranÃ§a/aÃ§Ãµes. `SecurityConfig` expÃµe `X-Request-Id, Content-Disposition, Retry-After`. | **CompatÃ­vel.** |

#### Matriz de funcionalidades

| Funcionalidade | Status | EvidÃªncia | ObservaÃ§Ã£o |
|---|---|---|---|
| Listagem de cobranÃ§as com filtros mes/status/alunoId | CompatÃ­vel | `financeiroApi.ts:21-31`, `FinanceiroPage.tsx:353-382`, `FinanceiroController.java:99-108`, `FinanceiroService.java:262-339`, `FinanceiroApiTest` filtros/404/tenant. | Sem operaÃ§Ã£o real executada. |
| PaginaÃ§Ã£o | CompatÃ­vel | `FinanceiroPage.tsx:527-529`, `PageResponse`/Pageable padrÃ£o, `FinanceiroApiTest` ordenaÃ§Ã£o/padrÃ£o. | UI usa pÃ¡gina/tamanho fixo 20. |
| OrdenaÃ§Ã£o | Lacuna funcional comprovada (UI) | OpenAPI/Controller aceitam sort allowlist; `FinanceiroPage.tsx` nÃ£o envia/expÃµe sort. | Backend jÃ¡ pronto; falta controle/UI se desejado. |
| Resumo mensal | CompatÃ­vel | `useCobrancaResumo.ts`, `FinanceiroPage.tsx:261-305`, `FinanceiroService.java:280-313`, `FinanceiroResumoApiTest.java`. | Regras de recebimento/vencimento/atraso global cobertas por teste. |
| Baixa de cobranÃ§a | CompatÃ­vel | `FinanceiroPage.tsx:430-442,147-182`, `FinanceiroService.java:351-389`, `FinanceiroRegrasIntegrationTest` data futura/concorÃªncia. | IdempotÃªncia por repetiÃ§Ã£o retorna 409, nÃ£o 200/204. |
| Cancelamento de cobranÃ§a | CompatÃ­vel | `FinanceiroPage.tsx:445-456,184-214`, `FinanceiroService.java:392-427`, `FinanceiroApiTest` 204/409 pago/cancelado. | RepetiÃ§Ã£o de cancelado retorna 409. |
| ExportaÃ§Ã£o CSV mensal | CompatÃ­vel | `FinanceiroPage.tsx:385-409,216-246`, `FinanceiroService.java:766-827`, `FinanceiroController.java:162-176`, `FinanceiroRegrasIntegrationTest` CSV/BOM/escaping/senha/isolamento. | NÃ£o confundir com exportaÃ§Ã£o individual de aluno/conta. |
| AtualizaÃ§Ã£o apÃ³s mutaÃ§Ã£o | CompatÃ­vel | `FinanceiroPage.tsx` chama `refetch()` e `refetchResumo()` apÃ³s baixa/cancelamento sucesso. | Coberto por teste de UI mockado. |

#### DivergÃªncias comprovadas

- **G2.3-D1 â€” OrdenaÃ§Ã£o nÃ£o exposta na UI financeira (lacuna funcional comprovada, baixa/mÃ©dia severidade para G2.3).** O contrato e o backend suportam `sort` com allowlist e ordenaÃ§Ã£o padrÃ£o (`openapi.yaml:914,929`; `FinanceiroController.java:47-69,102-107`; `FinanceiroApiTest` ordenaÃ§Ã£o). O frontend lista/pagina/filtra, mas nÃ£o possui controle de ordenaÃ§Ã£o nem envia `sort` (`financeiroApi.ts:22-30`, `FinanceiroPage.tsx` sem estado/controle de sort). Impacto: usuÃ¡rio nÃ£o consegue ordenar por vencimento/valor/status/perÃ­odo na UI, embora a capacidade exista no backend. AÃ§Ã£o recomendada no G2.3: decidir se a ordenaÃ§Ã£o entra no escopo mÃ­nimo; se entrar, adicionar controle acessÃ­vel e testes; se nÃ£o, registrar explicitamente como exclusÃ£o consciente.

#### Riscos e pontos que exigem validaÃ§Ã£o

- **R1 â€” ValidaÃ§Ã£o HTTP real de download CSV no navegador (Risco que exige validaÃ§Ã£o).** `apiDownload` lÃª `Content-Disposition` e o backend/CORS expÃµem o header; testes frontend sÃ£o mockados. Confirmar em G2.7 com Viteâ†”Backend real que o navegador recebe filename e blob corretamente sob CORS/CSRF/sessÃ£o.
- **R2 â€” SemÃ¢ntica de repetiÃ§Ã£o/idempotÃªncia em baixa/cancelamento (Risco que exige validaÃ§Ã£o).** RepetiÃ§Ãµes retornam 409 com mensagens de conflito (`FinanceiroService.java:378-379,418-423`; testes). Isso Ã© seguro, mas UX e automaÃ§Ãµes devem tratar 409 como estado jÃ¡ concluÃ­do/conflitante, nÃ£o como sucesso silencioso.
- **R3 â€” OrdenaÃ§Ã£o/parametros nÃ£o usados pela UI (Limite de escopo/dependÃªncia de decisÃ£o).** `sort` e combinaÃ§Ãµes possÃ­veis existem no contrato; sem UI, nÃ£o hÃ¡ cobertura E2E de uso real. Decidir escopo antes de implementar.
- **R4 â€” Resumo depende de relÃ³gio America/Sao_Paulo e dados reais (Risco que exige validaÃ§Ã£o).** Backend usa `Clock` com zona SP; testes cobrem cenÃ¡rios. Validar em G2.7 com dados reais/supabase que a virada de dia/mÃªs e timezone nÃ£o geram percepÃ§Ã£o divergente.
- **R5 â€” DocumentaÃ§Ã£o OpenAPI do header de download (corrigido na implementaÃ§Ã£o G2.3).** O diagnÃ³stico identificou ausÃªncia de `Content-Disposition` na resposta 200; a implementaÃ§Ã£o G2.3 adicionou a declaraÃ§Ã£o ao OpenAPI, alinhando o contrato ao header jÃ¡ enviado pelo Backend. A validaÃ§Ã£o do header/download no navegador continua pendente para G2.7.

#### AvaliaÃ§Ã£o dos testes existentes

- **Frontend:** `tests/financeiro-api.test.ts` cobre montagem de query/paths/body para listagem, get, baixa, cancelamento, exportaÃ§Ã£o e resumo. `tests/financeiro-b4.test.tsx` cobre filtros/paginaÃ§Ã£o UI, baixa/cancelamento com 409, exportaÃ§Ã£o com senha e sucesso somente apÃ³s download, erros 403/429 de exportaÃ§Ã£o, resumo, stale/error/retry e atualizaÃ§Ã£o apÃ³s mutaÃ§Ãµes. LimitaÃ§Ã£o: mocks de `apiRequest/apiDownload`; sem navegador real, sem CORS real, sem download real via backend, sem sessÃ£o CSRF real.
- **Backend:** `FinanceiroApiTest` cobre listagem/filtros/sort/ordem padrÃ£o/desempate/404/tenant/baixa/cancelamento bÃ¡sicos. `FinanceiroResumoApiTest` cobre regras de cÃ¡lculo, mÃªs vazio, transiÃ§Ã£o por clock, isolamento, vencimentos sem pagamentos, pendente no mÃªs futuro. `FinanceiroRegrasIntegrationTest` cobre exportaÃ§Ã£o CSV contrato (BOM, header, CRLF, escaping/formula, filtro por mÃªs/recebimento, senha invÃ¡lida 403, isolamento), baixa data futura, concorrÃªncia baixa/cancelamento e cenÃ¡rios financeiros relacionados. NÃ£o executados nesta auditoria; dependem de ambiente Maven/Docker conforme padrÃ£o do projeto.
- **Lacunas de teste para G2.7/G2.3:** E2E integrado Viteâ†”Backend para download CSV e headers; validaÃ§Ã£o real de sessÃ£o/CSRF/Retry-After em 429; testes de ordenaÃ§Ã£o UI caso sort seja exposto; testes de acessibilidade/foco nos diÃ¡logos sob integraÃ§Ã£o real; confirmaÃ§Ã£o de comportamento com Supabase existente sem mutaÃ§Ãµes indevidas.

#### Escopo recomendado para implementaÃ§Ã£o G2.3

- Integrar Financeiro ao backend real preservando contratos existentes: listagem/filtros/paginaÃ§Ã£o, resumo mensal, baixa, cancelamento, exportaÃ§Ã£o CSV.
- Manter tratamento centralizado de erros/sessÃ£o/CSRF/Retry-After/Content-Disposition jÃ¡ estabelecido em G2.0/G2.1.
- Preservar confirmaÃ§Ãµes, estados busy e prevenÃ§Ã£o de duplo envio em baixa/cancelamento/exportaÃ§Ã£o; manter atualizaÃ§Ã£o de lista+resumo apÃ³s mutaÃ§Ãµes.
- Decidir explicitamente sobre ordenaÃ§Ã£o na UI: incluir controle acessÃ­vel + testes, ou registrar exclusÃ£o consciente (recomendaÃ§Ã£o: tratar como decisÃ£o de produto; tecnicamente backend jÃ¡ pronto).
- NÃ£o alterar regra de cÃ¡lculo do resumo; usar backend como autoridade.

#### Itens explicitamente excluÃ­dos

- G2.4 Agenda e G2.6 privacidade/encerramento de conta.
- AlteraÃ§Ãµes de backend, OpenAPI, SPEC, migrations, CORS/seguranÃ§a, Docker/deploy.
- ExecuÃ§Ã£o de baixa/cancelamento/exportaÃ§Ã£o reais contra Supabase/dados reais.
- RemoÃ§Ã£o de mocks/fixtures; integraÃ§Ã£o HTTP real fica para G2.7.
- CriaÃ§Ã£o de outro projeto Supabase ou banco local/descartÃ¡vel.

#### LimitaÃ§Ãµes do diagnÃ³stico

- DiagnÃ³stico baseado em inspeÃ§Ã£o estÃ¡tica de cÃ³digo, contrato, SPEC e testes existentes; **nenhum teste foi executado** nesta etapa.
- NÃ£o houve chamadas HTTP reais ao backend, nem conexÃ£o/operaÃ§Ã£o real no Supabase.
- NÃ£o foi possÃ­vel validar em navegador real o comportamento de download CSV, CORS preflight e headers expostos; isso permanece para G2.7.
- Alguns testes backend referenciados podem depender de Docker/Testcontainers; sua executabilidade nÃ£o foi verificada aqui.

#### ImplementaÃ§Ã£o G2.3

**Data:** 28/11/2026.
**Branch:** `feat/gate-2-g2-3-finance` (baseada em `docs/gate-2-frontend-backend-integration-plan` atualizada, que contÃ©m G2.0 `c2bbd712`, G2.1 `a3eec0f6`, G2.2 `e646d693`).
**HEAD da branch documental base:** `e646d693f44a79864b80e92918c5bbf09d244a55`.
**Worktree:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis` (worktree atual, sem criaÃ§Ã£o de nova worktree).

##### Escopo efetivamente implementado

- VerificaÃ§Ã£o/inspeÃ§Ã£o do estado atual do mÃ³dulo Financeiro no Frontend, contratos OpenAPI/SPEC, backend financeiro e testes existentes.
- ConfirmaÃ§Ã£o de que os fluxos G2.3 jÃ¡ estavam compatÃ­veis e conectados pelo cliente HTTP centralizado (`apiRequest`/`apiDownload`, `credentials: include`, CSRF, tratamento de 401 UNAUTHORIZED/Retry-After/erros): listagem com filtros `mes/status/alunoId`, paginaÃ§Ã£o, resumo mensal, baixa, cancelamento, atualizaÃ§Ã£o de lista+resumo apÃ³s mutaÃ§Ãµes e exportaÃ§Ã£o CSV com confirmaÃ§Ã£o de senha.
- CorreÃ§Ã£o documental restrita no OpenAPI: inclusÃ£o do header `Content-Disposition` na resposta 200 de `POST /cobrancas/exportacao`, compatÃ­vel com o comportamento jÃ¡ existente no backend (`ContentDisposition.attachment().filename(cobrancas-{mes}.csv, UTF-8)`) e com a leitura no frontend (`apiDownload`/`getFilenameFromContentDisposition`).
- Nenhuma alteraÃ§Ã£o de regra financeira, backend, seguranÃ§a/CORS, banco, migration, deploy ou redesign de UI.

##### Endpoints conectados (jÃ¡ presentes no cÃ³digo, verificados)

- `GET /cobrancas` â€” listagem com `mes,status,alunoId,page,size,sort` suportados pelo contrato; UI expÃµe filtros/paginaÃ§Ã£o.
- `GET /cobrancas/resumo?mes=YYYY-MM` â€” resumo mensal.
- `GET /cobrancas/{cobrancaId}` â€” consulta por id (serviÃ§o disponÃ­vel).
- `POST /cobrancas/{cobrancaId}/baixa` â€” baixa com `recebidoEm, formaPagamento`.
- `POST /cobrancas/{cobrancaId}/cancelamento` â€” cancelamento sem body.
- `POST /cobrancas/exportacao` â€” exportaÃ§Ã£o CSV com `{mes, senha}`.

##### Arquivos alterados

- `docs/api/openapi.yaml` â€” adiciona `headers.Content-Disposition` na resposta 200 de `/cobrancas/exportacao`.
- `docs/development/GATE-2-INTEGRATION-PLAN-TEMPORARY.md` â€” registro de diagnÃ³stico 12.9 e implementaÃ§Ã£o G2.3.

##### Ajustes contratuais/documentais

- OpenAPI: resposta 200 de `POST /cobrancas/exportacao` agora declara `Content-Disposition` (anexo `cobrancas-YYYY-MM.csv`), alinhando documentaÃ§Ã£o ao comportamento existente do backend e ao consumo do frontend. Sem alteraÃ§Ã£o de comportamento.

##### Testes executados e resultados reais

Executados em `frontend/` (`npm ci` executado antes por ausÃªncia de `node_modules` na worktree; `node_modules` jÃ¡ presente nas reexecuÃ§Ãµes de follow-up).

- `npx vitest run tests/financeiro-api.test.ts tests/financeiro-b4.test.tsx` â€” **2 arquivos, 26 testes passaram**. Exit 0.
- `npm run typecheck` â€” **exit 0**.
- `npm run lint` â€” **exit 0**, 0 erros, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `frontend/src/features/agenda/components/LessonCreatePanel.tsx` e `frontend/src/pages/professor/ProfilePage.tsx`).
- `npm run build` â€” **exit code real 0** (capturado via `cmd /c ... > arquivo 2>&1` + `$LASTEXITCODE`). Resumo: `âœ“ built in 717ms`; artefato `frontend/dist/index.html` presente. Warning preexistente de chunk >500kB no reporter Vite (stderr), sem falha de build. A execuÃ§Ã£o anterior com exit 1 foi causada por encapsulamento `NativeCommandError` do PowerShell ao redirecionar stderr para pipeline, nÃ£o por falha do build.
- `npm run test:run` â€” **exit code real 0** (captura via `cmd /c`). **31 arquivos de teste passaram, 272 testes passaram, 0 falhas, 0 ignorados/pendentes reportados pelo Vitest**. Mensagem `Not implemented: navigation to another Document` (jsdom) observada no output, mas nÃ£o causou falha de teste nem exit code != 0; classificada como aviso conhecido de ambiente/jsdom, nÃ£o como aprovaÃ§Ã£o indevida.

##### LimitaÃ§Ãµes e pendÃªncias

- Sem validaÃ§Ã£o HTTP real Viteâ†”Backend; sem testes reais contra Supabase; sem homologaÃ§Ã£o de cookies/CSRF/CORS/download no navegador contra backend rodando.
- OrdenaÃ§Ã£o configurÃ¡vel na UI permanece fora do escopo (D1/G2.3 diagnÃ³stico): backend/OpenAPI suportam `sort`, UI nÃ£o expÃµe controle.
- R5 documental corrigido para a exportaÃ§Ã£o de cobranÃ§as nesta etapa; outros endpoints de exportaÃ§Ã£o nÃ£o foram auditados quanto Ã  documentaÃ§Ã£o de headers e permanecem fora do escopo G2.3.

##### O que permanece para G2.7

- HomologaÃ§Ã£o integrada real: login/sessÃ£o/CSRF/cookies, listagem/resumo/baixa/cancelamento/exportaÃ§Ã£o CSV contra backend real, validaÃ§Ã£o de `Content-Disposition`/download em navegador, 401/403/429/Retry-After, isolamento por professor, e smoke com Supabase existente sem mutaÃ§Ãµes indevidas.

##### Follow-up de revisÃ£o (estado remoto e validaÃ§Ã£o)

- **Git verificado â€” conferÃªncia inicial:** na execuÃ§Ã£o do follow-up, `git fetch origin` confirmou `HEAD` local = `d7af964db5752fff939d5a9ccc81d905ec4ff115` e `origin/feat/gate-2-g2-3-finance` = `d7af964db5752fff939d5a9ccc81d905ec4ff115`. Os commits `5206fe72...` e `d7af964d...` estavam publicados e sincronizados.
- **Commit documental do follow-up:** a atualizaÃ§Ã£o das evidÃªncias de validaÃ§Ã£o gerou o commit `f69c26212bddf9f0dd5b856474e40bc5b53a407a`. Na conferÃªncia posterior informada, `HEAD` local e `origin/feat/gate-2-g2-3-finance` estavam ambos em `f69c26212bddf9f0dd5b856474e40bc5b53a407a`; portanto, o follow-up tambÃ©m foi publicado e sincronizado. NÃ£o houve divergÃªncia pendente entre local e remoto.
- **CorreÃ§Ã£o deste registro:** a referÃªncia a `d7af964` descreve o estado da conferÃªncia inicial; `f69c262` foi o HEAD apÃ³s o follow-up local. Durante a revisÃ£o do PR, foram feitos ajustes documentais adicionais para reconciliar o estado CORS e remover a classificaÃ§Ã£o obsoleta de R5. Os ajustes documentais desta revisÃ£o foram publicados na prÃ³pria branch do PR; o SHA corrente deve ser consultado no cabeÃ§alho do PR, evitando manter uma referÃªncia que fique obsoleta a cada atualizaÃ§Ã£o documental.
- **RevalidaÃ§Ã£o build/test:run:** exit codes reais 0 confirmados por captura controlada; artefato de build confirmado; aviso jsdom nÃ£o interferiu no resultado reportado pelo Vitest.

##### ConfirmaÃ§Ã£o de limites

- Nenhum dado do Supabase foi alterado. Nenhuma baixa/cancelamento/exportaÃ§Ã£o real foi executada.
- Nenhuma regra financeira, backend, migration, CORS/seguranÃ§a, Docker/deploy foi alterada.
- Branch publicada e sincronizada com `origin/feat/gate-2-g2-3-finance`; a correÃ§Ã£o documental posterior foi registrada diretamente na branch pelo GitHub. **PR #77 aberto** para revisÃ£o, com destino Ã  branch documental; nenhum merge foi realizado.

### 12.10 G2.4 â€” Agenda (diagnÃ³stico read-only)

**Data:** 28/11/2026.
**Worktree:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis` (worktree existente, sem criar outra).
**Branch de diagnÃ³stico:** `audit/gate-2-g2-4-agenda-diagnosis`.
**Base:** `origin/docs/gate-2-frontend-backend-integration-plan` @ `2b403575103277d1d1ff43947bcd1c96270395fd` (merge PR #77, G2.3).
**Estado Git inicial:** `feat/gate-2-g2-3-finance` @ `f69c26212bddf9f0dd5b856474e40bc5b53a407a`, clean, upstream `origin/feat/gate-2-g2-3-finance`; `git fetch origin` executado; doc branch sincronizada para `2b403575`.
**Estado Git final:** branch `audit/gate-2-g2-4-agenda-diagnosis` @ `2b403575103277d1d1ff43947bcd1c96270395fd` + commit documental deste diagnÃ³stico; apenas `docs/development/GATE-2-INTEGRATION-PLAN-TEMPORARY.md` alterado.

#### Fontes inspecionadas

- **Contrato/SPEC:** `docs/api/openapi.yaml` (paths `/aulas*`, `/publico/indicadores`, `/publico/perfil`; schemas `Aula`, `AulaCreate`, `AulaPatch`, `AulaCreationPreview`, `AulaCreationResult`, `StatusAula`), `docs/specs/agenda.md`, `docs/specs/financeiro.md` (efeitos financeiros), `docs/specs/aluno.md` (dependÃªncias/inativaÃ§Ã£o), `frontend/DEVELOPMENT-PLAN.md`.
- **Frontend agenda:** `frontend/src/features/agenda/{AgendaPage.tsx,index.ts}`, `components/{AgendaToolbar.tsx,AgendaIndicators.tsx,DayView.tsx,WeekView.tsx,LessonCard.tsx,LessonCreatePanel.tsx,LessonDetailsPanel.tsx}`, `hooks/{useAgendaLessons.ts,usePublicIndicators.ts}`, `services/{agendaApi.ts,lessonMapper.ts}`, `types/{agenda.ts,api.ts,index.ts}`, `utils/{date.ts,lessons.ts,period.ts}`, `data/fixtures.ts`.
- **Frontend compartilhado:** `frontend/src/services/api/client.ts`, `frontend/src/app/router.tsx`.
- **Backend agenda:** `controller/AgendaController.java`, `controller/AlunoAulasController.java`, `service/AgendaService.java`, `repository/AulaRepository.java`, `entity/{Aula.java,StatusAula.java,StatusAulaConverter.java}`, DTOs `AulaCreateRequest`, `AulaPatchRequest`, `AulaResponse`, `AulaCreationPreviewResponse`, `AulaCreationResult`, `AulaStatusPatchRequest`, `CancelamentoPreviaResponse`, `RemarcacaoRequest`.
- **Backend dependÃªncias:** `financeiro/service/{GeracaoCobrancaService,PrevisaoCobrancaAula,CobrancaAulaResumo}.java`, `aluno/service/AlunoService.java`, `pagina_publica/service/ModalidadeAulaService.java`.
- **Testes:** frontend `tests/AgendaPage*.test.tsx`, `tests/agenda-route.contract.test.tsx`; backend `agenda/{AgendaApiTest.java,AgendaFinanceiroIntegrationTest.java,AgendaRollbackIntegrationTest.java,AbstractAgendaIntegrationTest.java}`, referÃªncias em `EncerrarContaConcorrenciaAgendaFinanceiroIntegrationTest.java`.

#### Arquitetura encontrada

- **Frontend:** feature `agenda` com pÃ¡gina `AgendaPage` (toolbar, indicadores pÃºblicos, day/week view, painel de criaÃ§Ã£o, painel de detalhes). `agendaApi.ts` usa `apiRequest` central; endpoints cobertos: `GET /aulas`, `GET /aulas/{id}`, `POST /aulas/previa`, `POST /aulas`, `PATCH /aulas/{id}` (merge-patch), `POST /aulas/{id}/remarcacao`, `GET /aulas/{id}/cancelamento/previa`, `POST /aulas/{id}/cancelamento`, `PATCH /aulas/{id}/status` (merge-patch), `GET /alunos`, `GET /alunos/{id}`, `GET /publico/perfil`, `GET /publico/indicadores`. `useAgendaLessons` carrega perÃ­odo com paginaÃ§Ã£o interna atÃ© 20 pÃ¡ginas de 100 e resolve nomes de aluno/modalidade por lookups; cacheia lookups em ref. `LessonCreatePanel` faz busca paginada de alunos ativos, carrega modalidades, gera prÃ©via, invalida prÃ©via ao alterar dados, confirma criaÃ§Ã£o somente com prÃ©via vÃ¡lida. `LessonDetailsPanel` carrega detalhe, edita modalidade/observaÃ§Ãµes, remarca, prÃ©via+confirma cancelamento, altera status, oferece reposiÃ§Ã£o para aula cancelada. MutaÃ§Ãµes desabilitam aÃ§Ãµes concorrentes e chamam `refetch`.
- **Backend:** `AgendaController` expÃµe `/api/v1/aulas*`, exige sessÃ£o (`@AuthenticationPrincipal`), valida paginaÃ§Ã£o/sort allowlist (`inicioEm,fimEm,status,id`) e usa merge-patch para PATCH. `AgendaService` resolve professor por sessÃ£o, aplica escopo por `professorId`, valida intervalo/perÃ­odo/recorrÃªncia (limite tÃ©cnico 520), valida modalidade pelo `ModalidadeAulaService`, bloqueia aluno/plano/aula/cobranÃ§a na ordem definida, recalcula previsÃ£o na criaÃ§Ã£o com plano bloqueado, revalida estado apÃ³s locks, integra com `GeracaoCobrancaService` para previsÃ£o/geraÃ§Ã£o/ajuste/cancelamento de cobranÃ§a por aula. Cancelamento/status seguem regras de estado; trigger DB Ã© defesa adicional.
- **Contrato:** OpenAPI define prÃ©via/criaÃ§Ã£o, listagem com `inicio,fim,alunoId,status,page,size,sort`, detalhe, ediÃ§Ã£o merge-patch, remarcaÃ§Ã£o, prÃ©via/execuÃ§Ã£o de cancelamento, status patch com `AGENDADA|DADA|FALTA`, erros 400/401/404/409/415 conforme operaÃ§Ã£o.

#### Matriz Frontend Ã— OpenAPI Ã— Backend

| Fluxo | Frontend | OpenAPI | Backend/Testes | ConclusÃ£o |
|---|---|---|---|---|
| Listagem de aulas | `listAulas` suporta `inicio,fim,alunoId,status,page,size`; `useAgendaLessons` busca perÃ­odo com paginaÃ§Ã£o interna (20x100) e sem filtros aluno/status na UI; `AgendaPage` sem controles de filtro | `GET /aulas` exige `inicio,fim`; aceita `alunoId,status,page,size,sort` | `AgendaController.listar` valida sort allowlist e delega a `AgendaService.listar`; `AgendaApiTest` cobre intervalo/filtros/paginaÃ§Ã£o | **CompatÃ­vel no contrato/serviÃ§o; lacuna funcional de UI**: filtros por aluno/status e paginaÃ§Ã£o/ordenaÃ§Ã£o nÃ£o expostos na interface. |
| PrÃ©via de criaÃ§Ã£o | `previewAulaCreation` POST `/aulas/previa`; payload igual ao create; preview invalidada ao alterar form | `POST /aulas/previa` sem persistÃªncia; retorna totais e cobranÃ§as previstas | `AgendaService.previa` calcula ocorrÃªncias/previsÃµes sem persistir; backend recalcula no create | **CompatÃ­vel.** |
| CriaÃ§Ã£o efetiva | `createAulas` POST `/aulas` sÃ³ com preview vÃ¡lida; bloqueia confirmaÃ§Ã£o durante submit | `POST /aulas` 201 `AulaCreationResult`; 400/401/404/409 | `AgendaService.criar` valida conta/aluno ativo/modalidade, bloqueia plano, recalcula, salva aulas, gera cobranÃ§a por aula; testes cobrem sÃ©rie/independÃªncia/rollback | **CompatÃ­vel.** |
| EdiÃ§Ã£o | `patchAula` PATCH merge-patch+json (`modalidadeId, observacoes` no UI) | `PATCH /aulas/{id}` merge-patch; 200/400/415/401/404/409 | `AgendaService.editar` revalida apÃ³s lock, preserva campos ausentes, ajusta cobranÃ§a pendente se data mudar | **CompatÃ­vel.** UI limita ediÃ§Ã£o a modalidade/observaÃ§Ãµes; contrato permite tambÃ©m horÃ¡rio â€” nÃ£o Ã© divergÃªncia, Ã© escopo de UI menor. |
| RemarcaÃ§Ã£o | `rescheduleAula` POST `/remarcacao` com `inicioEm,fimEm`; UI especÃ­fica | `POST /aulas/{id}/remarcacao` 200, mesma aula; cobranÃ§a pendente acompanha nova data | `AgendaService.remarcar` bloqueia plano/aula, preserva ID, ajusta cobranÃ§a pendente se data mudou | **CompatÃ­vel.** |
| Cancelamento | PrÃ©via GET `/cancelamento/previa`; confirmaÃ§Ã£o POST `/cancelamento`; atualiza apÃ³s sucesso; trata erro e refresca | PrÃ©via 200 com cobranÃ§a ou null; cancelamento 204; 401/404/409 | `AgendaService.previaCancelamento` read-only; `cancelar` revalida estado, cancela aula, flush, cancela cobranÃ§a pendente na mesma transaÃ§Ã£o | **CompatÃ­vel.** |
| Status | PATCH `/status` merge-patch com AGENDADA/DADA/FALTA; UI sÃ³ oferece transiÃ§Ãµes permitidas pelo estado atual | PATCH `/status` aceita AGENDADA/DADA/FALTA; 400/415/401/404/409; CANCELADA definitiva | `AgendaService.registrarStatus` bloqueia conta/aluno/aula, rejeita CANCELADA por aqui, valida inÃ­cio para DADA/FALTA, sem efeitos financeiros | **CompatÃ­vel.** |
| DependÃªncias alunos/modalidades | `listAlunos` ativo paginado com busca; `listModalidadesResumo` via `GET /publico/perfil` | Alunos/modalidades existem em contratos de domÃ­nios prÃ³prios; agenda depende de aluno/modalidade vÃ¡lidos | Backend valida aluno do professor e modalidade por `ModalidadeAulaService`; aluno inativo conflita | **CompatÃ­vel com ressalva.** Uso de `/publico/perfil` para modalidades deve ser confirmado em homologaÃ§Ã£o integrada como fonte administrativa adequada; falha de lookup Ã© degradada silenciosamente em nomes. |
| Indicadores pÃºblicos | `usePublicIndicators` chama `GET /publico/indicadores`; valida shape; sem dados financeiros | `GET /publico/indicadores` retorna `totalVisitas,totalCliques,taxaConversao` | Endpoint de pÃ¡gina pÃºblica/analytics; fora do domÃ­nio financeiro | **CompatÃ­vel.** NÃ£o confundir com indicadores financeiros. |
| Transacional alunoâ†’planoâ†’aulaâ†’cobranÃ§a | Frontend reflete prÃ©via/cancelamento/status por respostas e refetch; nÃ£o calcula finanÃ§as | Contrato descreve efeitos em descriÃ§Ãµes de endpoints | `AgendaService` integra com `GeracaoCobrancaService`; testes de integraÃ§Ã£o/rollback cobrem criaÃ§Ã£o/remarcaÃ§Ã£o/cancelamento/concorrÃªncia/status sem efeito financeiro | **CompatÃ­vel por evidÃªncia backend/testes; pendente homologaÃ§Ã£o integrada real.** |

#### Compatibilidades confirmadas

- Agenda jÃ¡ usa cliente HTTP central (`apiRequest`), herdando `credentials: include`, CSRF, 401 UNAUTHORIZED, `Retry-After`/erros centralizados.
- Endpoints de agenda cobertos no frontend correspondem aos paths/mÃ©todos principais do OpenAPI e controller.
- PrÃ©via e criaÃ§Ã£o usam payload equivalente; preview Ã© invalidada apÃ³s alteraÃ§Ãµes; confirmaÃ§Ã£o bloqueada sem preview vÃ¡lida.
- EdiÃ§Ã£o usa merge-patch; remarcaÃ§Ã£o usa endpoint especÃ­fico; cancelamento usa prÃ©via + confirmaÃ§Ã£o; status usa merge-patch com enum restrito.
- MutaÃ§Ãµes da UI tÃªm proteÃ§Ã£o bÃ¡sica contra duplo envio (`loading/disabled/isMutating`) e refetch apÃ³s sucesso/erro relevante.
- Backend tem testes fortes de regras transacionais, concorrÃªncia remarcaÃ§Ã£oÃ—cancelamento, rollback financeiro e isolamento.

#### Achados (classificaÃ§Ã£o)

| ID | ClassificaÃ§Ã£o | Achado | EvidÃªncia | RecomendaÃ§Ã£o |
|---|---|---|---|---|
| G2.4-A1 | **Importante / Lacuna funcional** | UI da Agenda nÃ£o expÃµe filtros por aluno/status nem controles de paginaÃ§Ã£o/ordenaÃ§Ã£o, embora contrato, serviÃ§o frontend e backend suportem. | `openapi.yaml` `GET /aulas` aceita `alunoId,status,page,size,sort`; `agendaApi.ts` aceita params; `useAgendaLessons.ts` busca perÃ­odo com paginaÃ§Ã£o interna fixa e ignora filtros; `AgendaPage.tsx` nÃ£o possui controles de filtro. | Definir no escopo G2.4 se filtros/paginaÃ§Ã£o UI entram; se nÃ£o, registrar exclusÃ£o explÃ­cita. NÃ£o bloquear diagnÃ³stico por isso, mas Ã© gap real frente ao escopo declarado. |
| G2.4-A2 | **Importante / Risco** | Lookups de aluno/modalidade sÃ£o cacheados em `useAgendaLessons.lookupsRef` e nÃ£o sÃ£o invalidados em `refetch`. ApÃ³s mutaÃ§Ãµes ou mudanÃ§as externas, nomes podem ficar obsoletos; falhas de lookup sÃ£o mascaradas por `catch(() => [])` gerando fallback por ID. | `useAgendaLessons.ts:64-107,128`; `lessonMapper.ts:19-21`. | Na implementaÃ§Ã£o G2.4, avaliar invalidaÃ§Ã£o/recarregamento de lookups em refetch ou em erro de dependÃªncia; diferenciar dependÃªncia indisponÃ­vel de dado ausente. |
| G2.4-A3 | **Importante / Lacuna de cobertura** | NÃ£o hÃ¡ evidÃªncia de E2E integrado Agendaâ†”Backend real; testes frontend sÃ£o majoritariamente mockados (`AgendaPage*.test.tsx`, `agenda-route.contract.test.tsx`). | Glob de testes frontend agenda; `frontend/DEVELOPMENT-PLAN.md` registra E2E funcional contra backend real como pendÃªncia. | Tratar como pendÃªncia de homologaÃ§Ã£o G2.7; nÃ£o confundir com defeito funcional comprovado. |
| G2.4-A4 | **Melhoria / Risco** | Tratamento de erro em Agenda detalha 400/401/403/404/409, mas 422/429/5xx caem em mensagens genÃ©ricas nos painÃ©is; `Retry-After` jÃ¡ Ã© tratado no cliente central, porÃ©m UX especÃ­fica de rate limit pode ser inconsistente. | `LessonDetailsPanel.tsx:getErrorMessage/getActionError`; `LessonCreatePanel.tsx:getErrorMessage`; `services/api/client.ts` jÃ¡ parseia `Retry-After`. | Alinhar mensagens de 429/422/5xx ao padrÃ£o G2.0/G2.1 na implementaÃ§Ã£o, sem alterar contratos. |
| G2.4-A5 | **Melhoria** | EdiÃ§Ã£o UI permite modalidade/observaÃ§Ãµes, mas nÃ£o horÃ¡rio por PATCH; horÃ¡rio usa remarcaÃ§Ã£o. Contrato permite `inicioEm/fimEm` em `AulaPatch`. | `LessonDetailsPanel.tsx` edit form; `openapi.yaml` `AulaPatch` inclui `inicioEm/fimEm`; backend `AgendaService.editar` suporta. | NÃ£o Ã© divergÃªncia; pode permanecer assim se coerente com UX. Registrar decisÃ£o de escopo. |
| G2.4-A6 | **PendÃªncia de homologaÃ§Ã£o** | Fluxo transacional alunoâ†’planoâ†’aulaâ†’cobranÃ§a Ã© comprovado por cÃ³digo/backend/tests, mas nÃ£o foi validado ponta a ponta em ambiente real Viteâ†”Backendâ†”Supabase. | `AgendaService` + `GeracaoCobrancaService`; `AgendaFinanceiroIntegrationTest` (11), `AgendaRollbackIntegrationTest` (4+setup); nenhum teste real executado nesta auditoria. | Validar em G2.7 com conta descartÃ¡vel e cenÃ¡rios controlados. |
| G2.4-A7 | **Melhoria / Risco** | `listModalidadesResumo` usa `GET /publico/perfil` e extrai `modalidades`. O endpoint Ã© do perfil pÃºblico/administrativo; Ã© necessÃ¡rio confirmar em homologaÃ§Ã£o integrada que o contrato/semÃ¢ntica Ã© o esperado para seleÃ§Ã£o de modalidade na agenda. | `agendaApi.ts:86-89`; `openapi.yaml` `/publico/perfil` e schemas `PerfilPublicoResponse/Modalidade*`. | Validar em G2.7; se houver endpoint mais adequado, tratar como ajuste de integraÃ§Ã£o, nÃ£o suposiÃ§Ã£o. |
| G2.4-A8 | **Importante / ObservaÃ§Ã£o de contrato** | Frontend assume `observacoes` presente em `Aula` e usa merge-patch com `observacoes: null` para limpar. OpenAPI mostra `observacoes` em `Aula` schema? `Aula` required nÃ£o inclui `observacoes` (required: id,alunoId,modalidadeId,inicioEm,fimEm,status), mas propriedade existe; `AulaPatch` permite `observacoes: string|null`. | `openapi.yaml` linhas 1385-1401; `AulaResponse.java`; `agendaApi.ts/lessonMapper.ts`. | **CompatÃ­vel.** Apenas observar que ausÃªncia/nullable deve ser tratada defensivamente. |

#### Lacunas de testes e homologaÃ§Ã£o

- Frontend: boa cobertura mockada de C2-C6 (consulta, criaÃ§Ã£o, ediÃ§Ã£o/remarcaÃ§Ã£o/cancelamento/status, indicadores, a11y). Faltam testes integrados reais com backend e cenÃ¡rios de 429/422/5xx especÃ­ficos na Agenda, filtros UI (se implementados), e comportamento com lookups stale.
- Backend: `AgendaApiTest` (19 testes) cobre auth/CSRF, prÃ©via/sÃ©rie, simultaneidade, propriedades desconhecidas, listagem/filtros/paginaÃ§Ã£o, isolamento, status, cancelamento, merge-patch, reposiÃ§Ã£o, limites, validaÃ§Ãµes. `AgendaFinanceiroIntegrationTest` (11) cobre fluxo financeiro. `AgendaRollbackIntegrationTest` cobre rollback. Boa base, mas execuÃ§Ã£o depende de Testcontainers/Docker; nÃ£o executada aqui.
- HomologaÃ§Ã£o G2.7: necessÃ¡ria para sessÃ£o/CSRF/cookies cross-origin, CORS, efeitos reais alunoâ†’planoâ†’aulaâ†’cobranÃ§a, concorrÃªncia em ambiente real, download/navegaÃ§Ã£o nÃ£o aplicÃ¡vel exceto padrÃµes comuns.

#### Riscos e dependÃªncias

- **Transacionalidade:** depende de backend/DB enforcing locks/triggers; frontend nÃ£o deve assumir sucesso antes da resposta.
- **DependÃªncias:** alunos, modalidades, planos e financeiro. Aluno inativo/plano ausente afetam criaÃ§Ã£o; modalidade invÃ¡lida afeta criaÃ§Ã£o/ediÃ§Ã£o.
- **ConcorrÃªncia:** remarcaÃ§Ã£o/cancelamento/status podem conflitar; UI trata 409 e refresca, mas cenÃ¡rios reais devem ser homologados.
- **Dados desatualizados:** cache de lookups e ausÃªncia de refresh completo de dependÃªncias podem mostrar nomes obsoletos.
- **Supabase/Postgres:** base de dev/test jÃ¡ existente; nÃ£o usar para mutaÃ§Ãµes reais nesta etapa.

#### RecomendaÃ§Ã£o

**AvanÃ§ar com ressalvas para implementaÃ§Ã£o G2.4.**

Justificativa: o frontend da Agenda jÃ¡ estÃ¡ amplamente conectado ao cliente central e aos endpoints do contrato; backend possui regras/testes fortes para o fluxo transacional. NÃ£o hÃ¡ divergÃªncia contratual comprovada bloqueadora no cÃ³digo inspecionado. As ressalvas principais sÃ£o: filtros/paginaÃ§Ã£o/ordenaÃ§Ã£o nÃ£o expostos na UI (gap de escopo/funcional), cache de lookups potencialmente stale, ausÃªncia de homologaÃ§Ã£o integrada real, e necessidade de alinhar tratamento UX de 429/422/5xx.

#### Escopo sugerido para implementaÃ§Ã£o G2.4 (se autorizado)

- Confirmar/ajustar integraÃ§Ã£o real Agendaâ†”Backend preservando contratos existentes.
- Decidir e implementar filtros/paginaÃ§Ã£o/sort na UI se fizerem parte do escopo; caso contrÃ¡rio, registrar exclusÃ£o explÃ­cita.
- Tratar invalidaÃ§Ã£o de lookups apÃ³s refetch/mutaÃ§Ãµes e distinguir erro de dependÃªncia de vazio legÃ­timo.
- Alinhar erros 401/403/409/422/429/5xx ao padrÃ£o central sem alterar regras de negÃ³cio.
- NÃ£o alterar backend/OpenAPI/SPEC sem divergÃªncia comprovada; nÃ£o executar mutaÃ§Ãµes reais no Supabase.

#### ConfirmaÃ§Ã£o de limites

- DiagnÃ³stico read-only: nenhuma correÃ§Ã£o funcional, nenhum contrato alterado, nenhum backend alterado, nenhuma migraÃ§Ã£o/configuraÃ§Ã£o alterada.
- Nenhum teste de mutaÃ§Ã£o real contra Supabase/Backend foi executado. Nenhum dado real foi criado/alterado/excluÃ­do.
- AtualizaÃ§Ã£o documental limitada a `docs/development/GATE-2-INTEGRATION-PLAN-TEMPORARY.md`.

#### ImplementaÃ§Ã£o G2.4 (feat/gate-2-g2-4-agenda)

**Data:** 28/11/2026. **Branch:** `feat/gate-2-g2-4-agenda`, baseada em `origin/docs/gate-2-frontend-backend-integration-plan` @ `2b403575103277d1d1ff43947bcd1c96270395fd`. **Worktree:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis` (existente). **DiagnÃ³stico incorporado:** commit `2073b374c99436f38b4dba3e8de32773b1278471` (cherry-pick como `041da9e`, somente doc). **Git inicial:** `audit/gate-2-g2-4-agenda-diagnosis` @ `2073b374`, clean; `git fetch origin` executado; nenhuma alteraÃ§Ã£o local/untracked. **Sem alteraÃ§Ãµes destrutivas.**

##### Implementado

- **Filtros UI Agenda:** filtro por aluno (`alunoId`) e por status (`AGENDADA|DADA|FALTA`) em `AgendaPage.tsx`, usando parÃ¢metros jÃ¡ suportados por `agendaApi.listAulas`, OpenAPI e Backend. RemoÃ§Ã£o de filtros e "Limpar filtros". MudanÃ§a de filtro reinicia pÃ¡gina para 0.
- **PaginaÃ§Ã£o UI:** controles Primeira/Anterior/PrÃ³xima/Ãšltima, pÃ¡gina atual, total de pÃ¡ginas e total de aulas, usando metadados reais de `PageResponse`. NavegaÃ§Ã£o invÃ¡lida desabilitada. PÃ¡gina resetada ao mudar perÃ­odo/filtros/ordenaÃ§Ã£o; clamp quando `page >= totalPages`.
- **OrdenaÃ§Ã£o UI:** seletor com campos/direÃ§Ãµes suportados pelo Backend: `inicioEm,fimEm,status,id` com `asc|desc` (default `inicioEm,asc`). OrdenaÃ§Ã£o enviada ao servidor; sem ordenaÃ§Ã£o local simulada. Reset para pÃ¡gina 0 ao alterar.
- **Lookup invalidation (A2):** `useAgendaLessons` limpa cache de lookups em `refetch()` explÃ­cito, resolve nomes ausentes via `listAlunosResumo/listModalidadesResumo/getAlunoNome`, e expÃµe `lookupError`; falha de lookup nÃ£o Ã© mascarada como dado vÃ¡lido (UI mostra Notice de aviso com retry). AgendaPage carrega opÃ§Ãµes de filtro de alunos com `listAlunosResumo` e exibe erro/retry sem mascarar como vazio.
- **Tratamento de erros (A4):** `LessonDetailsPanel`, `LessonCreatePanel` e carga da Agenda tratam 401/403, 409, 422, 429 (`Retry-After` via `getRateLimitMessage`), 5xx e falha de rede (`TypeError/Failed to fetch/NetworkError/Load failed`) com mensagens orientativas; 409 preserva detalhe do backend quando presente. Sem retry automÃ¡tico de mutaÃ§Ãµes.
- **Ajustes compatibilidade:** `AgendaPage` preserva `data-testid="agenda-page"`; em modo API, `LessonDetailsPanel` continua buscando detalhe por `GET /aulas/{id}` (sem `staticLesson` forÃ§ado); foco restaurado ao fechar detalhes/criaÃ§Ã£o.

##### JÃ¡ existente/confirmado (preservado)

- Cliente HTTP central G2.0/G2.1 (`credentials: include`, CSRF, 401, `Retry-After`, CORS), endpoints agenda, prÃ©via/criaÃ§Ã£o, ediÃ§Ã£o merge-patch, remarcaÃ§Ã£o, cancelamento com prÃ©via/confirmaÃ§Ã£o, status AGENDADA/DADA/FALTA, reposiÃ§Ã£o como nova aula, bloqueio de aÃ§Ãµes concorrentes, atualizaÃ§Ã£o por refetch, regras transacionais/locks no Backend.

##### DecisÃµes de escopo

- Filtro de status expÃµe apenas AGENDADA/DADA/FALTA conforme requisito; CANCELADA permanece fora do filtro de listagem UI.
- Tamanho de pÃ¡gina fixo em 20 (default do contrato/backend); sem seletor de size.
- Filtro de aluno usa `listAlunosResumo` (ativos, primeira pÃ¡gina size 100) para o dropdown; limitaÃ§Ã£o conhecida para >100 alunos ativos.
- Modalidades continuam via `GET /publico/perfil` conforme contrato atual; sem alteraÃ§Ã£o de origem sem divergÃªncia comprovada.
- PaginaÃ§Ã£o passou a ser controlada por UI (uma pÃ¡gina por consulta), substituindo o carregamento interno de todas as pÃ¡ginas do perÃ­odo; comportamento documentado e testes C2.fixes atualizados para a nova semÃ¢ntica.
- Sem alteraÃ§Ãµes em Backend/OpenAPI/SPEC/migrations/infra/deploy; sem mutaÃ§Ãµes no Supabase.

##### Testes executados (frontend)

- `npm run test:run -- tests/AgendaPage*.test.tsx tests/agenda-route.contract.test.tsx` â€” **83 passed (9 files)**, exit 0.
- `npm run typecheck` â€” exit 0.
- `npm run lint` â€” exit 0 (2 warnings preexistentes: `LessonCreatePanel.tsx` react-hooks/exhaustive-deps `loadAlunos`; `ProfilePage.tsx` `clearSession`).
- `npm run build` â€” exit 0 (warning preexistente de chunk > 500 kB).
- `npm run test:run` (suÃ­te completa frontend) â€” **279 passed (32 files)**, exit 0. Warning jsdom preexistente: "Not implemented: navigation to another Document".
- `git diff --check` â€” exit 0.

##### PendÃªncias para G2.7 (nÃ£o executadas)

- HomologaÃ§Ã£o integrada real Viteâ†”Backendâ†”Supabase: sessÃ£o/CSRF/cookies cross-origin, CORS, alunoâ†’planoâ†’aulaâ†’cobranÃ§a ponta a ponta, concorrÃªncia, 409 reais, 429/Retry-After real, isolamento por professor, validaÃ§Ã£o `/publico/perfil` como fonte de modalidades no contexto autenticado.
- E2E integrado Agendaâ†”Backend real. Sem mutaÃ§Ãµes no Supabase nesta etapa.

##### Follow-up G2.4 (mesma branch, antes de PR)

**Data:** 28/11/2026. **Branch:** `feat/gate-2-g2-4-agenda` (mesma branch, sem nova worktree/branch). **SHA base antes do follow-up:** `1c2bf6da67602eb1687afcad5cad1fa9dffca20e` (`feat(gate-2): implementar G2.4 agenda filtros paginacao ordenacao`), jÃ¡ publicado e sincronizado em `origin/feat/gate-2-g2-4-agenda`. **CorreÃ§Ã£o de registro:** este Ã© o SHA real do commit de implementaÃ§Ã£o G2.4; qualquer referÃªncia anterior inconsistente deve considerar este SHA. **Git inicial do follow-up:** branch/upstream/HEAD sincronizados em `1c2bf6d`, working tree clean; `git fetch origin` executado; sem operaÃ§Ãµes destrutivas.

###### Problemas identificados na revisÃ£o

1. **Lookup de aluno mascarando falha como ausÃªncia:** `agendaApi.getAlunoNome()` convertia qualquer erro em `null`; `useAgendaLessons.fetchLessonDetails()` tinha fallback semelhante. Com `Promise.allSettled()` no carregamento, falhas reais (rede/401/403/5xx/inesperado) podiam ser interpretadas como aluno inexistente, e `lookupError` podia nÃ£o refletir a falha real.
2. **Filtro de aluno incompleto:** `listAlunosResumo()` consultava apenas `GET /alunos?page=0&size=100&ativo=true`, limitando silenciosamente o filtro aos primeiros 100 alunos ativos e excluindo alunos inativos com aulas histÃ³ricas relevantes.

###### CorreÃ§Ãµes aplicadas

- **`frontend/src/features/agenda/services/agendaApi.ts`:** `getAlunoNome()` agora retorna `null` somente quando o status contratual Ã© `404` (ausÃªncia no escopo/contrato). Demais falhas (rede, 401, 403, 5xx, inesperadas) sÃ£o propagadas sem conversÃ£o em ausÃªncia.
- **`frontend/src/features/agenda/hooks/useAgendaLessons.ts`:** `fetchLessonDetails()` propaga falhas reais de lookup de aluno; apenas 404 Ã© tratado como ausÃªncia contratual. `resolveAlunoNomes()` jÃ¡ diferenciava rejeiÃ§Ãµes; com a correÃ§Ã£o no serviÃ§o, falhas reais passam a preencher `lookupError` sem mascarar como dado vÃ¡lido. Nomes jÃ¡ carregados em cache sÃ£o preservados.
- **`frontend/src/features/agenda/AgendaPage.tsx`:** filtro de aluno substituÃ­do por busca incremental por nome, sem carga em massa na inicializaÃ§Ã£o. A busca consulta ativos e inativos via chamadas paralelas a `GET /alunos` com `ativo=true` e `ativo=false` (limitaÃ§Ã£o de contrato/backend: omitir `ativo`/`null` retorna apenas ativos; nÃ£o hÃ¡ modo Ãºnico "ativos+inativos" no endpoint atual). Suporta busca por nome, paginaÃ§Ã£o incremental por "Carregar mais alunos" quando houver pÃ¡gina nÃ£o-final em ativos ou inativos, debounce de 350ms, proteÃ§Ã£o contra respostas fora de ordem por `requestId`, estado de carregamento, nenhum resultado, erro com retry, seleÃ§Ã£o/remoÃ§Ã£o de filtro e reset da pÃ¡gina da Agenda para 0 ao selecionar/remover aluno. Acessibilidade preservada com label, ajuda textual, `role="status"`/`aria-live` para carregamento, botÃµes e navegaÃ§Ã£o por teclado.
- **`frontend/src/features/agenda/types/api.ts`:** `AlunoResumoApi.ativo?: boolean` adicionado para exibir situaÃ§Ã£o cadastral no resultado da busca sem confundir com status da aula.

###### DecisÃ£o de busca de alunos (contrato/limitaÃ§Ã£o)

- **Contrato inspecionado:** OpenAPI `GET /alunos` aceita `page`, `size`, `nome`, `ativo` (default `true` quando omitido). Backend `AlunoService.listar` confirma: `somenteAtivos = ativo == null || ativo`; `false` retorna inativos. NÃ£o existe parÃ¢metro para ativos+inativos em uma Ãºnica consulta.
- **DecisÃ£o:** busca incremental com duas consultas paralelas por termo/pÃ¡gina (`ativo=true` e `ativo=false`), merge por `id`, ordenaÃ§Ã£o local por nome para apresentaÃ§Ã£o, paginaÃ§Ã£o independente por status cadastral. NÃ£o carrega indiscriminadamente; nÃ£o usa lista fixa de 100. LimitaÃ§Ã£o conhecida/documentada: duas consultas por busca/pÃ¡gina; comportamento depende do contrato atual. Sem alteraÃ§Ã£o de Backend/OpenAPI/DB.

###### Testes executados (follow-up)

- `npm run test:run -- tests/AgendaPage.test.tsx tests/AgendaPage.c2.test.tsx tests/AgendaPage.c2.fixes.test.tsx tests/AgendaPage.c3.test.tsx tests/AgendaPage.c4.test.tsx tests/AgendaPage.c5.test.tsx tests/AgendaPage.c6.test.tsx tests/AgendaPage.g2-4.test.tsx tests/agenda-route.contract.test.tsx` â€” **88 passed (9 files)**, exit 0.
- `npm run test:run` (suÃ­te completa frontend) â€” **284 passed (32 files)**, 0 failed. Vitest finalizou com todos os testes aprovados; o wrapper PowerShell retornou exit 1 por stderr preexistente `Not implemented: navigation to another Document`/warning jsdom, sem falhas de teste.
- `npm run typecheck` â€” exit 0.
- `npm run lint` â€” exit 0 (2 warnings preexistentes, 0 errors: `ProfilePage.tsx` `react-hooks/exhaustive-deps`; warning preexistente de `LessonCreatePanel.tsx` conforme baseline G2.4).
- `npm run build` â€” exit 0 (warning preexistente: chunk > 500 kB).
- `git diff --check` â€” exit 0 (apenas warnings CRLF/LF informativos do Git).

**Cobertura adicionada/ajustada:** busca de aluno por nome; resultado ativo/inativo; paginaÃ§Ã£o alÃ©m da primeira pÃ¡gina; nenhum resultado; erro de consulta com retry; respostas fora de ordem ignoradas; seleÃ§Ã£o/remoÃ§Ã£o de filtro; reset de pÃ¡gina da Agenda; nÃ£o carregar alunos no init. Lookup: 404 como ausÃªncia contratual sem `lookupError`; falha real 5xx/rede no detalhe propaga erro; falha real de lookup nÃ£o Ã© mascarada como ausÃªncia. RegressÃ£o: C3 atualizado para escopo do botÃ£o "Buscar" no painel de criaÃ§Ã£o (evita ambiguidade com novo botÃ£o de busca do filtro da Agenda).

###### PendÃªncias restantes para G2.7

- HomologaÃ§Ã£o integrada real Viteâ†”Backendâ†”Supabase para filtros/paginaÃ§Ã£o/ordenaÃ§Ã£o da Agenda, busca incremental de alunos (ativos/inativos), sessÃ£o/CSRF/cookies cross-origin, CORS, 409/429/422/5xx reais e fluxo alunoâ†”planoâ†”aulaâ†”cobranÃ§a.
- E2E integrado Agendaâ†”Backend real.
- Avaliar, se necessÃ¡rio e com evidÃªncia, endpoint/contrato para consulta Ãºnica de alunos ativos+inativos; workaround atual usa duas consultas paralelas compatÃ­veis com contrato vigente.
- Sem mutaÃ§Ãµes no Supabase, sem PR e sem merge nesta etapa.
##### Follow-up final G2.4 â€” invalidaÃ§Ã£o de busca anterior durante debounce

**Data:** 28/11/2026. **Branch:** `feat/gate-2-g2-4-agenda`. **SHA base:** `5fa4723e3ac822b523367251d38b47def3889e8c` (sincronizado com origin antes deste follow-up).

###### Problema identificado na revisÃ£o

- `handleAlunoSearchChange()` aguardava 350 ms antes de iniciar nova busca; durante esse intervalo, resultados da pesquisa anterior permaneciam renderizados/selecionÃ¡veis e "Carregar mais" podia atuar sobre a pesquisa anterior, permitindo seleÃ§Ã£o inconsistente com o termo jÃ¡ digitado.

###### CorreÃ§Ã£o aplicada

- **`frontend/src/features/agenda/AgendaPage.tsx`:** ao alterar texto, debounce anterior Ã© cancelado, `alunoSearchRequestId` Ã© incrementado (invalida requisiÃ§Ãµes em voo), estado de busca anterior Ã© limpo (`results/applied/error/lastActive/lastInactive/ref`), `alunoSearchPending=true` enquanto aguarda debounce, e resultados antigos deixam de ser selecionÃ¡veis/carregÃ¡veis. ApÃ³s 350 ms, executa busca do termo atual. Submit (Enter/botÃ£o Buscar) cancela debounce, invalida requisiÃ§Ã£o anterior e executa imediatamente sem duplicidade posterior. `handleAlunoSearchLoadMore` sÃ³ atua quando nÃ£o hÃ¡ pendÃªncia/carregamento e quando `applied === input.trim()`; paginaÃ§Ã£o permanece vinculada ao termo efetivamente pesquisado. Limpar campo invalida busca antiga e nÃ£o deixa resultados selecionÃ¡veis, mas preserva o filtro de aula jÃ¡ selecionado (`alunoFilter`) atÃ© remoÃ§Ã£o explÃ­cita. SeleÃ§Ã£o de resultado sÃ³ ocorre quando resultados correspondem ao termo atual e busca concluÃ­da com sucesso.

###### Testes adicionados (`frontend/tests/AgendaPage.g2-4.test.tsx`)

- Digitar novo termo invalida imediatamente resultados anteriores.
- Durante 350 ms de debounce, resultado antigo nÃ£o selecionÃ¡vel e "Carregar mais" indisponÃ­vel.
- ApÃ³s nova busca concluÃ­da, somente resultados do novo termo disponÃ­veis.
- Resposta atrasada da busca anterior nÃ£o sobrescreve resultados novos.
- Buscar/Enter executa imediatamente e nÃ£o duplica com debounce (verificado por contagem de chamadas apÃ³s avanÃ§o de 500 ms).
- Limpar campo invalida resultados antigos, preservando filtro de aluno jÃ¡ selecionado na Agenda.
- Retry continua funcionando apÃ³s falha da nova busca.

###### ValidaÃ§Ãµes executadas

- `npm run test:run -- tests/AgendaPage.g2-4.test.tsx` â€” **20 passed (1 file)**, exit 0.
- `npm run test:run -- tests/AgendaPage.test.tsx tests/AgendaPage.c2.test.tsx tests/AgendaPage.c2.fixes.test.tsx tests/AgendaPage.c3.test.tsx tests/AgendaPage.c4.test.tsx tests/AgendaPage.c5.test.tsx tests/AgendaPage.c6.test.tsx tests/AgendaPage.g2-4.test.tsx tests/agenda-route.contract.test.tsx` â€” **96 passed (9 files)**, exit 0.
- `npm run test:run` (suÃ­te completa frontend) â€” **292 passed (32 files), 0 failed**. Vitest reportou todos aprovados; wrapper PowerShell retornou **exit 1** por stderr preexistente `Not implemented: navigation to another Document` (jsdom), sem falhas de teste.
- `npm run typecheck` â€” exit 0.
- `npm run lint` â€” exit 0 (2 warnings preexistentes, 0 errors: `ProfilePage.tsx` `react-hooks/exhaustive-deps`, `LessonCreatePanel.tsx` `react-hooks/exhaustive-deps`).
- `npm run build` â€” exit 0 (warning preexistente: chunk > 500 kB).
- `git diff --check` â€” exit 0 (apenas warnings CRLF/LF informativos).

**SHA final do follow-up:** `e090cc3` (pre-amend; ver SHA final publicado abaixo)
