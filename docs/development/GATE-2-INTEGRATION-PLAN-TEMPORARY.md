# Plano temporário — Integração real Frontend + Backend (Gate 2)

> **Status:** documento temporário de planejamento; não autoriza implementação nem substitui as fontes de verdade do projeto.
> **Data-base:** 28/11/2026.
> **Branch:** docs/gate-2-frontend-backend-integration-plan.
> **Base:** main em 407659ded6573474846aab0f108b4eca308d88a3 (após merge do PR #73).
> **Destino documental:** após aprovação, extrair decisões duráveis para frontend/DEVELOPMENT-PLAN.md e documentos especializados existentes. Este arquivo temporário deverá ser removido em uma etapa documental explícita.

---

## 1. Contexto e decisões estabelecidas

- A preparação do Frontend nas Frentes A, B e C foi concluída no escopo de implementação com mocks.
- O Backend está concluído para o MVP e possui endpoints, segurança, regras de negócio e contrato OpenAPI no repositório.
- A homologação anterior com mocks não comprova integração real Frontend–Backend.
- A prioridade passa a ser funcionamento ponta a ponta com dados reais.
- Pequenas pendências visuais, de responsividade e acessibilidade que não impeçam fluxos funcionais permanecem registradas para etapa posterior; não devem bloquear o início do Gate 2.
- Não introduzir JWT: a autenticação do Backend é stateful, baseada em sessão.
- Não remover mocks nem fixtures antes de comprovar a integração correspondente.
- Não alterar regras de negócio, endpoints, migrations ou contrato para acomodar o Frontend sem evidência técnica e aprovação.
- A IA local será utilizada posteriormente como implementadora, a partir de prompts específicos. Esta fase é de auditoria e planejamento.

## 2. Estado de referência do repositório

### 2.1 Git

Inspeção local informada em 28/11/2026:

- Worktree principal: C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap.
- Branch: main, upstream origin/main.
- HEAD local após fast-forward: 407659ded6573474846aab0f108b4eca308d88a3.
- Working tree limpo.
- origin/main alinhada com o HEAD local (0 commits ahead / 0 behind).
- Worktree compasso-bootstrap-frontend-r1-homologation-corrections removida com autorização.
- Branch fix/frontend-r1-homologation-corrections preservada; não foi excluída.

A referência remota main foi conferida novamente durante a criação deste plano e permaneceu em 407659ded6573474846aab0f108b4eca308d88a3.

### 2.2 Fontes de referência

- Plano principal do Frontend: frontend/DEVELOPMENT-PLAN.md.
- Contrato: docs/api/openapi.yaml e docs/api/README.md.
- Arquitetura Backend: docs/architecture/BACKEND-ARCHITECTURE.md e documentos especializados existentes.
- Deploy: docs/development/DEPLOYMENT-DOCKER-CD.md.
- Plano da Frente B: docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md.
- Decisões de segurança: SDAs existentes, especialmente SDA-007.
- Notion: jornadas funcionais, integração Agenda–Financeiro–Aluno, andamento/pendências e SDA-007.

Em caso de divergência, requisitos, regras de negócio aprovadas, implementação efetiva do Backend e contrato OpenAPI devem ser comparados explicitamente. Não assumir que documentação ou mocks provam comportamento executado.

## 3. Diagnóstico técnico preliminar

### 3.1 Arquitetura de comunicação do Frontend

Foi identificada uma base de comunicação já estruturada:

- Cliente HTTP centralizado em frontend/src/services/api/client.ts.
- Base URL configurável por VITE_API_BASE_URL, com padrão local http://localhost:8080/api/v1.
- credentials: include para envio de cookies.
- Leitura do cookie XSRF-TOKEN e envio do header X-XSRF-TOKEN em operações mutáveis.
- Tratamento de respostas sem corpo (204), erros e downloads CSV.
- Serviços separados por domínio em frontend/src/services/api/ e frontend/src/features/*/services/.
- Hooks e tipos específicos por funcionalidade.
- SessionProvider e guardas de navegação.

A arquitetura existente deve ser validada e evoluída incrementalmente. Não há justificativa preliminar para substituir o cliente HTTP nem introduzir outra biblioteca de estado/requisições sem necessidade comprovada.

### 3.2 Mapeamento preliminar de módulos

| Domínio | Estruturas identificadas no Frontend | Famílias de endpoints do Backend/contrato | Observação |
|---|---|---|---|
| Autenticação e sessão | auth.ts, SessionProvider, guards | /auth/* | Base existente; precisa homologação real |
| Aceite legal | legal.ts, guard legal | /legal/acceptances | Validar bloqueio e retorno ao fluxo |
| Professor/perfil | professor.ts | /professor | Validar DTOs e atualização |
| Alunos | alunosApi.ts e hooks de alunos | /alunos/* | CRUD, histórico, inativação, reativação e exportação |
| Planos | serviços/hooks associados a alunos | /alunos/{alunoId}/planos, /planos/* | Validar ciclo e efeitos de negócio |
| Agenda | agendaApi.ts, hooks de aulas | /aulas/* | Validar paginação, filtros, prévias e mutações |
| Financeiro | financeiroApi.ts e hooks | /cobrancas/* | Validar resumo, filtros, baixa, cancelamento e CSV |
| Página pública | public-page.ts | /publico/* | Separar endpoints administrativos e públicos |
| Indicadores públicos | hook de indicadores | /publico/indicadores e eventos públicos | Escopo limitado a visitas e cliques no CTA WhatsApp |
| Exportação da conta | account.ts | /account/exportacao | Validar CSV e reautenticação |
| Encerramento da conta | serviço ainda não identificado | /account/encerramento | Lacuna no Frontend; operação sensível |

A tabela é um mapa de domínios, não uma declaração de equivalência completa de DTOs. Para cada etapa, conferir método, path, query, headers, status HTTP, request/response schema, regras de autorização e implementação efetiva no controller/service do Backend.

### 3.3 Segurança e sessão

O Backend utiliza sessão HTTP stateful e CSRF por cookie/header:

- Cookie de sessão JSESSIONID (HttpOnly).
- Cookie CSRF XSRF-TOKEN.
- Header X-XSRF-TOKEN nas operações protegidas.
- credentials: include no cliente Frontend.
- CORS com origens explícitas e credenciais.
- O fluxo de inicialização consulta /auth/me, inclusive para estabelecer o contexto CSRF.
- Login, logout e operações sensíveis precisam ser observados com a sessão real.

Não utilizar JWT nem adicionar Bearer Token.

Pontos a validar durante a fundação:
1. Obtenção e renovação do CSRF antes/depois do login.
2. Cookies efetivamente enviados em chamadas cross-origin no ambiente local.
3. Logout e invalidação da sessão no servidor.
4. Expiração por inatividade e resposta 401.
5. Diferença entre sessão inválida (401) e indisponibilidade/erro de servidor; falha de rede não pode ser tratada como usuário anônimo.
6. CORS, preflight e headers expostos.
7. Reautenticação em operações sensíveis.
8. Aceite legal e bloqueio de rotas.
9. Configuração Secure/SameSite em HTTPS e topologia de deploy.

Foi observado que o cliente transforma respostas de erro, mas não foi identificado um mecanismo central completo para sincronizar todo 401 com o estado do SessionProvider. Também foi observado que falhas de rede diferentes de 401 podem acabar apresentadas como estado anônimo. Confirmar no código integral e cobrir com testes antes de decidir a solução.

O download CSV utiliza Content-Disposition para obter o nome do arquivo. Em chamadas cross-origin, verificar se o Backend expõe esse header via CORS; caso contrário, o navegador pode impedir sua leitura pelo JavaScript mesmo que o download do conteúdo funcione.

### 3.4 Topologia

- Desenvolvimento: Frontend e Backend locais em origens/portas distintas, com CORS explicitamente configurado.
- Arquitetura-alvo candidata para apresentação: same-origin via proxy reverso no host do Frontend, encaminhando /api/* ao Backend.
- A documentação de deploy existente descreve uma possibilidade Vercel + Render com proxy. Isso é uma proposta, não uma topologia já homologada.
- Se a implantação for cross-site sem proxy, será necessário validar HTTPS, SameSite=None, Secure, CORS com credenciais e comportamento dos navegadores.

Não provisionar nem alterar deploy durante a fase de planejamento.

## 4. Incompatibilidades, riscos e lacunas observados

| ID | Achado preliminar | Classificação | Tratamento proposto |
|---|---|---|---|
| G2-01 | Topologia de deploy e política final de cookies ainda não homologadas | Bloqueador para homologar deploy cross-site; não bloqueia integração local | Decidir topologia e validar cookies no ambiente-alvo |
| G2-02 | Encerramento de conta existe no Backend/contrato, mas serviço/fluxo não foi identificado no Frontend; botão permanece desabilitado | Lacuna funcional importante | Implementar no domínio Conta na etapa final, após validar confirmação e reautenticação |
| G2-03 | Fixture E2E de cadastro simula 409 para e-mail existente, enquanto o contrato define resposta 202 para evitar enumeração | Incompatibilidade confirmada entre fixture e contrato | Corrigir fixture/teste e validar resposta real sem inferir defeito no Backend |
| G2-04 | getAlunoNome() captura erro e retorna null; hook da Agenda converte falhas ao carregar dependências em listas vazias | Risco de mascarar falhas de API | Distinguir vazio legítimo, erro e dados parciais durante integração da Agenda |
| G2-05 | Não há evidência de homologação automatizada Frontend–Backend real | Bloqueador para declarar Gate 2 concluído | Criar suíte integrada com ambiente isolado |
| G2-06 | Paridade integral OpenAPI × implementação × DTOs consumidos ainda não foi demonstrada endpoint a endpoint | Dependência importante | Auditoria de contrato por fluxo antes/depois da integração de cada módulo |
| G2-07 | Timeout, cancelamento e retry centralizados não foram identificados | Melhoria recomendada | Avaliar por caso; não adicionar retry indiscriminado em operações mutáveis |
| G2-08 | Registros documentais ainda descrevem itens já implementados como pendentes ou não implementados | Pendência documental | Atualizar status preservando histórico |
| G2-09 | Falhas não-401 podem ser confundidas com estado anônimo e 401 não possui sincronização central comprovada | Risco de autenticação/UX | Definir política central de sessão e erro, com testes |

Classificações devem ser revisadas com inspeção local do código e evidência de execução antes de converter riscos em defeitos confirmados.

## 5. Princípios de integração

1. Uma etapa por domínio/fluxo, com dependências explícitas.
2. Antes de alterar um serviço, comparar o DTO Frontend com schema OpenAPI e implementação do Backend.
3. Não criar endpoint, campo, status ou regra por suposição.
4. Não adaptar silenciosamente incompatibilidades de contrato no Frontend.
5. Preservar fixtures e testes com mocks para testes unitários, componentes e E2E isolados.
6. Adicionar testes integrados reais sem transformar toda a suíte em dependente do Backend.
7. Utilizar dados fictícios e banco isolado.
8. Não executar encerramento de conta, anonimização ou outras operações irreversíveis em dados reais.
9. Toda operação sensível deve seguir a reautenticação, confirmação e regras existentes no Backend.
10. Registrar defeitos visuais/acessibilidade não bloqueadores no plano principal ou registro de pendências já existente, sem criar listas paralelas.
11. Atualizar documentação junto com cada etapa aceita.
12. Não fazer merge/deploy sem revisão, checks verdes e aprovação do responsável.

## 6. Ordem proposta de execução

### Gate 2.0 — Fundação de comunicação e segurança

**Escopo**
- Revisar configuração de ambiente e base URL.
- Homologar cliente HTTP, cookies, credenciais e CSRF.
- Validar CORS/preflight local.
- Validar login, logout, consulta de sessão e expiração.
- Definir tratamento consistente de 401, falha de rede e 5xx.
- Confirmar leitura de headers e downloads.

**Critérios de aceite**
- Login e logout funcionam contra Backend real.
- Sessão persiste após navegação/reload conforme comportamento do Backend.
- Requisições mutáveis passam pela validação CSRF.
- Sessão inválida é distinguida de indisponibilidade da API.
- Nenhum JWT/Bearer foi introduzido.
- Testes automatizados cobrem sucesso, 401, 403/CSRF, 5xx e falha de rede.

### Gate 2.1 — Identidade, professor e aceite legal

**Escopo**
- Cadastro e verificação de e-mail.
- Reenvio de verificação.
- Recuperação e redefinição de senha.
- Consulta/edição do professor.
- Aceite legal e guardas de navegação.

**Critérios de aceite**
- DTOs e status coincidem com contrato e implementação.
- Fluxo de conta não verificada e aceite pendente respeita filtros do Backend.
- Estados de loading, sucesso, erro e repetição são coerentes.
- Fluxos críticos cobertos por E2E integrado com conta descartável.

### Gate 2.2 — Alunos e planos

**Escopo**
- Listagem, busca, paginação e detalhes.
- Cadastro e edição.
- Histórico de aulas.
- Planos: consulta, criação/edição e encerramento.
- Estados vazios e erros.
- Operações de inativação/reativação conforme escopo de produto.

**Critérios de aceite**
- Persistência e leitura após reload confirmadas.
- Filtros/paginação correspondem ao contrato.
- Regras de aluno inativo e plano são respeitadas.
- Falhas não são apresentadas como listas vazias.
- Sem vazamento entre professores/tenants.

### Gate 2.3 — Financeiro

**Escopo**
- Listagem e filtros de cobranças.
- Resumo mensal.
- Baixa e cancelamento.
- Exportação mensal CSV.

**Critérios de aceite**
- Estados PAGO/PENDENTE/CANCELADO exibidos de acordo com a API.
- Filtros e resumo conferem com dados persistidos.
- Baixa/cancelamento respeitam transições válidas e proteção contra repetição.
- CSV e nome de arquivo são validados.

### Gate 2.4 — Agenda e fluxo transacional

**Escopo**
- Listagem paginada e filtros.
- Prévia/criação de aulas.
- Edição, remarcação, cancelamento e status.
- Integração com alunos, planos e cobranças.
- Concorrência e atualizações após mutações.

**Critérios de aceite**
- Ciclo aluno → plano → aula → cobrança validado com dados de teste.
- Regras de negócio e transições do Backend respeitadas.
- Prévia e resultado efetivo são coerentes.
- Erros de dependências não são ocultados.
- Operações concorrentes e repetidas têm comportamento previsível.

### Gate 2.5 — Página pública e indicadores

**Escopo**
- Consultar/editar perfil público.
- Prévia local e publicação.
- Consulta pública por slug.
- Registro de visitas e cliques no CTA WhatsApp.
- Indicadores administrativos.

**Critérios de aceite**
- Página pública é acessível sem sessão quando previsto.
- Operações administrativas continuam protegidas.
- Métricas limitadas ao escopo aprovado: visitas à página e cliques no CTA WhatsApp.
- Não introduzir analytics de outras categorias.

### Gate 2.6 — Privacidade e operações sensíveis

**Escopo**
- Inativação/reativação de aluno, caso não concluídas em 2.2.
- Exportação individual.
- Prévia e anonimização de aluno, conforme regras existentes.
- Exportação de dados da conta.
- Implementação do encerramento da conta no Frontend.
- Reautenticação, confirmações e tratamento de sessão invalidada.

**Critérios de aceite**
- Operações respeitam exatamente as regras do Backend e contratos.
- Exportações não incluem dados proibidos pelo escopo de privacidade.
- Encerramento validado exclusivamente com conta descartável.
- Depois do encerramento, sessão e navegação refletem a invalidação do servidor.
- Nenhum teste destrutivo utiliza conta/dado real.

### Gate 2.7 — Homologação integrada ponta a ponta

**Escopo**
- Regressão integrada entre módulos.
- Fluxos completos de autenticação e sessão.
- Isolamento entre professores.
- CSRF/CORS/cookies no ambiente-alvo.
- Downloads, erros, estados vazios e paginação.
- Fluxos aluno–plano–agenda–financeiro.
- Página pública e Analytics.
- Operações de privacidade e conta.
- Verificação de CI e documentação.

**Critérios de aceite**
- Fluxos críticos funcionam contra Backend real e banco isolado.
- Nenhuma funcionalidade do escopo depende de mocks para comprovar integração.
- Testes com mocks continuam passando e preservados.
- Testes de contrato e E2E integrados passam.
- Sem regressões críticas de segurança, autorização ou regras de negócio.
- Documentação e pendências atualizadas.
- Aprovação explícita do responsável pelo projeto.

A página pública pode ser desenvolvida em paralelo com módulos administrativos após a fundação 2.0, desde que a separação entre rotas públicas e administrativas seja mantida.

## 7. Estratégia de testes

Manter níveis complementares:

| Nível | Ferramenta | Responsabilidade |
|---|---|---|
| Unitário | Vitest | Funções, mapeadores e lógica isolada |
| Componentes | React Testing Library | Estados e interações de UI |
| Serviços | Vitest | Método, URL, query, headers, body, status e parsing |
| E2E isolado | Playwright com route mocks | Regressão de navegação e comportamento visual/funcional |
| Contrato | OpenAPI + validações automatizadas | Compatibilidade request/response e status |
| E2E integrado | Playwright sem interceptar a API alvo | Fluxos reais Frontend–Backend |
| Backend API | Suíte existente do Backend | Segurança, regras, persistência e autorização |

### Ambiente integrado proposto

- Backend local.
- PostgreSQL descartável, preferencialmente via Testcontainers ou Compose isolado.
- Dados fictícios e conta(s) de teste controladas.
- Configuração explícita de variáveis de ambiente.
- Sem apontar para Supabase compartilhado ou produção.
- Limpeza por recriação do ambiente de teste, nunca por operações destrutivas em ambientes compartilhados.

Antes da primeira execução integrada, apresentar o ambiente, portas, variáveis, banco, massa de dados e efeitos dos testes para aprovação. Não executar testes contra dados reais sem autorização.

### Casos transversais obrigatórios

- 200/201/202/204 conforme contrato.
- 400 de validação e propriedades desconhecidas.
- 401 sessão ausente/expirada.
- 403 CSRF/autorização.
- 404 recurso ausente.
- 409 conflito/transição inválida quando aplicável.
- 5xx e falha de rede.
- Paginação, filtros e ordenação.
- Cookies e headers CSRF.
- Isolamento entre professores.
- Repetição de ações e concorrência.
- CSV e Content-Disposition.

## 8. Documentação a atualizar

A atualização documental deve acontecer após aprovação do plano, sem duplicar fontes de verdade.

| Documento existente | Atualização proposta |
|---|---|
| frontend/DEVELOPMENT-PLAN.md | Fonte operacional principal: registrar Gate 1 como baseline aceito com ressalvas, encerramento da preparação com mocks, Gate 2, ordem, critérios, dependências e pendências |
| docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md | Registrar encerramento da preparação B1–B5 no escopo com mocks e transferir apenas pendências reais para o plano principal |
| docs/api/README.md | Atualizar apenas se a auditoria endpoint a endpoint confirmar discrepância documental |
| docs/api/openapi.yaml | Não alterar preventivamente; só modificar mediante divergência comprovada entre requisito, contrato e implementação, com aprovação |
| docs/development/DEPLOYMENT-DOCKER-CD.md | Atualizar quando a topologia de hospedagem for decidida e testada |
| Documentos de arquitetura/segurança e SDAs | Preservar decisões; atualizar status/evidências de aplicação, especialmente SDA-007, sem declará-la concluída antes da homologação de cookies/deploy |
| Notion: jornadas funcionais e integração Agenda–Financeiro–Aluno | Sincronizar status de implementação e pendências, preservando histórico e decisões |

Não criar documentação paralela permanente. Este arquivo existe apenas para discussão e preparação do Gate 2 e deverá ser consolidado nos documentos acima depois da aprovação.

## 9. Critérios para iniciar a implementação

Antes do primeiro PR de integração:

- [ ] Worktree local confirmada limpa e sincronizada com a base aprovada.
- [ ] Branch de implementação dedicada criada a partir da main atualizada.
- [ ] Topologia de desenvolvimento local e variáveis documentadas.
- [ ] Ambiente integrado isolado descrito e aprovado.
- [ ] Auditoria endpoint a endpoint do primeiro fluxo concluída.
- [ ] DTOs e schemas comparados com OpenAPI e implementação real.
- [ ] Testes existentes relevantes identificados e baseline registrado.
- [ ] Prompt de implementação delimita escopo, arquivos, testes e proibições.
- [ ] Pendências não bloqueadoras registradas no documento existente apropriado.

## 10. Fora de escopo deste plano temporário

- Implementar integrações ou alterar código.
- Alterar endpoints, DTOs, migrations ou regras de negócio sem auditoria e aprovação.
- Introduzir JWT.
- Remover mocks/fixtures da suíte de testes.
- Executar testes integrados sem autorização do ambiente.
- Utilizar dados reais.
- Provisionar ou alterar serviços de hospedagem.
- Resolver pendências puramente visuais/acessibilidade que não bloqueiem fluxos integrados.
- Abrir PR de implementação ou fazer merge.

## 11. Decisões ainda sujeitas à aprovação

1. Confirmar a arquitetura-alvo same-origin via proxy para deploy de apresentação.
2. Aprovar a sequência Gate 2.0–2.7 e a possibilidade de paralelismo limitado da página pública.
3. Aprovar o ambiente integrado isolado antes dos primeiros testes reais.
4. Confirmar o encerramento de conta na última etapa, sempre com conta descartável.
5. Aprovar a consolidação posterior deste plano temporário em frontend/DEVELOPMENT-PLAN.md e documentos especializados.

**Este documento não constitui autorização para começar a implementação.** O Gate 2 só começa após discussão, refinamento e aprovação explícita do plano pelo responsável pelo projeto.
