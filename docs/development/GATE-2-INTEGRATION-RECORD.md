# Registro de integração Gate 2 — Compasso

## Homologação complementar do deploy publicado — 01/12/2026

> Esta seção registra uma homologação posterior do ambiente hospedado. Ela complementa o histórico do Gate 2, mas **não altera nem reabre** o status consolidado G2.0–G2.7 registrado acima.

### Ambiente observado

- **Frontend (Vercel):** `https://compasso-six-nu.vercel.app`.
- **Backend (Render):** `https://compasso-3t0f.onrender.com`.
- **Banco:** PostgreSQL 17.11 no Supabase, conforme logs de inicialização do Render apresentados pelo usuário.
- **E-mail:** provedor Resend (`EMAIL_PROVIDER=resend`).

### Problemas encontrados e correções confirmadas

1. **CORS impedia a inicialização do Backend.** O Render recebeu `https://compasso-six-nu.vercel.app/` em `CORS_ALLOWED_ORIGINS`. A validação estrita de `SecurityConfig.validarOrigemCors` rejeitou a barra final porque a origem aceita somente scheme, host e porta opcional. A origem correta é `https://compasso-six-nu.vercel.app`, sem barra final. Após a correção, o usuário confirmou que a comunicação passou a funcionar.
2. **Envio pelo Resend.** O usuário recebeu no Gmail a mensagem de recuperação de senha enviada pelo Resend. A mensagem observada foi de `onboarding@resend.dev`; portanto, o registro comprova o teste de envio/recebimento, não a verificação de um domínio próprio de envio.
3. **URL do link de redefinição.** Inicialmente, a mensagem continha link para o host Render (`https://compasso-3t0f.onrender.com/redefinir-senha`). A configuração de `APP_PUBLIC_URL` foi ajustada para a origem Vercel (`https://compasso-six-nu.vercel.app`). O usuário confirmou que, após o ajuste, o fluxo passou a funcionar com o link direcionado ao Frontend.

### Variáveis de ambiente relevantes (nomes, sem valores secretos)

| Serviço | Variável | Valor não secreto/observação |
|---|---|---|
| Vercel | `BACKEND_URL` | Origem HTTPS do Render, sem caminho: `https://compasso-3t0f.onrender.com`. |
| Vercel | `VITE_API_BASE_URL` | `/api/v1` no fluxo com proxy same-origin, se mantido conforme configuração atual. |
| Render | `APP_PUBLIC_URL` | `https://compasso-six-nu.vercel.app`. |
| Render | `CORS_ALLOWED_ORIGINS` | `https://compasso-six-nu.vercel.app`, sem barra final. |
| Render | `EMAIL_PROVIDER` | `resend`. |
| Render | `RESEND_API_KEY` | Secret; manter somente no painel do Render. |
| Render | `EMAIL_FROM` | Remetente configurado; não inferir o valor efetivo a partir da mensagem de teste. |
| Render | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Segredos/credenciais; manter somente no painel do Render. |

### Resultado e limites da evidência

- [x] Frontend Vercel acessível.
- [x] Backend Render inicializado após correção CORS.
- [x] Comunicação Frontend–Backend confirmada pelo usuário.
- [x] E-mail de recuperação recebido via Resend.
- [x] Link de redefinição passou a usar o domínio Vercel após ajuste de `APP_PUBLIC_URL`.
- [x] Usuário confirmou o funcionamento após os ajustes.

A evidência disponível é composta por screenshots do navegador, painel de variáveis (valores mascarados), mensagem recebida no Gmail, resposta de erro CORS no DevTools e logs de inicialização do Render fornecidos pelo usuário. Não foram registrados tokens, chaves, senhas ou valores mascarados. Esta atualização não afirma que foram executados novos testes automatizados de produção, nem que a configuração de domínio próprio do Resend foi concluída.


> **Status:** consolidado a partir do plano temporário de Gate 2. Este documento é o registro definitivo das decisões, diagnósticos, implementações, evidências e pendências do Gate 2. **Estado vigente:** G2.0–G2.7 concluídos (ver “Estado consolidado final do Gate 2 — 30/11/2026”). O Gate 1 da Frente B também foi aprovado explicitamente pelo usuário em 27/11/2026 e a PR #68 foi integrada à `main`; Gate 1 e Gate 2 são aprovações distintas. Não existem etapas ou pendências vigentes de execução/homologação do Gate 2. Informações históricas foram preservadas; pendências registradas em seções posteriores são históricas da etapa em que foram anotadas ou pertencem a outros escopos, e não reabrem G2.7.

## Estado consolidado final do Gate 2 — 30/11/2026

> **Nota editorial:** esta seção representa o estado consolidado vigente do Gate 2. Seções históricas abaixo preservam o registro técnico de cada etapa; declarações antigas de pendência/bloqueio de G2.7 devem ser lidas como estado no momento em que foram escritas, não como status vigente.

- **G2.0–G2.6:** concluídos e integrados à branch que alimenta a PR #81 (`fix/frontend-release-stabilization`).
- **G2.7:** homologação integrada concluída. Registro baseado na confirmação explícita do usuário em 30/11/2026 e nas evidências técnicas disponíveis no repositório/PR; detalhes operacionais não recuperáveis neste workspace estão identificados abaixo.
- **Gate 2:** execução e homologação concluídas, conforme evidências disponíveis e confirmação do usuário.
- **PR #81:** integrada à `main` em 30/11/2026 pelo merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`.
- **Remediações pré-merge:** correção npm audit/vercel config (GHSA-mrhx-c7xc-m3w5 + override escopado path-to-regexp), estabilização do flake financeiro em `frontend/tests/financeiro-b4.test.tsx`, e validação manual do `PATCH /aulas/{aulaId}/status`, conforme evidências registradas neste documento e commits da branch.

| Etapa | Status final | Observação |
|---|---|---|
| G2.0 - Fundação técnica e segurança | Concluída | Integrada à `main` pela PR #81 em 30/11/2026; histórico preservado abaixo. |
| G2.1 - Auth/Sessão/Legal | Concluída | Integrada à `main` pela PR #81 em 30/11/2026. |
| G2.2 - Perfil/Alunos | Concluída | Integrada na branch da PR #81. |
| G2.3 - Agenda | Concluída | Integrada na branch da PR #81. |
| G2.4 - Financeiro | Concluída | Integrada na branch da PR #81. |
| G2.5 - Página pública/Analytics | Concluída | Integrada na branch da PR #81. |
| G2.6 - Privacidade/Conta | Concluída | Integrada na branch da PR #81. |
| G2.7 - Homologação integrada ponta a ponta | Concluída | Concluída por confirmação explícita do usuário (30/11/2026). Evidências detalhadas não totalmente recuperáveis neste workspace; ver nota de evidências. |

**Evidências disponíveis/referenciadas:** PR #81 (merged em 30/11/2026; merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`), commits de remediação `6f9b4c1`, `6a1a1b8`, `afce06e`, validações locais registradas (frontend 3x test:run 337/337, e2e 28/28, lint/typecheck/build; backend 537/0/0/0 test+verify; OpenAPI lint 0 erros; compose config OK), homologação manual PATCH status registrada. **Detalhes não recuperáveis neste workspace:** logs/artefatos externos completos da execução G2.7, evidências de navegador/Supabase/e-mail real e matrizes operacionais detalhadas não estavam presentes no repositório local no momento desta consolidação; não foram inventados.


## Atualização de recuperação PR #81 (2026-11-30)

- Branch de recuperação `recovery/pr81-g2-integration` criada a partir de `6bbb0a9c47250611f036d0ce71c1e9e8e7370901` e atualizada com `origin/main` (`d713e37`) via merge sem rebase/force-push.
- Reconciliação dos 5 arquivos sobrepostos preservou superset G2 do PR #81 onde aplicável e preservou arquivos exclusivos da main (`frontend/vercel.ts`, `frontend/package-lock.json`, `docs/development/DEPLOYMENT-DOCKER-CD.md`).
- Contrato 401 confirmado: backend/OpenAPI usam `code: UNAUTHORIZED` para sessão ausente/expirada; mocks E2E corrigidos para refletir contrato real.
- E2E de encerramento de conta atualizado para cobrir fluxo real com mocks locais Playwright (validação, erro 401, POST contrato, 204, clearSession/redirecionamento e proteção pós-encerramento).
- Registro histórico (recuperação PR #81): naquele momento permaneciam pendentes homologação integrada real (G2.7), execução Testcontainers/Docker quando disponível e validações dependentes de ambiente externo. **Status vigente:** ver Estado consolidado final de 30/11/2026.

## Atualização de remediação pré-merge PR #81 (2026-11-30)

- **Worktree/branch:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-pr81-remediation`, branch `fix/pr81-premerge-remediation` (tracking `origin/fix/frontend-release-stabilization`), base `e2ec916bd5e385746ffcb0a57db66a4aaab1c7cb`.
- **SHA remoto confirmado:** `origin/fix/frontend-release-stabilization=e2ec916...`, `origin/main=d713e3710557ce96e945382ea45f2efa47b5654c`. Worktrees existentes preservadas.

### NPM-001 - Vulnerabilidade High em zod via @vercel/config (corrigida)

- **Causa raiz:** `@vercel/config@0.0.24` (devDependency direta) dependia de `zod@^3.22.0` resolvido para `zod@3.25.76`, afetado por GHSA-mrhx-c7xc-m3w5 (CWE-770, High, `<4.6.6`).
- **Correção:** upgrade direcionado `@vercel/config` `0.0.24` -> `0.15.1` (zod `^4.6.7`). O upgrade trouxe `@vercel/routing-utils@6.6.1` com `path-to-regexp@6.1.0` (GHSA-9wv6-86v2-598j, High); aplicado override escopado `overrides.@vercel/routing-utils.path-to-regexp = "6.3.0"`, mesma versão corrigida já usada por `path-to-regexp-updated` no próprio pacote. Override justificado e mínimo; sem `npm audit fix --force`.
- **Compatibilidade `frontend/vercel.ts`:** arquivo usa `routes, type VercelConfig` de `@vercel/config/v1`; exports confirmados no pacote 0.15.1. `npm run typecheck` e `npm run build` passaram.
- **Validação:** `npm install` ok; `npm audit` = 0 vulnerabilidades; `npm run lint` ok; `npm run typecheck` ok; `npm run build` ok; `npm run test:run` 3x ok (34 arquivos, 337 testes, 0 falhas); `npm run test:e2e` ok (28/28).

### TEST-001 - Flake financeiro (estabilizado)

- **Arquivo:** `frontend/tests/financeiro-b4.test.tsx`.
- **Causa raiz:** os testes usavam `userEvent.type` em inputs `type="month"` e em UUID de 36 caracteres; sob contenção de CPU/jsdom na suíte completa, a digitação caractere a caractere levou a timeouts intermitentes de 5s. Não foi identificado defeito funcional no componente/hook de produção.
- **Correção:** substituição por `fireEvent.change` nos pontos de preenchimento determinístico de valor (mês/filtro alunoId/referência de exportação), preservando asserções e comportamento esperado. Sem aumento de timeout global, sem remoção de asserções, sem `skip`.
- **Evidência:** arquivo isolado 21/21; `npm run test:run` completo executado 3x: 34 arquivos/337 testes passados em todas as execuções (exit 0).

### Homologação manual PATCH /aulas/{aulaId}/status (local integrada, DB descartável)

- **Ambiente:** backend real (`.mvnw.cmd spring-boot:run`) + PostgreSQL descartável local Docker `postgres:17.11` (`compasso-pr81-remediation-pg`, porta 54329), `EMAIL_PROVIDER=noop`, CORS localhost:5173. Dados fictícios; sem Supabase/produção.
- **Preparação registrada:** migrations Flyway aplicadas após criar role `compasso_runtime` no DB descartável (necessária pelos grants da V1); seed legal V3 presente. Inserções diretas no DB descartável apenas para setup de teste: token de verificação de e-mail com hash SHA-256 conhecido (mesmo algoritmo de `TokenContaService.hash`), modalidade de aula (obrigatória para criação de aula), e ajuste de horário de aula passada para corrigir formatação UTC/offset no script de setup.
- **Contrato confirmado:** `PATCH /api/v1/aulas/{aulaId}/status`, `Content-Type: application/merge-patch+json`, body `{"status":"AGENDADA|DADA|FALTA"}`. OpenAPI/AgendaController/AgendaService coerentes.
- **Transições válidas (aula passada, início já ocorrido):** AGENDADA->DADA 200 + GET persiste DADA; DADA->FALTA 200 + GET persiste FALTA; FALTA->AGENDADA 200 + GET persiste AGENDADA.
- **Restrições temporais:** aula futura AGENDADA->DADA 409 `CONFLICT` "Dada/falta só pode ser registrada a partir do horário de início da aula"; AGENDADA->FALTA 409 mesma regra.
- **Inválidos:** status CANCELADA 400 `VALIDATION_ERROR` (campo status); payload sem status 400 `MALFORMED_JSON`; content-type `application/json` 415 `UNSUPPORTED_MEDIA_TYPE`; aula inexistente 404 `NOT_FOUND`; aula cancelada -> AGENDADA 409 `CONFLICT`; aula de outro professor 404 `NOT_FOUND` (sem vazamento/IDOR).
- **Persistência:** confirmada por GET após cada transição válida.

### G2.7 - Homologação integrada ponta a ponta (registro histórico da remediação pré-merge; ver Estado consolidado final de 30/11/2026)

- **Executado localmente (evidência real):** backend real + Postgres descartável + frontend build/typecheck/lint/tests/e2e; PATCH status manual completo conforme acima; contratos CSRF/sessão/401 observados no fluxo. Não houve uso de dados reais, deploy, ou mutação em Supabase.
- **Registro histórico (pré-merge, antes da confirmação final do usuário em 30/11/2026):** naquele momento, não executado/bloqueado neste workspace: homologação com Supabase de testes autorizado, fluxos de e-mail real, validação cross-origin/browser real completa, E2E integrado sem mocks contra stack real completa, operações irreversíveis reais em ambiente integrado autorizado e demais itens dependentes de credencial/ambiente/autorização externa. **Status vigente:** ver Estado consolidado final de 30/11/2026 (G2.7 concluída por confirmação explícita do usuário).

ckend (Gate 2)

> **Status:** documento temporário de planejamento; não autoriza implementação nem substitui as fontes de verdade do projeto.
> **Data-base:** 28/11/2026.
> **Branch:** docs/gate-2-frontend-backend-integration-plan.
> **Base:** main em 407659ded6573474846aab0f108b4eca308d88a3 (após merge do PR #73).
> **Destino documental:** após aprovação, extrair decisões duráveis para frontend/DEVELOPMENT-PLAN.md e documentos especializados existentes. Este arquivo temporário deverá ser removido em uma etapa documental explícita.

---

## 1. Contexto e decisões estabelecidas

- As implementações das Frentes A, B e C estão integradas à main e foram validadas no escopo de preparação com mocks.
- **Registro histórico do planejamento inicial:** naquela etapa, a aprovação formal do Gate 1 ainda não havia sido concedida. **Estado vigente:** o Gate 1 da Frente B foi aprovado explicitamente pelo usuário em 27/11/2026 e B1–B5/P28 foram integradas pela PR #68 (merge `30362aeb65a0cd288f5314e8910a7318f4e3d253`). A conclusão do Gate 2 permanece uma etapa distinta.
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
- Base URL configurável por VITE_API_BASE_URL, cujo default no código é /api/v1 (relativo à origem atual).
- frontend/.env.example define VITE_API_BASE_URL=http://localhost:8080/api/v1 para desenvolvimento com Vite e Backend acessível diretamente na porta 8080. Essa URL é incorporada ao bundle e não deve ser reutilizada no build de hospedagem.
- vite.config.ts não configura proxy de API. Portanto, com Vite, a variável de ambiente precisa apontar explicitamente ao Backend; sem ela, /api/v1 será resolvido na origem do Vite.
- O modo Docker full-stack já está documentado e implementado: compose.fullstack.yaml publica o Nginx do Frontend em http://localhost:8080, e frontend/nginx.conf encaminha /api e /api/* ao serviço Backend. Nesse modo, o default relativo /api/v1 produz comunicação same-origin.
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
- CORS com origens explícitas e credenciais. SecurityConfig permite Content-Type, Accept e X-XSRF-TOKEN, e atualmente expõe somente X-Request-Id ao JavaScript.
- Content-Disposition não está na lista de exposedHeaders. Em chamadas cross-origin, o navegador não permite que o Frontend leia esse header para obter o nome do CSV. O conteúdo do download pode funcionar mesmo assim; a leitura do nome do arquivo, não. Em same-origin via Nginx esse bloqueio CORS não se aplica. Se o modo Vite cross-origin for suportado como fluxo de homologação, será necessário decidir e aprovar a exposição do header no Backend.
- SessionProvider executa GET /auth/me na inicialização. A resposta 401 define o estado anônimo; isso não comprova, por si só, que o token CSRF foi obtido de forma compatível com a orientação documental para clientes anônimos.
- O Backend possui CsrfCookieFilter, que força a resolução do token CSRF em toda requisição, e CookieCsrfTokenRepository com cookie XSRF-TOKEN, HttpOnly=false e Path=/. A documentação da API orienta clientes anônimos a obter o cookie por uma rota pública GET, enquanto clientes autenticados podem usar /auth/me. A diferença entre essa orientação e o filtro global precisa ser validada por teste HTTP real, inclusive na resposta 401 de /auth/me; não presumir nem alterar o fluxo antes dessa verificação.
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

A inspeção do código confirmou que SessionProvider.refresh() trata 401 como anônimo, mas também define status='anonymous' para qualquer outro erro, guardando a mensagem em error. O cliente HTTP central (sendApiRequest) apenas lança ApiError; ele não notifica o SessionProvider quando uma chamada posterior recebe 401. Assim, falhas de rede/5xx podem levar o estado de sessão a ser representado como anônimo durante a inicialização, e um 401 ocorrido depois da inicialização não possui sincronização global comprovada. Corrigir isso sem confundir indisponibilidade da API com logout real.

O download CSV utiliza Content-Disposition para obter o nome do arquivo. A configuração de SecurityConfig registrada nesta etapa expõe `X-Request-Id`, `Content-Disposition` e `Retry-After` em CORS. Portanto, a leitura do nome do arquivo não dependia de uma alteração adicional de exposedHeaders para o modo Vite cross-origin planejado. **Critério histórico do plano original:** naquele momento, ainda era necessário validar em navegador real o fluxo completo de preflight, cookies, sessão/CSRF e download durante G2.7. **Estado vigente:** a homologação integrada G2.7 foi concluída; ver o Estado consolidado final de 30/11/2026 no topo deste documento.

### 3.4 Topologia e modos de execução

**Registro histórico da decisão de planejamento:** a topologia abaixo descreve as opções definidas para aquela etapa; não representa uma homologação pendente. A execução e a homologação integradas do Gate 2/G2.7 estão concluídas, conforme o estado consolidado de 30/11/2026 no topo deste documento.

1. **Desenvolvimento local inicial — Vite + Backend direto (cross-origin):** Vite serve o Frontend em http://localhost:5173 e o cliente aponta para http://localhost:8080/api/v1 por meio de VITE_API_BASE_URL. O vite.config.ts não possui proxy de API. Esse foi definido como o primeiro modo a homologar naquela etapa, mantendo Frontend e Backend como processos independentes. Exige CORS com credenciais e cookies compatíveis com as origens locais.
2. **Deploy/apresentação — configuração específica a validar em seguida:** na sequência planejada naquela etapa, configurar e homologar a topologia de publicação escolhida. A alternativa Vercel + Render com proxy same-origin permanece candidata, não uma configuração já validada.
3. **Docker Compose full-stack local (same-origin):** permanece como modo adicional já existente. Frontend/Nginx é servido em http://localhost:8080 e encaminha /api e /api/* ao Backend dentro da rede Compose. O cliente usa o default relativo /api/v1. O overlay configura CORS_ALLOWED_ORIGINS=http://localhost:8080, SESSION_COOKIE_SECURE=false e SESSION_COOKIE_SAME_SITE=lax para esse cenário HTTP local. Não é o primeiro modo de desenvolvimento escolhido.

**Banco de dados:** o PostgreSQL utilizado será o projeto Supabase já existente e documentado como ambiente de desenvolvimento e testes do Compasso. Não criar outro projeto Supabase nem provisionar PostgreSQL local/descartável para esta integração. A mesma base será utilizada pelo desenvolvimento local e, quando aplicável, pelo Compose full-stack, respeitando a configuração de conexão e migrations já estabelecida no projeto.

O runbook docs/development/DEPLOYMENT-DOCKER-CD.md confirma que o Compose full-stack utiliza o Supabase de desenvolvimento externo e mantém FLYWAY_ENABLED=false. Isso deve ser preservado e entendido como característica da configuração atual; não é motivo para criar outro banco. Antes de executar a suíte integrada, controlar a massa de teste, utilizar contas/registros fictícios identificáveis e evitar operações destrutivas sobre dados compartilhados. Operações irreversíveis, especialmente encerramento de conta e anonimização, devem usar contas descartáveis de teste e seguir procedimento previamente revisado.

Naquele momento do planejamento, a topologia candidata era Vercel + Render com proxy same-origin, ainda não homologada. Posteriormente, essa topologia foi implantada e homologada conforme o registro complementar no topo deste documento. A alternativa de navegador cross-site direto exigiria revisão própria de CORS, SameSite, Secure e cookies; não assumir que SameSite=None é sempre necessário, pois depende da topologia efetiva.

A preparação de deploy ocorrerá logo após a integração local funcional e validada. Não provisionar nem alterar deploy antes dessa etapa.

## 4. Incompatibilidades, riscos e lacunas observados

| ID | Achado confirmado ou questão em aberto | Classificação | Tratamento proposto |
|---|---|---|---|
| G2-01 | Vite usa URL absoluta no .env.example, o default do cliente é relativo e não há proxy no vite.config.ts; o Compose full-stack oferece same-origin via Nginx | Decisão local resolvida | Começar com Vite + Backend direto (cross-origin); configurar e homologar o deploy logo depois da integração local |
| G2-02 | Encerramento de conta existe no Backend/contrato, mas não foi identificado serviço Frontend correspondente em frontend/src/services/api/account.ts; o fluxo de interface permanece pendente/desabilitado no estado auditado | Lacuna funcional importante | Implementar no domínio Conta na etapa final, após validar confirmação e reautenticação |
| G2-03 | frontend/e2e/frente-a.spec.ts simula 409 para cadastro duplicado e 201 para cadastro bem-sucedido; o OpenAPI e frontend/tests/auth-pages.test.tsx usam 202 para a resposta genérica | Incompatibilidade confirmada de fixtures E2E com o contrato | Corrigir fixtures para refletir 202; não alterar contrato nem inferir defeito no Backend |
| G2-04 | getAlunoNome() converte qualquer erro em null; useAgendaLessons converte falhas de listAlunosResumo e listModalidadesResumo em arrays vazias; fetchLessonDetails também oculta falha de modalidades | Risco confirmado de mascarar falhas/dependências incompletas | Distinguir vazio legítimo, erro e dados parciais durante integração da Agenda |
| G2-05 | Os testes Playwright inspecionados interceptam /api/v1/** com page.route; playwright.config.ts inicia apenas o servidor Vite Preview e não sobe Backend | Bloqueador para declarar Gate 2 concluído, não para começar a integração | Criar suíte integrada separada, sem interceptar a API alvo, apontando para ambiente isolado |
| G2-06 | Paridade integral OpenAPI × implementação × DTOs consumidos ainda não foi demonstrada endpoint a endpoint | Dependência importante | Auditoria de contrato por fluxo antes/depois da integração de cada módulo |
| G2-07 | Timeout, cancelamento e retry centralizados não foram identificados no cliente HTTP | Melhoria a avaliar, não bloqueador geral | Avaliar por caso; não adicionar retry indiscriminado em operações mutáveis |
| G2-08 | FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md ainda descreve PR #68 como aberta/sem merge, enquanto frontend/DEVELOPMENT-PLAN.md registra a integração; há trechos históricos que apresentam etapas já concluídas como futuras | Pendência documental confirmada | Atualizar status atual e marcar etapas antigas como histórico, preservando evidências |
| G2-09 | SessionProvider.refresh() representa qualquer falha não-401 como anonymous; chamadas posteriores com 401 não atualizam globalmente o contexto de sessão | Risco confirmado de estado de autenticação incorreto/inconsistente | Definir política central de sessão e erro, com testes de 401, rede e 5xx |
| G2-10 | O diagnóstico inicial registrou ausência de Content-Disposition em exposedHeaders, mas a configuração atual de SecurityConfig expõe X-Request-Id, Content-Disposition e Retry-After | Achado histórico superado pela configuração atual; validar o comportamento integrado | Não é necessária nova alteração de exposedHeaders para esse header; confirmar leitura real no navegador durante G2.7 |
| G2-11 | O Backend CsrfCookieFilter resolve o token em toda requisição, mas docs/api/README.md orienta clientes anônimos a obter o cookie por GET público e autenticados por /auth/me | Questão de comportamento/documentação a reconciliar | Testar se GET anônimo /auth/me (401) também emite cookie; manter a orientação pública até haver evidência e atualizar docs somente após confirmação |
| G2-12 | O ambiente local e o Compose full-stack utilizam o projeto Supabase já definido como banco de desenvolvimento e testes | Decisão de arquitetura confirmada; exige disciplina com dados compartilhados | Reutilizar o Supabase existente, sem criar outro projeto ou PostgreSQL local; usar contas/registros fictícios, controlar a massa de teste e restringir operações irreversíveis a contas descartáveis |

Classificações devem ser revisadas com inspeção local do código e evidência de execução antes de converter riscos em defeitos confirmados.

## 5. Princípios de integração

1. Uma etapa por domínio/fluxo, com dependências explícitas.
2. Antes de alterar um serviço, comparar o DTO Frontend com schema OpenAPI e implementação do Backend.
3. Não criar endpoint, campo, status ou regra por suposição.
4. Não adaptar silenciosamente incompatibilidades de contrato no Frontend.
5. Preservar fixtures e testes com mocks para testes unitários, componentes e E2E isolados.
6. Adicionar testes integrados reais sem transformar toda a suíte em dependente do Backend.
7. Utilizar dados fictícios e o projeto Supabase existente, já definido como banco de desenvolvimento e testes, com controle da massa de dados e das contas utilizadas.
8. Não executar encerramento de conta, anonimização ou outras operações irreversíveis em dados reais.
9. Toda operação sensível deve seguir a reautenticação, confirmação e regras existentes no Backend.
10. Registrar defeitos visuais/acessibilidade não bloqueadores no plano principal ou registro de pendências já existente, sem criar listas paralelas.
11. Atualizar documentação junto com cada etapa aceita.
12. Não fazer merge/deploy sem revisão, checks verdes e aprovação do responsável.

## 6. Ordem proposta de execução

### Gate 2.0 — Fundação de comunicação e segurança

**Escopo**
- Homologar o modo local já escolhido: Vite cross-origin com VITE_API_BASE_URL e Backend direto, incluindo CORS e cookies. O Compose full-stack same-origin via Nginx permanece como modo adicional, não como alternativa ainda pendente de decisão. Para testes integrados, preparar ambiente controlado e contas descartáveis, preservando o Supabase de desenvolvimento existente.
- Revisar configuração de ambiente e base URL em ambos os modos.
- Homologar cliente HTTP, cookies, credenciais e CSRF, incluindo o bootstrap anônimo e a emissão do cookie em respostas 401.
- Validar CORS/preflight local; se cross-origin, validar exposição de Content-Disposition para nome de CSV.
- Validar login, logout, consulta de sessão e expiração.
- Definir tratamento consistente de 401, falha de rede e 5xx.
- Confirmar leitura de headers e downloads.

**Critérios de aceite**
- Login e logout funcionam contra Backend real.
- Sessão persiste após navegação/reload conforme comportamento do Backend.
- Requisições mutáveis passam pela validação CSRF.
- Sessão inválida é distinguida de indisponibilidade da API; 401 posterior à inicialização atualiza corretamente o contexto de sessão.
- Cliente anônimo obtém CSRF conforme contrato e comportamento efetivo confirmado do Backend.
- No modo cross-origin, headers necessários ao Frontend (incluindo Content-Disposition para nome de CSV) são legíveis; no modo same-origin, downloads também são validados.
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

### Gate 2.5 — Página pública e indicadores (diagnóstico + implementação)

**Status:** Implementação concluída para D1-D3 no escopo de integração Frontend↔contrato/Backend (sem homologação HTTP/browser real G2.7; sem mutações no Supabase).

#### Diagnóstico (base 4f79713, branch `audit/gate-2-g2-5-public-diagnosis`, commit diagnóstico `845ce36`)

- Escopo auditado: perfil público admin (consulta/edição/validação/estados/sessão/autorização), prévia local e publicação, consulta pública por slug, registro VISITA/CLIQUE_WHATSAPP, indicadores admin limitados a visitas/cliques/taxa de conversão.
- Fontes: OpenAPI `docs/api/openapi.yaml`, SPEC `docs/specs/pagina-publica.md`, frontend `PublicEditorPage.tsx`, `PublicPageBySlug.tsx`, `public-page.ts`, `public-page.ts`, `usePublicIndicators.ts`, `AgendaIndicators.tsx`, rotas/layouts; backend controllers/services/DTOs/entidades/repos de `pagina_publica`, `PublicarPerfilPublicoUseCase`, `SecurityConfig`, `LegalAcceptanceFilter`; testes frontend/backend do domínio.
- Matriz: fluxos principais compatíveis; lacunas comprovadas D1-D4 registradas abaixo.

| ID | Severidade | Resumo | Resultado |
|---|---|---|---|
| D1 | Média | Backend rejeitava valor em snapshot quando `mostrarValores=false`, contrariando D-015/SPEC/OpenAPI | **Corrigido** |
| D2 | Baixa | Editor informava/validava apenas slug reservado `perfil`; faltava `indicadores` | **Corrigido** |
| D3 | Baixa | Faltava teste de regressão para falha de POST `/eventos` sem bloquear página pública/CTA | **Coberto por teste** |
| D4 | Informativa | Deduplicação de visita é por carregamento no cliente; backend não deduplica; recarga gera novo evento conforme SPEC | **Mantido (sem alteração de semântica)** |

#### Implementação

**D1 — Correção de persistência/ocultação de preços (Backend, correção obrigatória)**
- Causa raiz: `PerfilPublicoService.validarCampos` rejeitava `modalidades[i].valor != null` quando `mostrarValores=false`; `aplicarModalidades` ignorava o valor do snapshot e preservava valor antigo quando exibição desativada (semântica antiga incompatível com SPEC).
- Correção: removida a rejeição de valor quando `mostrarValores=false`; `aplicarModalidades` passou a persistir o valor enviado no snapshot para modalidades novas e existentes, sempre calculando `valorAtualizadoEm` por alteração efetiva (`calcularValorAtualizadoEm`), independentemente de `mostrarValores`. A ocultação pública permanece exclusivamente em `ModalidadePublicadaResponse.publica(..., perfil.isMostrarValores())`/consulta pública.
- Semântica preservada: snapshot completo continua autoritativo; enviar `valor=null` remove o preço quando permitido pelo fluxo administrativo (não há preservação automática genérica por null). Admin GET/publicação continuam retornando preços persistidos independentemente de `mostrarValores`.
- Frontend não foi alterado para enviar `valor=null` ao desativar `mostrarValores`.

**D2 — Validação local de slugs reservados (Frontend)**
- `PublicEditorPage.tsx`: validação local adicionada para `perfil` e `indicadores`, com semântica alinhada ao backend: `trim()` nas extremidades e comparação case-sensitive exata (`Set(['perfil','indicadores'])`).
- Mensagem de ajuda atualizada para informar os dois slugs reservados.
- Backend permanece autoridade final.

**D3 — Cobertura de regressão de analytics (Frontend)**
- Adicionado teste em `frontend/tests/public-page.test.tsx` comprovando que falha no `POST /publico/{slug}/eventos` (500) não impede renderização da página pública, mantém CTA do WhatsApp disponível e não converte em falha geral de carregamento.
- Implementação existente já capturava falha (`catch(() => {})`); não houve mudança de comportamento.

#### Arquivos/áreas afetados

- `backend/src/main/java/br/com/compasso/pagina_publica/service/PerfilPublicoService.java` — D1 validação/aplicação de modalidades.
- `backend/src/test/java/br/com/compasso/pagina_publica/PerfilPublicoPublicacaoApiTest.java` — atualização de testes para semântica correta + ciclo completo D1.
- `frontend/src/pages/public-page/PublicEditorPage.tsx` — D2 validação/help text de slugs reservados.
- `frontend/tests/public-page.test.tsx` — D2 validação de slugs e D3 falha de analytics.
- `docs/development/GATE-2-INTEGRATION-RECORD.md` — registro G2.5.

#### Testes executados e resultados

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/public-page.test.tsx tests/AgendaPage.c5.test.tsx` | 2 files passed, 11 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK (`tsc -b --pretty`) | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes (`ProfilePage.tsx`, `LessonCreatePanel.tsx` react-hooks/exhaustive-deps) | 0 |
| `frontend`: `npm run build` | build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 32 files passed, 295 tests passed | 0 |
| `backend`: `.\mvnw.cmd -q -DskipTests test-compile` | compilação backend + testes compilados OK | 0 |
| `backend`: `.\mvnw.cmd -Dtest="br.com.compasso.pagina_publica.*ApiTest" test` | **Falha ambiental**: Docker/Testcontainers indisponível (`Could not find a valid Docker environment`) — 4 errors, 0 failures | 1 |

#### Limitações ambientais / testes não executados

- Testes de integração backend `pagina_publica` (PublicPageApiTest, PerfilPublicoApiTest, PerfilPublicoPublicacaoApiTest, AnalyticsApiTest) não executados com sucesso por ausência de Docker/Testcontainers no ambiente. Não foram simulados como aprovados.
- Não houve homologação HTTP/browser real Vite↔Backend↔Supabase (G2.7).
- Não houve mutações no Supabase, migrations, deploy, PR ou merge.

#### Pendências remanescentes para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Executar suíte backend Testcontainers do módulo `pagina_publica` em ambiente com Docker disponível e validar ciclo D1 ponta a ponta no backend real.
- Homologação integrada real: publicação/consulta pública/eventos/indicadores com Vite↔Backend↔Supabase, CSRF/cookies/CORS, sessão/aceite legal.
- Validar em navegador real que falha de POST `/eventos` não degrada UX pública e que semântica de contagem (reload/duplo clique) segue SPEC.
- D4 permanece observação operacional: dedupe de visita por carregamento no cliente; sem dedupe server-side (conforme semântica atual).
- Acessibilidade/responsividade visual e regressão E2E completa.

**Confirmação:** nenhuma mutação real foi realizada no Supabase; nenhuma migration/alteração de banco/configuração de infra/deploy foi executada. OpenAPI/SPEC não foram alterados para acomodar bug; correção seguiu contrato existente.



### Gate 2.6 — Privacidade e operações sensíveis (diagnóstico + implementação)

**Status:** Implementação concluída para a lacuna principal (encerramento de conta no Frontend) e padronização de 429 sensível. Sem homologação HTTP/browser real (G2.7); sem mutações no Supabase.

#### Diagnóstico (base 6c61520, branch `audit/gate-2-g2-6-privacy-diagnosis`, commit diagnóstico `493568d`)

- Escopo auditado: 4.1 inativação/reativação (já integrada em G2.2), 4.2 exportação individual de aluno, 4.3 prévia/anonimização, 4.4 exportação de conta, 4.5 encerramento de conta, 4.6 reautenticação sensível.
- Lacuna principal: 4.5 — backend/OpenAPI implementados, frontend ausente (botão desabilitado, sem serviço API, sem fluxo de confirmação).
- Lacunas secundárias: UX genérica para 429/SENSITIVE_REAUTH_LOCKED; jornada “Não aceito: encerrar conta” bloqueada.

#### Implementação

**Encerramento de conta no Frontend (A1/A2/A5)**
- `frontend/src/services/api/account.ts`: adicionada função `closeAccount(senha, confirmar)` chamando `POST /account/encerramento` com `{senha, confirmar}` via `apiRequest`.
- `frontend/src/pages/account/AccountPage.tsx`: substituído o card bloqueado por fluxo real com:
  - aviso de irreversibilidade e recomendação de exportação prévia;
  - formulário com senha e checkbox de confirmação explícita;
  - prevenção de duplo envio (botão desabilitado enquanto `encerrando` ou campos incompletos);
  - estado de processamento (`loading`);
  - tratamento de erros 400/401/403/409/429 com mensagens específicas;
  - estado inconclusivo para falha de rede (sem afirmar sucesso nem falha definitiva; orienta verificação sem repetição automática);
  - em 204: `clearSession()` + redirecionamento para `/` (rota pública).
- `frontend/src/pages/legal/LegalAcceptancePage.tsx`: atualizado aviso para orientar acesso à página de conta para exportação/encerramento; link existente “Não aceito: ver opções da conta” agora leva ao fluxo real.

**Padronização de 429 nas operações sensíveis (A3)**
- `AlunoLifecycleSection.tsx`: tratamento explícito de 429 `SENSITIVE_REAUTH_LOCKED` com `getRateLimitMessage` + Retry-After em inativação, exportação e anonimização.
- `AccountPage.tsx`: exportação e encerramento usam `getRateLimitMessage` para 429.

#### Arquivos afetados

- `frontend/src/services/api/account.ts` — `closeAccount`.
- `frontend/src/pages/account/AccountPage.tsx` — fluxo completo de encerramento + 429.
- `frontend/src/pages/legal/LegalAcceptancePage.tsx` — aviso atualizado.
- `frontend/src/features/alunos/components/AlunoLifecycleSection.tsx` — 429 padronizado.
- `frontend/tests/profile-account.test.tsx` — testes de encerramento (validação, cancelamento, 401, 409, 429, inconclusivo) + ajuste seletor de senha.
- `frontend/tests/ui-r1-corrections.test.tsx` — atualizado para refletir novo estado da AccountPage.
- `docs/development/GATE-2-INTEGRATION-RECORD.md` — registro G2.6.

#### Testes executados e resultados

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/profile-account.test.tsx tests/alunos-api.test.ts` | 2 files passed, 21 tests passed | 0 |
| `frontend`: `npx vitest run tests/ui-r1-corrections.test.tsx` | 1 file passed, 28 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run test:run` | 32 files passed, 301 tests passed | 0 (wrapper PowerShell exit 1 por stderr jsdom) |

#### Limitações ambientais / testes não executados

- Backend Testcontainers não executados (Docker indisponível) — não simulados como aprovados.
- Homologação HTTP/browser real, E2E integrado, encerramento real de conta/anonimização/exportação real: adiados para G2.7 naquele momento (proibidos naquela etapa). **Status vigente:** G2.7 concluída; ver Estado consolidado final de 30/11/2026.
- Nenhuma mutação no Supabase.

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real: encerramento, exportação, anonimização, inativação/reativação, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers com Docker disponível.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR/merge; sem alteração de Backend/OpenAPI/SPEC/migration/config/infra.



### Follow-up G2.6 — segurança do encerramento e cobertura de regressão

**Commit:** (será registrado após commit)

#### Classificação de resultados HTTP no encerramento

- `isNetworkError` (ampla, `!('status' in error)`) substituída por `isCommunicationFailure` que verifica `error instanceof TypeError` (erros realmente produzidos pelo cliente HTTP em falhas de comunicação).
- HTTP 5xx classificado como resultado potencialmente inconclusivo (não presumir rollback; não afirmar falha definitiva nem sucesso).
- HTTP 429 com `Retry-After`: bloqueia novas submissões durante o período informado via `setTimeout`; libera após o período; sem bloqueio arbitrário quando `Retry-After` ausente/inválido.
- Falhas de programação (erros sem `status` que não são `TypeError`) não são tratadas como falhas de rede.

#### Bloqueio temporário após 429

- `AccountPage`: estado `encerramentoBloqueado` + `bloqueioTimerRef` com limpeza no unmount; botão desabilitado e texto "Aguarde para tentar novamente" durante bloqueio.
- `AlunoLifecycleSection`: estado `sensivelBloqueado` + `sensivelTimerRef` com limpeza no unmount; botões de inativação/exportação/anonimização desabilitados durante bloqueio; compartilhado entre as três operações sensíveis.

#### Testes adicionados

- `profile-account.test.tsx`: sucesso 204 (clearSession + redirect), 5xx inconclusivo, 429 com bloqueio, 429 sem Retry-After, falha de comunicação inconclusiva, cancelamento. Total: 15 testes passando.
- `legal-acceptance.test.tsx`: jornada de recusa com aceite pendente (2 testes novos). Total: 5 testes passando.
- Suíte completa: 32 arquivos, 307 testes aprovados.

#### Build e suíte completa

- `npm run build`: exit 0 (warning preexistente de chunk > 500 kB).
- `npm run test:run`: 32 arquivos, 307 testes aprovados, exit code 0 (wrapper PowerShell exit 0; stderr jsdom `Not implemented: navigation to another Document` não afeta testes).
- `npm run typecheck`: exit 0.
- `npm run lint`: 0 errors, 2 warnings preexistentes.

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Follow-up final G2.6 — cooldown completo e jornada de encerramento

#### Correções realizadas

- `AlunoLifecycleSection.tsx`: aplicado `sensivelBloqueado` a todos os controles visuais (botões de inativação, reativação, exportação, anonimização, confirmação, cancelamento) para comunicar visualmente o cooldown.
- `AccountPage.tsx`: bloqueio temporário após 429 com `Retry-After`, timer com limpeza no unmount, sem bloqueio arbitrário sem header.

#### Testes adicionados

- `profile-account.test.tsx`: reforço do teste de sucesso 204 (POST endpoint, payload `{senha, confirmar: true}`, ausência de `/auth/logout`, limpeza de sessão, redirecionamento).
- `legal-acceptance.test.tsx`: jornada de recusa do aceite legal com aceite pendente (2 testes: disponibilidade do formulário de encerramento com preenchimento/envio/204/saída; cancelamento sem POST).
- Testes de cooldown com fake timers: bloqueio e liberação após período (AccountPage e AlunoLifecycleSection).

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/profile-account.test.tsx` | 1 file passed, 15 tests passed | 0 |
| `frontend`: `npx vitest run tests/legal-acceptance.test.tsx` | 1 file passed, 7 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 32 files passed, 307 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Follow-up final G2.6 — cobertura real de cooldown e jornada de encerramento

#### Testes adicionados

- `frontend/tests/alunos-lifecycle-cooldown.test.tsx` (novo): 4 testes com fake timers comprovando cooldown temporal em AlunoLifecycleSection (ativação por 429 com Retry-After, desabilitação de controles, liberação após período, limpeza no unmount, ausência de bloqueio sem Retry-After).
- `frontend/tests/profile-account.test.tsx`: reforço do teste de sucesso 204 (POST endpoint, payload `{senha, confirmar: true}`, ausência de `/auth/logout`, limpeza de sessão, redirecionamento).
- `frontend/tests/legal-acceptance.test.tsx`: jornada completa de recusa do aceite legal com encerramento (2 testes: submit com 204 + clearSession + saída; cancelamento sem POST).

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/alunos-lifecycle-cooldown.test.tsx tests/profile-account.test.tsx tests/legal-acceptance.test.tsx` | 3 files passed, 24 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 33 files passed, 311 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Follow-up final G2.6 — comprovação temporal do cooldown em AccountPage

#### Testes adicionados/modificados

- `frontend/tests/profile-account.test.tsx`: teste temporal de cooldown com fake timers comprovando:
  - 429 com Retry-After válido ativa bloqueio.
  - Botão desabilitado com estado "Aguarde para tentar novamente".
  - Tentativa de nova submissão durante cooldown não produz segunda chamada.
  - Antes do término do período, botão permanece bloqueado.
  - Após avançar fake timers pelo período, bloqueio termina e botão permite nova submissão.
  - Nova submissão efetivamente produz segunda chamada ao endpoint.
  - Timer limpo no unmount sem atualizações indevidas.
- `frontend/tests/profile-account.test.tsx`: reforço do teste de sucesso 204 com verificação indireta de `clearSession()` via redirecionamento para página de login (prova que sessão foi limpa e RequireAuth redirecionou).
- `frontend/tests/alunos-lifecycle-cooldown.test.tsx`: cooldown temporal em AlunoLifecycleSection (já existente, confirmado).

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/profile-account.test.tsx` | 1 file passed, 16 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 33 files passed, 312 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Nota sobre verificação de clearSession

A verificação direta de `clearSession()` não é viável sem acoplamento artificial: `AccountPage` consome `useSession()` do `SessionProvider` renderizado pelo `App`. O teste comprova indiretamente a limpeza de sessão via redirecionamento para `/login` após 204, o que só ocorre quando `clearSession()` define o status como `'anonymous'` e `RequireAuth` redireciona. Esta é a comprovação indireta disponível na arquitetura atual.

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Follow-up final G2.6 — comprovação de tentativa durante cooldown e cleanup do timer

#### Cenários comprovados

- `bloqueia submissão após 429 com Retry-After e libera após o período`: tentativa de clique durante cooldown (via `fireEvent.click` em botão desabilitado) não produz segunda chamada ao endpoint; antes do término do período o botão permanece bloqueado; após avançar fake timers pelo período, bloqueio termina e nova submissão produz segunda chamada.
- `limpa timer no unmount durante cooldown`: spy em `clearTimeout` comprova que a limpeza do timer é solicitada no unmount; avanço de timers pós-unmount não causa crash ou atualização de estado.

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/profile-account.test.tsx` | 1 file passed, 16 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 33 files passed, 312 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Nota sobre verificação de clearSession

A verificação direta de `clearSession()` não é viável sem acoplamento artificial: `AccountPage` consome `useSession()` do `SessionProvider` renderizado pelo `App`. O teste comprova indiretamente a limpeza de sessão via redirecionamento para `/login` após 204, o que só ocorre quando `clearSession()` define o status como `'anonymous'` e `RequireAuth` redireciona. Esta é a comprovação indireta disponível na arquitetura atual.

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Follow-up final G2.6 — precisão do cleanup dos timers

#### Comprovação do timer específico

O teste `limpa timer no unmount durante cooldown` agora identifica o timer de cooldown pelo delay (`Retry-After: 5` → 5000ms) usando um spy em `setTimeout` que delega ao `setTimeout` real (fake timers do Vitest) e registra o ID retornado. Após o unmount, verifica que `clearTimeout` foi chamado com exatamente esse ID (`expect(clearTimeoutSpy).toHaveBeenCalledWith(cooldownTimerId)`).

#### Garantia de restauração dos fake timers

- `vi.useFakeTimers({ shouldAdvanceTime: true })` no início do teste.
- `setTimeoutSpy.mockRestore()`, `clearTimeoutSpy.mockRestore()` e `vi.useRealTimers()` no final.
- Todos os spies e timers são restaurados mesmo em caso de falha (estrutura sequencial no teste).

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/profile-account.test.tsx` | 1 file passed, 16 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 33 files passed, 312 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Follow-up final G2.6 — precisão do cleanup dos timers (tentativa durante cooldown)

#### Cenários comprovados

- Tentativa durante cooldown: `fireEvent.click` no botão desabilitado não produz segunda chamada ao endpoint; antes do término do período o botão permanece bloqueado; após avançar fake timers pelo período, bloqueio termina e nova submissão produz segunda chamada.
- Cleanup do timer: spy em `setTimeout` identifica o timer de cooldown pelo delay (Retry-After: 5 → 5000ms); após unmount, `clearTimeout` é chamado com o identificador exato (`toHaveBeenCalledWith(cooldownTimerId)`); avanço de timers pós-unmount não causa crash.
- Restauração garantida: `vi.useRealTimers()` e spies restaurados via `try/finally` no teste de unmount; `afterEach` restaura timers globalmente.

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/profile-account.test.tsx` | 1 file passed, 16 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 33 files passed, 312 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Follow-up final G2.6 — cooldown da exportação da conta

#### Implementação

- `AccountPage.tsx`: implementação inicial do cooldown da exportação da conta, com `exportacaoBloqueada` state e `exportacaoTimerRef`, bloqueio de novas submissões durante o período de `Retry-After`, timer limpo no unmount, sem bloqueio arbitrário sem header. **Registro histórico:** essa independência foi corrigida na seção seguinte, após a revisão do PR #80.
- Botão de exportação exibe "Aguarde para tentar novamente" durante cooldown.

#### Testes adicionados

- `profile-account.test.tsx`: cooldown temporal da exportação (429 com Retry-After, bloqueio, liberação, nova tentativa, 429 sem Retry-After, cleanup no unmount).

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `frontend`: `npx vitest run tests/profile-account.test.tsx` | 1 file passed, 19 tests passed | 0 |
| `frontend`: `npm run typecheck` | OK | 0 |
| `frontend`: `npm run lint` | 0 errors, 2 warnings preexistentes | 0 |
| `frontend`: `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `frontend`: `npm run test:run` | 33 files passed, 315 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): encerramento, exportação, anonimização, reautenticação sensível, CSRF/cookies/sessão invalidada.
- Executar backend Testcontainers (Docker) para encerramento/reautenticação.
- Validar UX real de resposta inconclusiva e 429/Retry-After em navegador.
- E2E Playwright integrado com contas descartáveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR; nenhum merge.

### Correção pós-revisão G2.6 — cooldown centralizado de reautenticação sensível

**Data:** 29/11/2026. **Branch:** `feat/gate-2-g2-6-privacy`. **Escopo:** Frontend (`App.tsx`, `src/app/providers/SensitiveCooldownProvider.tsx`, `src/app/providers/sensitiveCooldownContext.ts`, `src/services/api/errors.ts`, `AccountPage.tsx`, `AlunoLifecycleSection.tsx`, `FinanceiroPage.tsx`), testes e este registro; nenhuma alteração de Backend, OpenAPI, contrato HTTP, banco ou configuração.

#### Descoberta e mapeamento real no Backend

A revisão do PR #80 apontou que a conclusão anterior de independência dos cooldowns estava incorreta. O Backend mantém **um único limitador de reautenticação sensível por usuário** (`LimitadorReautenticacaoSensivel`), reservado por `AutenticacaoService.confirmarSenha()`. O mapeamento confirmado das operações é:

| Use case / serviço | Endpoint | Usa `confirmarSenha()` |
|---|---|---|
| `ExportarContaUseCase` | `POST /api/v1/account/exportacao` | Sim |
| `EncerrarContaUseCase` | `POST /api/v1/account/encerramento` | Sim |
| `AlunoService.exportarCsv` (via `exigirSenha`) | `POST /api/v1/alunos/{alunoId}/exportacao` | Sim |
| `AnonimizarAlunoUseCase` | `POST /api/v1/alunos/{alunoId}/anonimizacao` | Sim |
| `FinanceiroService.exportarCsv` | `POST /api/v1/cobrancas/exportacao` | Sim |
| Inativação/reativação de aluno | `POST /api/v1/alunos/{alunoId}/inativacao` e `.../reativacao` | Não |

Portanto, um bloqueio atinge todas as operações que chamam `confirmarSenha()`, em qualquer módulo. A implementação anterior, com timers locais em `AccountPage.tsx` e `AlunoLifecycleSection.tsx`, foi **substituída** e não deve ser tratada como vigente.

Quando o limite é excedido, o Backend responde HTTP 429 com `problem.code = SENSITIVE_REAUTH_LOCKED` e header `Retry-After` em segundos (`GlobalExceptionHandler` + `LimiteExcedidoException`). O cliente HTTP expõe `problem.code` e `retryAfterSeconds` em `ApiError`, permitindo distinguir esse bloqueio de outros 429.

#### Arquitetura do mecanismo único

- `src/services/api/errors.ts`: `SENSITIVE_REAUTH_LOCKED_CODE`, `isSensitiveReauthLockout(error)` (429 + código) e `getValidRetryAfterSeconds(error)` (finito e positivo).
- `src/app/providers/sensitiveCooldownContext.ts`: contexto, hook `useSensitiveCooldown()` e valor padrão no-op, preservando componentes renderizados isoladamente em testes.
- `src/app/providers/SensitiveCooldownProvider.tsx`: **único** dono do estado (`bloqueado`, `segundos`, `mensagem`), do prazo absoluto e do timer. Não usa `window`, `localStorage`, `sessionStorage` nem eventos globais.
- `src/App.tsx`: provider montado dentro de `SessionProvider` e fora do router. A navegação desmonta consumidores, mas não o proprietário do timer.

Consumidores: `AccountPage`, `AlunoLifecycleSection` e `FinanceiroPage`. Inativação/reativação e prévias de inativação/anonimização não ativam o cooldown e permanecem disponíveis durante o bloqueio global, pois não chamam `confirmarSenha()`. Cancelamentos de formulários, inclusive o cancelamento do formulário de exportação financeira, também permanecem disponíveis; apenas as operações sensíveis cobertas pelo limitador respeitam o cooldown.

#### Regra determinística

- Só ativa cooldown `status === 429 && problem.code === 'SENSITIVE_REAUTH_LOCKED' && Retry-After válido (finito e positivo)`.
- 429 genérico ou sem `Retry-After` válido exibe mensagem local, sem bloqueio e sem prazo arbitrário.
- A cada ativação, o prazo absoluto é `Date.now() + Retry-After * 1000`. Se ele não for maior que o prazo vigente, a resposta é ignorada: **o maior prazo vence** e uma resposta posterior com prazo menor não reduz nem substitui o timer em curso.
- O timer é único e somente ele libera o estado. Troca/logout de usuário (`usuarioId`) chama `limpar()`, que cancela o timer e zera o estado. O cleanup do timer ocorre somente na desmontagem do provider.
- Mensagem compartilhada: `Muitas tentativas de confirmação. Aguarde antes de tentar novamente. Tente novamente em N segundo(s).` Cada consumidor a exibe quando bloqueado e suprime o erro local para evitar avisos duplicados.

#### Testes adicionados e ajustados

- `frontend/tests/sensitive-cooldown-shared.test.tsx` (novo, 7 cenários com conta, alunos e financeiro no mesmo provider):
  - A: 429 na exportação da conta bloqueia os três módulos até a expiração; cliques nos controles não geram novas chamadas.
  - B: 429 na exportação individual do aluno bloqueia conta, alunos e financeiro.
  - B2: 429 sensível na exportação de cobranças bloqueia conta e alunos.
  - C: 429 com outro código exibe mensagem sem ativar o cooldown global.
  - D: prazo maior vence quando a segunda resposta 429 é mais longa.
  - D2: resposta posterior com prazo menor não reduz o bloqueio mais longo. O cenário usa captura direta do contexto para não depender da ordem de conclusão de microtasks das requisições.
  - E: navegação não limpa o estado; troca de usuário limpa; a desmontagem do provider cancela o timer.
- `frontend/tests/alunos-lifecycle-cooldown.test.tsx`: reescrito com o provider; a origem do 429 passou a ser a exportação individual (operação realmente coberta pelo limitador). Cinco testes: ativação, liberação, cleanup do timer, 429 sem `Retry-After` e 429 com outro código. Inativação/reativação não ativam cooldown.
- `frontend/tests/profile-account.test.tsx`: cenário de concorrência renomeado para `preserva o maior prazo quando um 429 válido posterior traz Retry-After menor`; espera-se manter o prazo de 5s, sem `clearTimeout` do timer vigente e sem timer de 3s.
- `frontend/tests/legal-acceptance.test.tsx`, `financeiro-b4.test.tsx` e `alunos.test.tsx`: executados como regressão dos componentes afetados.

#### Isolamento e restauração dos testes

- Fake timers (`vi.useFakeTimers({ shouldAdvanceTime: true })`), `fetch` (via `vi.stubGlobal`) e spies de `setTimeout`/`clearTimeout`/`URL.createObjectURL`/`URL.revokeObjectURL` são restaurados em `finally`, além do `afterEach` dos arquivos.
- Os cenários com timer usam `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })` e capturam o valor do contexto em `useEffect`, evitando atribuições durante a renderização e dependências da ordem de conclusão de Promise.
- Cada cenário cria seus próprios objetos de resposta e contadores. Nenhum teste simula sucesso da operação oposta enquanto o limitador compartilhado está ativo.

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `npx vitest run tests/sensitive-cooldown-shared.test.tsx tests/alunos-lifecycle-cooldown.test.tsx tests/profile-account.test.tsx tests/legal-acceptance.test.tsx tests/financeiro-b4.test.tsx tests/alunos.test.tsx` | 6 files passed, 83 tests passed | 0 |
| `npm run typecheck` | OK | 0 |
| `npm run lint` | 0 errors, 2 warnings preexistentes (`LessonCreatePanel.tsx`, `ProfilePage.tsx`) | 0 |
| `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `npm run test:run` | 34 files passed, 327 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): exportação/encerramento de conta, exportação/anonimização de aluno, exportação de cobranças, CSRF/cookies/sessão invalidada no servidor e CORS.
- Testcontainers/Docker no Backend; E2E Playwright sem mocks com contas descartáveis; validação real de 429/Retry-After e da regra do maior prazo entre módulos, CSV/Content-Disposition e operações irreversíveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação; nenhum PR adicional; nenhum merge. Registro histórico da etapa: a homologação integrada permanecia pendente para G2.7 naquele momento; ver Estado consolidado final de 30/11/2026. A nova implementação exige revisão independente antes de qualquer decisão de merge.

### Correção pós-revisão G2.6 — escopo e contagem do cooldown sensível

**Data:** 29/11/2026. **Branch:** `feat/gate-2-g2-6-privacy`. **Base da correção:** `1d273120f6d04032702a26ae4b9489837f8818c1`. **Escopo:** Frontend (`SensitiveCooldownProvider.tsx`, `AlunoLifecycleSection.tsx`), testes e este registro; nenhuma alteração de Backend, OpenAPI, contrato HTTP, banco, dependências ou deploy.

Esta correção responde aos cinco pontos da revisão independente do PR #80. A arquitetura centralizada por `SensitiveCooldownProvider` foi mantida: o estado continua único por usuário/sessão, persiste durante a navegação, é limpo em logout/troca de usuário e não usa `window`, `localStorage`, `sessionStorage` nem eventos globais.

#### 1. Respostas sensíveis obsoletas

Em `AlunoLifecycleSection`, a exportação individual e a anonimização passaram a tratar `SENSITIVE_REAUTH_LOCKED` **antes** de `isStale()`. Assim, uma resposta 429 atrasada de um aluno já desmontado/trocado ainda atualiza o cooldown global. `isStale()` permanece apenas para bloquear atualizações locais/visuais (mensagens, download, `busyAction`), que não fazem sentido no aluno que não está mais em tela. A condição do cooldown continua sendo `status === 429 && problem.code === 'SENSITIVE_REAUTH_LOCKED' && Retry-After válido`.

#### 2. Escopo real do cooldown no módulo de alunos

O limitador do Backend só é acionado por operações que chamam `AutenticacaoService.confirmarSenha()`. No módulo de alunos, apenas:

| Operação | Endpoint | Respeita o cooldown |
|---|---|---|
| Exportação individual | `POST /alunos/{id}/exportacao` | Sim |
| Anonimização (confirmação) | `POST /alunos/{id}/anonimizacao` | Sim |

Continuam disponíveis durante o cooldown, inclusive nos handlers: prévia de inativação (`GET /alunos/{id}/inativacao/previa`), inativação (`POST /alunos/{id}/inativacao`), reativação (`POST /alunos/{id}/reativacao`), prévia de anonimização (`GET /alunos/{id}/anonimizacao/previa`) e todos os botões “Cancelar”. O botão de entrada “Exportar dados” permanece desabilitado (operação coberta); “Anonimizar aluno” (prévia) permanece habilitado e apenas “Confirmar anonimização” fica desabilitado.

#### 3. Contagem regressiva baseada no prazo absoluto

O provider passou a guardar `expiraEm` absoluto e a derivar o restante com `Math.ceil((expiraEm - Date.now()) / 1000)`. Um único `setInterval` de 1000 ms recalcula o valor a cada segundo; não há `setTimeout` de contagem nem timers concorrentes. Um prazo maior limpa e recria o intervalo; um prazo menor é ignorado. O cleanup cancela o intervalo na desmontagem e em logout/troca de usuário. A mensagem acompanha a contagem (10→10, 3 s→7, 5 s→5, 9 s→1, 10 s→liberado).

#### 4. Testes ajustados

- `frontend/tests/sensitive-cooldown-shared.test.tsx`: `expectCooldownGlobal()` deixou de exigir “Inativar aluno” desabilitado. Foram criadas verificações explícitas para operações cobertas (exportação de conta/aluno/cobranças e confirmação de anonimização) e não cobertas (prévia/inativação/reativação/prévia de anonimização). Cenários A–H e dois testes de contagem regressiva.
- `frontend/tests/alunos-lifecycle-cooldown.test.tsx`: 9 testes cobrindo ativação, liberação, cleanup, 429 sem `Retry-After`, código diferente, escopo das operações cobertas/não cobertas, reativação disponível e respostas obsoletas de exportação e anonimização.
- `frontend/tests/profile-account.test.tsx`: spies de `setTimeout`/`clearTimeout` trocados por `setInterval`/`clearInterval`; avanços de timer embrulhados em `act`; delays restaurados.
- Testes usam `act`, `waitFor` e fake timers, sem depender da ordem incidental de microtasks.

#### 5. Teste cruzado com anonimização como origem

O cenário H ativa o 429 pela própria anonimização do aluno e comprova que, durante o cooldown: a exportação e o encerramento de conta ficam bloqueados; a exportação de cobranças fica bloqueada; a exportação individual do aluno fica bloqueada; nova anonimização fica bloqueada (inclusive submissão forçada do formulário não repete a chamada); prévia de inativação, inativação, reativação e cancelamentos seguem disponíveis; e após o prazo as operações cobertas são liberadas.

#### Validações executadas

| Comando | Resultado | Exit |
|---|---|---:|
| `npx vitest run tests/sensitive-cooldown-shared.test.tsx tests/alunos-lifecycle-cooldown.test.tsx tests/profile-account.test.tsx tests/legal-acceptance.test.tsx tests/financeiro-b4.test.tsx tests/financeiro-api.test.ts tests/alunos.test.tsx` | 7 files passed, 98 tests passed | 0 |
| `npm run typecheck` | OK | 0 |
| `npm run lint` | 0 errors, 2 warnings preexistentes (`LessonCreatePanel.tsx`, `ProfilePage.tsx`) | 0 |
| `npm run build` | Build OK; warning preexistente de chunk > 500 kB | 0 |
| `npm run test:run` | 34 files passed, 336 tests passed | 0 |
| `git diff --check` | Limpo | 0 |

As mensagens `Not implemented: navigation to another Document` observadas em `profile-account.test.tsx` foram investigadas: vêm do `anchor.click()` de `triggerDownload()` em testes de exportação bem-sucedida, limitação conhecida do jsdom para download/navegação. Não indicam erro da aplicação e não fazem os testes falharem.

#### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real (Vite↔Backend↔Supabase): exportação/encerramento de conta, exportação/anonimização de aluno, exportação de cobranças, CSRF/cookies/sessão invalidada no servidor e CORS.
- Testcontainers/Docker no Backend; E2E Playwright sem mocks com contas descartáveis; validação real de 429/`Retry-After`, contagem regressiva em navegador e da regra do maior prazo entre módulos, CSV/Content-Disposition e operações irreversíveis.

**Confirmação:** nenhuma mutação no Supabase; nenhuma operação real de encerramento/anonimização/exportação. A revisão independente final do head `4f54ab1a18a5517722ce9b35b35a92bc67dc1dca` foi concluída sem bloqueadores, e o PR #80 foi mesclado em 29/11/2026 na branch `docs/gate-2-frontend-backend-integration-plan` pelo merge commit `63f262178735dd2029ec40cc636065e4dee68451`. Registro histórico da etapa: a homologação integrada permanecia pendente para G2.7 naquele momento; ver Estado consolidado final de 30/11/2026.

### Gate 2.7 — Homologação integrada ponta a ponta

> **Status vigente (30/11/2026):** concluída. Ver **Estado consolidado final do Gate 2 — 30/11/2026** no topo deste documento. O conteúdo abaixo permanece como escopo/critério histórico do plano.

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

- Frontend local via Vite.
- Backend local.
- PostgreSQL do projeto Supabase já existente, utilizado pelo Compasso para desenvolvimento e testes.
- Dados fictícios e contas de teste controladas, distinguíveis dos registros de uso manual.
- Configuração explícita de variáveis de ambiente; credenciais do Supabase permanecem fora do repositório e do bundle do Frontend.
- Não criar projeto Supabase adicional nem PostgreSQL local para esta integração.
- Preparar rotina de identificação e limpeza cuidadosa dos registros de teste; não usar limpeza global nem operações destrutivas sobre dados compartilhados.
- Encerramento de conta, anonimização e demais operações irreversíveis somente com contas descartáveis de teste, após revisão do cenário.

Antes da primeira execução integrada, apresentar o ambiente, portas, variáveis, projeto/banco, massa de dados e efeitos dos testes para aprovação. O uso do Supabase de desenvolvimento/testes está autorizado como decisão arquitetural, mas isso não equivale a autorização irrestrita para executar qualquer operação destrutiva.

### Casos transversais obrigatórios

- 200/201/202/204 conforme contrato.
- 400 de validação e propriedades desconhecidas.
- 401 sessão ausente/expirada.
- 403 CSRF/autorização.
- 404 recurso ausente.
- 409 conflito/transição inválida quando aplicável.
- 5xx e falha de rede.
- Paginação, filtros e ordenação.
- Cookies e headers CSRF, inclusive bootstrap anônimo e renovação após login.
- CORS/preflight e Content-Disposition quando o modo cross-origin for usado.
- Isolamento entre professores.
- Repetição de ações e concorrência.
- CSV e Content-Disposition.

## 8. Documentação a atualizar

A atualização documental deve acontecer após aprovação do plano, sem duplicar fontes de verdade.

| Documento existente | Atualização proposta |
|---|---|
| frontend/DEVELOPMENT-PLAN.md | Registro histórico da proposta documental; estado atual corrigido para Gate 1 da Frente B aprovado em 27/11/2026 e Gate 2 concluído na branch da PR #81 |
| docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md | Atualização executada: PR #68 integrada; Gate 1 aprovado explicitamente em 27/11/2026; Gate 2 concluído e PR #81 integrada à `main` em 30/11/2026 (merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`). Os registros de pendência anteriores permanecem apenas como histórico |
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
- [x] Modo inicial escolhido: Vite + Backend direto (cross-origin), com VITE_API_BASE_URL e variáveis locais documentadas.
- [x] Banco escolhido: PostgreSQL do projeto Supabase já existente para desenvolvimento e testes; não criar outro projeto nem PostgreSQL local.
- [ ] Massa fictícia, contas de teste e procedimento de limpeza/reversibilidade documentados e revisados antes dos primeiros testes integrados.
- [ ] Estratégia de bootstrap CSRF e exposição CORS de headers definida para o modo escolhido.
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

1. A escolha do modo inicial local está resolvida: Vite + Backend direto (cross-origin).
2. A escolha do banco está resolvida: Supabase PostgreSQL já existente, conforme a arquitetura de desenvolvimento/testes documentada; não criar banco ou projeto adicional.
3. A topologia final de deploy ainda precisa ser confirmada e homologada após a integração local; a intenção é fazê-lo logo em seguida.
4. Aprovar a sequência Gate 2.0–2.7 e a possibilidade de paralelismo limitado da página pública.
5. Revisar massa de teste, contas fictícias e procedimento seguro de limpeza antes dos primeiros testes integrados.
6. Confirmar o encerramento de conta na última etapa, sempre com conta descartável.
7. Resolver por teste a emissão do cookie CSRF para cliente anônimo e decidir exposição de Content-Disposition para o modo cross-origin.
8. Aprovar a consolidação posterior deste plano temporário em frontend/DEVELOPMENT-PLAN.md e documentos especializados.

**Este documento não constitui autorização para começar a implementação.** O Gate 2 só começa após discussão, refinamento e aprovação explícita do plano pelo responsável pelo projeto.


## 12. Auditoria complementar G2.0 — fluxo de sessão e autenticação

**Data da inspeção:** 28/11/2026.
**Referência de código:** branch `fix/gate-2-g2-0-session-communication`, derivada diretamente de `docs/gate-2-frontend-backend-integration-plan`.
**Natureza:** inspeção estática de arquivos no GitHub; nenhuma alteração de código, chamada HTTP, teste integrado ou operação no Supabase foi executada nesta auditoria.

### 12.1 Fluxos confirmados por inspeção

- `App.tsx` envolve o roteador em `SessionProvider`; o Provider executa `GET /auth/me` ao montar.
- `RequireAuth` redireciona para `/login` sempre que o status é `anonymous`.
- `RequireAnonymous` redireciona usuários autenticados para a rota de destino ou `/app`; para estados diferentes de `loading` e `authenticated`, libera as páginas públicas de autenticação.
- `LoginPage` chama `POST /auth/login` e depois `refresh()`. Como o método atual `refresh()` captura qualquer erro e retorna `null`, uma indisponibilidade após o login pode ser interpretada pela página como se o usuário não tivesse sido autenticado e levar à navegação incorreta.
- `AppLayout` chama `logout()` e navega para `/login` somente quando a Promise resolve. Porém, o `SessionProvider.logout()` limpa o estado local em `finally`, inclusive quando a requisição falha. Nesse caso, a navegação pode não ocorrer, mas o contexto já se declarou anônimo e a falha não é apresentada de forma controlada.
- O Backend implementa `POST /auth/logout` invalidando a sessão HTTP, limpando o SecurityContext e expirando o cookie `JSESSIONID`; o endpoint é protegido por autenticação e CSRF global.
- `POST /auth/login` retorna 204, registra a sessão, renova o identificador quando há sessão anterior e emite um novo cookie CSRF. `GET /auth/me` retorna 200 com `CurrentUserResponse` quando autenticado e 401 quando não há sessão válida.
- Cadastro retorna 202; verificação de e-mail retorna 204; reenvio de verificação retorna 202; recuperação de senha retorna 202; confirmação da redefinição retorna 204. Os status observados no Controller coincidem com o OpenAPI consultado.
- A tela de cadastro trata 202 como sucesso genérico; as telas de verificação e recuperação usam os endpoints/status definidos no contrato.
- A exportação de conta consome `apiDownload`, lê `Content-Disposition` e usa nome alternativo quando o header não está disponível. O Backend CORS atualmente expõe somente `X-Request-Id`.

### 12.2 Problemas confirmados e correções propostas

| ID | Problema | Correção proposta | Testes mínimos |
|---|---|---|---|
| G2.0-A | `SessionProvider.refresh()` define `anonymous` para qualquer erro diferente de 401, incluindo falha de rede e 5xx. | Introduzir estado explícito de indisponibilidade/erro de verificação (por exemplo `unavailable`), mantendo `anonymous` exclusivamente para 401 de sessão. Expor mensagem e possibilidade de tentar novamente. | 200 autentica; 401 define anonymous; 5xx e rejeição de rede definem unavailable, sem redirecionar como sessão expirada. |
| G2.0-B | `RequireAuth` trata indisponibilidade como redirecionamento para login, pois só conhece loading/authenticated/anonymous. | Tratar o estado unavailable com uma tela/aviso de indisponibilidade e ação de repetir `refresh()`; não liberar conteúdo protegido nem declarar logout. | Rota protegida com API indisponível permanece protegida e oferece nova tentativa; após recuperação, usuário autenticado acessa a rota. |
| G2.0-C | Após `POST /auth/login` 204, `LoginPage` chama `refresh()`; o tratamento atual pode converter erro de rede/5xx em `null` e navegar mesmo sem confirmar o usuário. | Separar falha de login de falha ao confirmar a sessão. Após login 204, se `/auth/me` falhar transitoriamente, manter a tela em estado de verificação/indisponibilidade, informar que a autenticação foi aceita mas não pôde ser confirmada e permitir nova consulta; não exibir mensagem falsa de credenciais inválidas nem navegar para rota protegida sem identidade confirmada. | Login 204 + /me 200; login 204 + /me 401; login 204 + /me 5xx; login 204 + falha de rede. |
| G2.0-D | Chamadas de serviços após a inicialização podem receber 401 sem atualizar globalmente o SessionProvider. | Adicionar mecanismo central e desacoplado de notificação de sessão expirada no cliente HTTP, registrado pelo Provider. A notificação deve ser restrita ao erro de sessão `UNAUTHORIZED` do Problem Details; não converter todo HTTP 401 em logout, pois endpoints de reautenticação podem usar 401 para senha inválida (`INVALID_CREDENTIALS`). Evitar loop/notificação recursiva durante `GET /auth/me` e durante o próprio logout. | 401/`UNAUTHORIZED` em serviço protegido limpa sessão e redireciona; 401/`INVALID_CREDENTIALS` em operação sensível não encerra sessão; chamadas públicas e login inválido não provocam transição indevida. |
| G2.0-E | `logout()` limpa a sessão local em `finally`, mesmo quando a chamada de logout falha. A UI não apresenta tratamento controlado da falha. | Só limpar estado local após confirmação 204 do Backend ou após confirmação posterior de que a sessão realmente deixou de existir. Em falha de rede/5xx, preservar estado como não resolvido/autenticado, apresentar erro e permitir tentar novamente ou verificar sessão. Não afirmar que o logout foi concluído quando não houve confirmação. | Logout 204 limpa sessão; logout 403/5xx/rede não declara sucesso nem limpa silenciosamente; sessão já expirada 401/`UNAUTHORIZED` converge para anonymous. |
| G2.0-F | `Content-Disposition` não está em `Access-Control-Expose-Headers`, impedindo leitura do nome do CSV no modo Vite cross-origin. | Incluir `Content-Disposition` em `CorsConfiguration.exposedHeaders`, mantendo origens explícitas e credenciais; não alterar CORS para wildcard. | Preflight/CORS com credenciais e leitura JS do header em exportação; confirmar também download same-origin no Compose. |
| G2.0-G | A emissão do cookie CSRF em `GET /auth/me` anônimo é sugerida pelo filtro global, mas ainda não foi comprovada no navegador/HTTP. | Manter a orientação documental atual até teste real. Executar teste HTTP/browser que observe `Set-Cookie: XSRF-TOKEN` na resposta 401 e validar o POST subsequente com cookie/header. Se não funcionar, usar GET público documentado como bootstrap e só então ajustar o fluxo/documentação. | GET /auth/me anônimo; inspeção do Set-Cookie; POST público com par CSRF válido e inválido. |

### 12.3 Decisões de implementação e limites

1. Preservar sessão stateful, `JSESSIONID`, CSRF double-submit e os nomes de cookie/header atuais. Não introduzir JWT, Bearer Token, biblioteca de estado ou cliente HTTP substituto.
2. A sincronização global deve distinguir `UNAUTHORIZED` de `INVALID_CREDENTIALS` usando o código estável do Problem Details. Não usar apenas o status numérico 401 como sinal de sessão expirada.
3. O estado de indisponibilidade não deve conceder acesso a rotas protegidas nem ser convertido automaticamente em sessão anônima.
4. O logout deve refletir confirmação do Backend; falha de comunicação não pode ser apresentada como logout concluído.
5. CORS deve continuar limitado a origens explícitas e `allowCredentials=true`; somente acrescentar o header necessário `Content-Disposition` à lista exposta.
6. Não alterar contrato OpenAPI, endpoints ou regras do Backend para resolver problemas que são de estado do Frontend/CORS.
7. A confirmação do bootstrap CSRF continua dependendo de teste real. Não afirmar que o cookie é emitido em uma resposta 401 antes da evidência.
8. As alterações devem incluir testes unitários/componentes de sessão e testes de integração HTTP/browser para CORS, cookies e CSRF. Os testes reais contra o Supabase compartilhado permanecem bloqueados até aprovação específica da massa de dados e dos cenários.

### 12.4 Arquivos previstos para a implementação

**Frontend**
- `frontend/src/app/providers/SessionProvider.tsx`
- `frontend/src/app/providers/sessionContext.ts`
- `frontend/src/app/guards/RequireAuth.tsx`
- `frontend/src/app/guards/RequireAnonymous.tsx` (somente se a nova semântica de estado exigir ajuste)
- `frontend/src/pages/auth/LoginPage.tsx`
- `frontend/src/app/layouts/AppLayout.tsx`
- `frontend/src/services/api/client.ts`
- testes correspondentes do Provider, guards, login, logout e cliente HTTP.

**Backend**
- `backend/src/main/java/br/com/compasso/application/security/SecurityConfig.java` (somente exposição CORS de `Content-Disposition`).
- testes de configuração CORS e, quando possível sem acessar dados compartilhados, testes HTTP de CSRF/bootstrap.

Não alterar arquivos de outras funcionalidades nesta correção G2.0.

### 12.5 Critérios de conclusão desta correção

- [ ] Estado de sessão diferencia authenticated, anonymous, loading e unavailable.
- [ ] 401/`UNAUTHORIZED` em chamada protegida sincroniza o Provider globalmente.
- [ ] 401/`INVALID_CREDENTIALS` não derruba sessão válida.
- [ ] Falhas de rede e 5xx não provocam redirecionamento falso para login.
- [ ] Login aceito seguido de indisponibilidade de `/auth/me` não é reportado como credencial inválida.
- [ ] Logout só é declarado concluído após confirmação ou verificação equivalente.
- [ ] `Content-Disposition` é legível em chamadas cross-origin com credenciais.
- [ ] Testes unitários/componentes e checks existentes passam; nenhuma fixture de mocks é removida.
- [ ] Bootstrap CSRF é confirmado por evidência HTTP/browser antes de alterar documentação.
- [ ] Nenhuma chamada real ao Supabase, operação destrutiva, deploy, PR ou merge ocorre sem autorização específica.

### 12.6 Correção complementar — classificação estrita de sessão expirada

**Data:** 28/11/2026.
**Base revisada:** `d1c489c60b88455da82bac1f258e50cf661ef94c` (`fix/gate-2-g2-0-session-communication`).

#### Problema encontrado na revisão

1. `SessionProvider.isUnauthorized()` tratava como sessão inválida qualquer 401 sem Problem Details ou com `problem.code` ausente, além de `UNAUTHORIZED`. Isso podia classificar indevidamente como sessão expirada respostas 401 ambíguas.
2. `isSessionExpiredNotificationTarget()` no cliente HTTP excluía genericamente caminhos contendo `/publico/`, `exportacao`, `anonimizacao` e `encerramento`, impedindo notificação global legítima de `401 UNAUTHORIZED` nesses endpoints.

#### Regra estrita aplicada

- Sessão considerada comprovadamente inválida somente quando **HTTP 401 e `problem.code === "UNAUTHORIZED"`**.
- 401 sem Problem Details, 401 com `problem.code` ausente, 401 com `INVALID_CREDENTIALS`, 401 com qualquer outro código, 403, 429, 5xx e falhas de rede **não** limpam usuário nem transitam para `anonymous`.
- Para falhas de verificação de sessão no `refresh()`, o estado permanece/torna `unavailable`.
- A regra foi aplicada no `refresh()` e no `logout()` do `SessionProvider`.

#### Notificação global

- Removidas as exclusões genéricas por `/publico/`, `exportacao`, `anonimizacao` e `encerramento`.
- Exceções específicas mantidas apenas para `/auth/me`, `/auth/login` e `/auth/logout`, além de `skipSessionExpiredHandling` quando explicitamente solicitado.
- Notificação global continua condicionada a: HTTP 401 + `problem.code === "UNAUTHORIZED"` + endpoint não excluído pelas exceções específicas.

#### Testes adicionados

Arquivo: `frontend/tests/session-g2-0.test.tsx`.

Cobertura adicionada:
- 401 + `UNAUTHORIZED` em endpoint autenticado: notificação global e transição para `anonymous`.
- 401 + `INVALID_CREDENTIALS`: sem notificação e sem limpar sessão.
- 401 sem Problem Details: sem notificação e sem limpar sessão.
- 401 com código ausente: sem notificação e sem limpar sessão.
- 401 em `/publico/indicadores` + `UNAUTHORIZED`: notificação global.
- 401 em `/publico/perfil` + `UNAUTHORIZED`: notificação global.
- 401 em endpoint de exportação + `UNAUTHORIZED`: notificação global.
- 401 em endpoint de encerramento + `UNAUTHORIZED`: notificação global.
- Logout com 401 + `UNAUTHORIZED`: limpa estado local e converge para anônimo.
- Logout com 401 sem código reconhecido: preserva estado local e apresenta erro.
- Logout com 401 `INVALID_CREDENTIALS`: preserva estado local e apresenta erro.
- Logout com 403, 5xx ou falha de rede: preserva estado local e permite nova tentativa.
- Refresh com 401 sem Problem Details/código ausente/`INVALID_CREDENTIALS`: permanece `unavailable`.
- Notificações repetidas: cobertura de chamadas sequenciais respeitando o mecanismo atual.

Ajustes de contrato em testes preexistentes: `frontend/tests/guards.test.tsx`, `frontend/tests/auth-pages.test.tsx` e `frontend/tests/agenda-route.contract.test.tsx` passaram a representar `/auth/me` 401 anônimo como Problem Details `UNAUTHORIZED`, alinhando os mocks ao contrato.

#### Correção complementar R1–R3 (revisão do commit b01217f)

**Base revisada:** `b01217f11d70e5826db84dfe0a0ab2fae681cd7e`.

- **R1 — preservar usuário durante verificação inconclusiva:** `SessionProvider.refresh()` não limpa mais `user` quando a falha não é `401 + UNAUTHORIZED`. Em 401 sem Problem Details, 401 sem `code`, 401 com `INVALID_CREDENTIALS`/outro código, 403, 429, 5xx ou falha de rede, o contexto preserva o usuário, define `unavailable` e expõe erro. `RequireAuth` continua bloqueando rotas protegidas enquanto `unavailable`. Retry com 200 recupera `authenticated`; retry com `UNAUTHORIZED` limpa usuário e vai para `anonymous`.
- **R2 — concorrência/notificação por listener:** testes refinados para comprovar concorrência real com barreira (duas requisições chegam ao `fetch` antes da liberação das respostas), ambas rejeitando com 401 e produzindo exatamente 2 notificações. O cenário de operação iniciada pelo listener foi modelado como operação assíncrona: a requisição secundária é aguardada explicitamente, rejeita com 401 e gera exatamente a 2ª notificação após a notificação original; não há espera temporal arbitrária. Recursão síncrona real não é exercitável pela API pública porque `sendApiRequest` aguarda `fetch` antes de notificar; essa limitação permanece registrada.
- **R3 — recuperação de logout:** cenário completo coberto: 403, 500, falha de rede e, na quarta tentativa, 204; após falhas o estado/página protegida permanecem preservados com erro e retry; após 204 a sessão local é limpa e navega para login.

#### Testes adicionados/ajustados (R1–R3)

Arquivo: `frontend/tests/session-g2-0.test.tsx`.

- Preservação de usuário em `unavailable` com 5xx, falha de rede e 401 sem Problem Details; verificação pelo contexto (`session-probe`) e pela UI bloqueada.
- Recuperação por retry para `authenticated` e confirmação de que `401 UNAUTHORIZED` limpa usuário.
- Concorrência real: barreira garante 2 chamadas em `fetch` antes da liberação; as 2 requisições rejeitam com 401 e `listener` é chamado exatamente 2 vezes.
- Operação assíncrona iniciada por listener: requisição secundária capturada e aguardada explicitamente; rejeita com 401 e resulta em exatamente 2 notificações no total. Limitação: recursão síncrona não comprovada via API pública (notificação secundária ocorre após a conclusão da notificação original, dado o `await fetch`).
- Logout com recuperação final até 204.

#### Resultado das validações

Revalidação após refinamento R2 (base `47e87d802184bc584b6cbcd20e04387ecdd107b1`):

- `npx vitest run tests/session-g2-0.test.tsx`: **1 arquivo, 21 testes passaram** (exit 0).
- `npm run test:run` (frontend): **29 arquivos, 254 testes passaram** (exit 0).
- `npm run typecheck`: sucesso (exit 0).
- `npm run lint`: 0 erros, 2 warnings preexistentes (exit 0).
- `npm run build`: sucesso (exit 0).

#### Pendências restantes

- Registro histórico (etapa G2.0): validação HTTP/browser real de CORS, cookies e bootstrap CSRF permanecia pendente naquele momento; homologação integrada real contra Supabase não executada naquele momento. **Estado vigente:** ver Estado consolidado final de 30/11/2026 (G2.0–G2.7 concluídos; PR #81 integrada à `main` em 30/11/2026 pelo merge commit `331d502d77d7edbb09d8163d3d0a23c91acdd6ab`).

### 12.7 G2.1 — Identidade, professor e aceite legal (implementação inicial)

**Data:** 28/11/2026.
**Branch:** `feat/gate-2-g2-1-identity-legal` (a partir de `origin/docs/gate-2-frontend-backend-integration-plan`, `c2bbd71282929939779846eb0362ea702f44a295`).
**Escopo:** conexão frontend↔contrato/backend real para fluxos G2.1, com testes unitários/componentes mockados. Sem homologação HTTP integrada Vite↔Backend, sem Supabase real.

#### O que foi conectado

- **Cadastro** (`POST /auth/register`, 202): validação local alinhada ao contrato (CNPJ alfanumérico `^[0-9A-Z]{12}[0-9]{2}$`, senha 8-72 bytes UTF-8 com letra e dígito, campos obrigatórios). Resposta genérica preservada; 429 com `Retry-After` (segundos ou HTTP-date) exibido quando disponível.
- **Verificação de e-mail** (`POST /auth/verify-email`, 204): submissão manual/automática com guarda contra reenvio concorrente por estado `verifying`; tratamento claro para 409 token inválido/expirado/usado e 400.
- **Reenvio de verificação** (`POST /auth/verification/resend`, 202): resposta genérica preservada; 429 com `Retry-After`.
- **Recuperação de senha** (`POST /auth/password-recovery`, 202): resposta genérica; 429 com `Retry-After`.
- **Redefinição de senha** (`POST /auth/password-recovery/confirm`, 204): validação local de política alinhada ao backend; 409 token inválido/expirado/usado; 400 com erros de campo quando fornecidos.
- **Login** (`POST /auth/login`): preservado comportamento G2.0; 403 mapeado por `problem.code` (`EMAIL_NOT_VERIFIED` vs `ACCOUNT_DISABLED`/outros), sem presumir todo 403 como verificação; 429 com `Retry-After`.
- **Professor** (`GET/PATCH /professor`): `PATCH` com `Content-Type: application/merge-patch+json`, enviando somente campos alterados; campos omitidos preservados; `nome/razaoSocial` não são apagados por `null`. 401 tratado estritamente por `UNAUTHORIZED` (não limpa sessão em 401 sem `UNAUTHORIZED`).
- **Aceite legal** (`POST /legal/acceptances`, 204): envia `termosVersao`/`politicaVersao` vigentes; só navega para destino original após 204 + `refresh()` confirmar `termosAceitos=true`; preserva `from` seguro; trata 401/403/404 (`LEGAL_VERSION_NOT_FOUND`).

#### Base de cliente HTTP

- `ApiError` agora expõe `headers: Headers | null` e `retryAfterSeconds: number | null`.
- `parseRetryAfterSeconds` aceita segundos ou HTTP-date; valor inválido resulta em fallback sem bloqueio global.
- Sem segundo mecanismo de erro; G2.0 `401 UNAUTHORIZED`/notificação de sessão preservado.

#### Diferenças/ajustes encontrados

- Frontend de cadastro validava CNPJ apenas numérico; ajustado para alfanumérico conforme OpenAPI/backend.
- Login tratava qualquer 403 como e-mail não verificado; ajustado para distinguir por `problem.code`.
- ProfilePage limpava sessão em qualquer 401; ajustado para limpar apenas `401 + UNAUTHORIZED`, preservando regra G2.0.
- `Retry-After` não era exposto pelo cliente; adicionado sem alterar contrato.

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
- `docs/development/GATE-2-INTEGRATION-RECORD.md`

#### Testes executados

- `npx vitest run tests/auth-pages.test.tsx tests/profile-account.test.tsx tests/legal-acceptance.test.tsx tests/session-g2-0.test.tsx` — **4 arquivos, 42 testes passaram** (exit 0).
- `npm run test:run` — **30 arquivos, 265 testes passaram** (exit 0). Uma execução anterior completa teve 1 timeout flaky em `tests/public-page.test.tsx` não relacionado; rerun isolado e rerun completo passaram.
- `npm run typecheck` — **exit 0**.
- `npm run lint` — **exit 0**, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `frontend/src/features/agenda/components/LessonCreatePanel.tsx` e `frontend/src/pages/professor/ProfilePage.tsx`).
- `npm run build` — **exit 0** (warning preexistente de chunk grande).

#### Limitações / pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)

- Sem homologação HTTP integrada real Vite↔Backend; sem cookies/CSRF/CORS reais no navegador contra backend rodando.
- Sem testes contra Supabase real; nenhuma operação real no Supabase.
- G2.2+ não implementados (alunos, planos, financeiro, agenda, página pública, analytics, exportação/encerramento).
- E2E/Playwright integrados não executados nesta etapa.
- Registro histórico da etapa: G2.1 não deveria ser declarada homologada ponta a ponta antes de G2.7 naquele momento. **Status vigente:** G2.7 concluída; ver Estado consolidado final de 30/11/2026.

#### Follow-up de revisão G2.1 (CORS / Retry-After / cobertura)

- **Inspeção CORS:** `backend/src/main/java/br/com/compasso/application/security/SecurityConfig.java` expunha `X-Request-Id, Content-Disposition` em `Access-Control-Expose-Headers`; `Retry-After` estava ausente. `backend/src/test/java/br/com/compasso/application/security/SecurityConfigCorsValidationTest.java` validava apenas os dois headers anteriores.
- **Correção Backend (mínima):** adicionado `Retry-After` a `setExposedHeaders`, preservando `X-Request-Id` e `Content-Disposition`, credenciais, origens explícitas, allowed headers/methods e política de segurança. Teste CORS atualizado para afirmar os três headers.
- **Headers expostos após alteração:** `X-Request-Id`, `Content-Disposition`, `Retry-After`.
- **Testes frontend adicionados:**
  - `frontend/tests/client-retry-after.test.ts`: `parseRetryAfterSeconds` com segundos inteiros, HTTP-date futura, HTTP-date passada (retorna 0, nunca negativo), ausente/vazio/inválido/numérico assinado; fallback de `getRateLimitMessage` quando `retryAfterSeconds` indisponível.
  - `frontend/tests/auth-pages.test.tsx`: login 429 com `Retry-After` válido (exibe espera e preserva formulário/estado), login 429 com `Retry-After` inválido/ausente (fallback, sem indicação de tempo, sem limpar sessão indevidamente).
- **Validações executadas:**
  - `frontend`: `npx vitest run tests/client-retry-after.test.ts tests/auth-pages.test.tsx` — **2 arquivos, 20 testes passaram** (exit 0).
  - `frontend`: `npm run test:run` — **31 arquivos, 272 testes passaram** (exit 0).
  - `frontend`: `npm run typecheck` — exit 0.
  - `frontend`: `npm run lint` — exit 0, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `LessonCreatePanel.tsx` e `ProfilePage.tsx`).
  - `frontend`: `npm run build` — exit 0, warning preexistente de chunk grande.
  - `backend`: `.\mvnw.cmd -Dtest=SecurityConfigCorsValidationTest test` — **1 classe, 5 testes, 0 falhas, 0 erros** (exit 0).
  - `backend`: `.\mvnw.cmd -Dtest="br.com.compasso.application.security.*Test" test` — **13 testes, 0 falhas, 6 erros, 2 classes passaram** (`SecurityConfigCorsValidationTest` 5/5, `SessionCookieSameSiteConfigurationBindingTest` 2/2). Os 6 erros foram em testes de integração dependentes de Docker/Testcontainers (`ActuatorSecurityApiTest`, `CookieSecurityAttributesApiTest`, `CookieSecurityAttributesSecureNoneApiTest`, `CookieSecurityAttributesSecureStrictApiTest`, `SecurityHeadersApiIntegrationTest`, `SecurityHeadersApiTest`) com `IllegalStateException: Could not find a valid Docker environment`; limitação de ambiente, não causada pela alteração CORS. Testes não substituídos por versões mais fracas.
- **Limitação (histórico no momento da etapa):** integração HTTP real Vite↔Backend e testes reais contra Supabase permaneciam pendentes para G2.7 naquele momento. **Status vigente:** ver Estado consolidado final de 30/11/2026.

### 12.8 G2.2 — Alunos e Planos (diagnóstico read-only, corrigido após revisão independente)

**Data:** 28/11/2026.
**Branch/worktree de auditoria:** `audit/gate-2-g2-2-diagnosis` em `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-2-diagnosis`.
**Base auditada:** `origin/docs/gate-2-frontend-backend-integration-plan` = `a3eec0f62901786cb21a81dfb41e34fc56fe887a` (PR #75). HEAD local da auditoria = mesmo SHA; `git status --short` limpo antes do diagnóstico.
**Escopo:** diagnóstico e planejamento apenas. Nenhum código funcional, contrato, SPEC, migration, teste real HTTP/Supabase, deploy, PR ou merge foi alterado.

#### Correção pós-revisão independente

A revisão independente apontou divergências entre o relatório inicial e o código efetivo no SHA auditado. A revalidação confirmou que **D1 e D2 não são divergências no SHA `a3eec0f`**: o código já está compatível com OpenAPI/backend nesses pontos. D3 foi reavaliada com base na informação disponível no contrato/backend/frontend; D4 foi reclassificada como limite de escopo.

#### Estado Git

| Item | Valor |
|---|---|
| Worktrees inspecionadas | `git worktree list`; auditoria em worktree dedicada `compasso-bootstrap-g2-2-diagnosis` |
| `git fetch origin` | executado; `origin/docs/gate-2-frontend-backend-integration-plan` confirmado em `a3eec0f` |
| Branch auditada | `audit/gate-2-g2-2-diagnosis` |
| Upstream | `origin/docs/gate-2-frontend-backend-integration-plan` |
| HEAD inicial/final | `a3eec0f62901786cb21a81dfb41e34fc56fe887a` / `a3eec0f62901786cb21a81dfb41e34fc56fe887a` |
| Working tree final | apenas `docs/development/GATE-2-INTEGRATION-RECORD.md` modificado (registro documental) |

#### Fontes e módulos inspecionados

- Contrato/SPEC: `docs/api/openapi.yaml`, `docs/specs/aluno.md`, `docs/specs/financeiro.md`.
- Frontend alunos: `frontend/src/features/alunos/services/alunosApi.ts`, `types/api.ts`, `hooks/useAlunos.ts`, `useAluno.ts`, `useAlunoHistorico.ts`, `useAlunoCobrancas.ts`, `usePlanosAluno.ts`, `pages/AlunosPage.tsx`, `AlunoCreatePage.tsx`, `AlunoDetailPage.tsx`, `components/AlunoForm.tsx`, `AlunoTable.tsx`, `AlunoHistoricoSection.tsx`, `AlunoCobrancasSection.tsx`, `AlunoPlanosSection.tsx`, `AlunoLifecycleSection.tsx`, `AlunoStatusBadge.tsx`, `utils/errors.ts`, `utils/aluno.ts`, rotas em `frontend/src/app/router.tsx`.
- Testes frontend inspecionados: `frontend/tests/alunos-api.test.ts`, `frontend/tests/alunos.test.tsx`, `frontend/tests/alunos-b2.test.tsx`, `frontend/tests/alunos-b3.test.tsx`.
- Backend aluno: `AlunoController.java`, `AlunoService.java`, `AlunoCreateRequest.java`, `AlunoPatchRequest.java`, `AlunoResponse.java`, `AlunoAnonimizacaoRequest.java`, `AlunoAnonimizacaoPreviaResponse.java`.
- Backend financeiro/planos: `FinanceiroController.java`, `FinanceiroService.java`, `PlanoCreateRequest.java`, `PlanoPatchRequest.java`, `PlanoResponse.java`.
- Testes backend inspecionados por evidência: `AlunoApiTest.java`, `AlunoOperacoesApiTest.java`, `FinanceiroApiTest.java` (casos de plano), referências em `FinanceiroRegrasIntegrationTest`, `AlunoInativacaoIntegrationTest`, `AgendaFinanceiroIntegrationTest`.

#### Resumo da arquitetura encontrada

- **Frontend:** feature `alunos` com páginas de lista/cadastro/ficha, hooks por recurso, camada `alunosApi.ts` usando `apiRequest/apiDownload`, DTOs tipados locais e componentes de histórico/cobranças/planos/ciclo de vida. Roteamento autenticado sob `/app/alunos`, `/app/alunos/novo`, `/app/alunos/:alunoId` (`router.tsx:67-69`).
- **Backend:** aluno em `br.com.compasso.aluno` com controller/service/use cases para inativação/anonimização; planos/cobranças em `br.com.compasso.financeiro` com `FinanceiroController` expondo `/alunos/{alunoId}/planos`, `/planos/{planoId}`, `/planos/{planoId}/encerramento` e `/cobrancas*`. Regras transversais de inativação coordenadas por application/use cases e serviço financeiro.
- **Contrato:** OpenAPI define alunos, inativação/reativação, exportação, anonimização, histórico de aulas, planos e cobranças. `merge-patch+json` para PATCHs de aluno/plano.

#### Revalidação solicitada (D1, D2, D3, D4)

| Item | Evidência | Conclusão |
|---|---|---|
| D1 — anonimização | `frontend/src/features/alunos/services/alunosApi.ts:131-135` envia `{ senha, confirmar: true }`. `openapi.yaml:591-594` exige `senha` e `confirmar` (`confirmar: boolean, const: true`). `backend/src/main/java/br/com/compasso/aluno/dto/AlunoAnonimizacaoRequest.java:11-12` exige `boolean confirmar` com `@AssertTrue`. `frontend/tests/alunos-api.test.ts:119-130` afirma body `{ senha: 'senha-segura', confirmar: true }`. Busca textual no worktree não encontrou `confirmarIrreversibilidade` no fluxo de `alunosApi.ts`. | **Divergência não confirmada no SHA auditado.** O relatório anterior estava incorreto neste ponto. |
| D2 — cobranças do aluno | `alunosApi.ts:96-102` monta `page,size,alunoId` e chama `GET /cobrancas${query}`. `openapi.yaml:910-930` define `GET /cobrancas` com `mes,status,alunoId,page,size,sort`. `FinanceiroController.java:99-108` aceita `alunoId` e paginação. `useAlunoCobrancas.ts` consome `listCobrancasAluno`; `AlunoCobrancasSection.tsx` renderiza paginação read-only. `alunos-api.test.ts:74-76` afirma `/cobrancas?page=0&size=20&alunoId=a1`. | **Divergência não confirmada no SHA auditado.** O cliente já está alinhado ao contrato existente; não criar endpoint nem alterar backend. |
| D3 — imutabilidade de plano após primeira cobrança | `openapi.yaml:1448-1452` declara que todos os campos do patch ficam imutáveis após primeira cobrança, inclusive cancelada. `FinanceiroService.java:189` bloqueia atualização quando `cobrancaRepository.existsByPlanoId(plano.getId())` é verdadeiro. `PlanoResponse.java`/`PlanoApi` (`types/api.ts:64-73`) não expõem indicador de existência de cobrança. `FinanceiroApiTest` contém `patchDePlanoComCobrancaRetorna409`. `AlunoPlanosSection.tsx:158-176,232-247` permite editar plano ativo e trata erro da API. | **Não há informação contratual confiável no `PlanoApi` para pré-bloquear edição no frontend.** O 409 do backend é proteção funcional correta. Melhoria de UX prévia só seria segura com campo/endpoint contratual explícito. |
| D4 — cobranças na ficha | Escopo do Gate 2 inclui consulta de cobranças vinculadas ao aluno na ficha como dependência G2.2; baixa/cancelamento/resumo/exportação mensal ficam em G2.3. `AlunoCobrancasSection.tsx` é read-only. | **Reclassificado: limite de escopo, não divergência técnica.** |

#### Matriz funcional — Alunos

| Funcionalidade | Frontend | OpenAPI | Backend/testes | Classificação G2.2 |
|---|---|---|---|---|
| Listagem/paginação/busca por nome/filtro ativo | Implementado (`AlunosPage.tsx`, `useAlunos.ts`) | `GET /alunos` com `page,size,sort,nome,ativo` | `AlunoController.listar`, `AlunoApiTest` | Necessário no G2.2 (integrar) |
| Ficha/detalhe | Implementado (`AlunoDetailPage.tsx`, `useAluno.ts`) | `GET /alunos/{alunoId}` | `AlunoController.obter`, testes 404/isolamento | Necessário no G2.2 |
| Cadastro | Implementado (`AlunoCreatePage.tsx`, `AlunoForm.tsx`) | `POST /alunos` | `AlunoService.criar`, `AlunoApiTest` | Necessário no G2.2 |
| Edição parcial | Implementado (PATCH de campos alterados) | `PATCH /alunos/{alunoId}` merge-patch | `AlunoPatchRequest` com presença; `AlunoApiTest` | Necessário no G2.2 |
| Responsável legal <18 | Implementado | `responsavelLegal` create/patch; SPEC RN16 | `AlunoService.validarResponsavelLegal`, `AlunoApiTest` | Necessário no G2.2 |
| Histórico de aulas | Implementado read-only | `GET /alunos/{alunoId}/historico-aulas` | controller/serviço aluno | Necessário no G2.2 (dependência Agenda read-only) |
| Cobranças do aluno na ficha | Implementado read-only | `GET /cobrancas?alunoId=...` | `FinanceiroController.listarCobrancas` | Necessário no G2.2 (consulta read-only; ações G2.3 excluídas) |
| Prévia inativação / inativar | Implementado | `GET/POST /alunos/{alunoId}/inativacao*` | use case/controller; integração de inativação | Necessário no G2.2 |
| Reativação | Implementado | `POST /alunos/{alunoId}/reativacao` | `AlunoOperacoesApiTest` | Necessário no G2.2 |
| Exportação individual CSV | Implementado | `POST /alunos/{alunoId}/exportacao` `{senha}` | `AlunoOperacoesApiTest` | Necessário no G2.2 |
| Prévia/anonimização | Implementado | `GET /anonimizacao/previa`, `POST /anonimizacao` `{senha,confirmar:true}` | `AlunoAnonimizacaoRequest`; `AlunoOperacoesApiTest` | Necessário no G2.2 (contrato compatível no SHA) |

#### Matriz funcional — Planos

| Funcionalidade | Frontend | OpenAPI | Backend/testes | Classificação G2.2 |
|---|---|---|---|---|
| Listar planos do aluno | Implementado | `GET /alunos/{alunoId}/planos` | `FinanceiroController.listarPlanos` | Necessário no G2.2 |
| Criar plano | Implementado, bloqueio UI aluno inativo | `POST /alunos/{alunoId}/planos` | `FinanceiroService.criar` | Necessário no G2.2 |
| Editar plano | Implementado, merge-patch | `PATCH /planos/{planoId}` | `FinanceiroService.atualizar`; `existsByPlanoId` bloqueia após primeira cobrança | Necessário no G2.2 |
| Encerrar plano | Implementado com confirmação | `POST /planos/{planoId}/encerramento` 204 | `FinanceiroService.encerrar`; testes futuro/passado/atual | Necessário no G2.2 |
| MENSAL/POR_AULA condicionais | Implementado | `PlanoCreate/Plano/Patch` | `validarConfiguracao` (`FinanceiroService.java:853-882`) | Necessário no G2.2 |
| Imutabilidade após primeira cobrança | 409 tratado; sem pré-bloqueio confiável | Imutável após primeira cobrança, inclusive cancelada | `existsByPlanoId` + teste 409 | **Melhoria de UX posterior / dependente de contrato**; proteção funcional existe |
| Aluno inativo não recebe plano | Implementado | SPEC/RN20 | validação no serviço | Necessário no G2.2 |

#### Matriz de compatibilidade Frontend × OpenAPI × Backend

| Fluxo | Frontend | OpenAPI | Backend | Status |
|---|---|---|---|---|
| `GET /alunos` | `alunosApi.ts:28-36` | `page,size,sort,nome,ativo` | `AlunoController.listar` | Compatível |
| `POST/PATCH/GET /alunos*` | `alunosApi.ts:38-56` | `AlunoCreate/Aluno/AlunoPatch` | DTOs com presença merge-patch | Compatível |
| `GET /alunos/{id}/historico-aulas` | `alunosApi.ts:57-65` | paginado | controller aluno | Compatível |
| `GET /cobrancas?alunoId=` (ficha) | `alunosApi.ts:96-102` | `openapi.yaml:910-930` | `FinanceiroController.java:99-108` | Compatível |
| `POST /alunos/{id}/exportacao` | `alunosApi.ts:120-125` | `{senha}` | exportação CSV | Compatível |
| `POST /alunos/{id}/anonimizacao` | `alunosApi.ts:131-135` envia `confirmar:true` | `openapi.yaml:591-594` | `AlunoAnonimizacaoRequest.java:11-12` | Compatível |
| Inativação/reativação | `alunosApi.ts:104-118` | paths compatíveis | controllers/use cases | Compatível |
| Planos CRUD/encerramento | `alunosApi.ts:67-94` | `/alunos/{id}/planos`, `/planos/{id}`, `/encerramento` | `FinanceiroController` | Compatível |

#### Divergências confirmadas, melhorias e limites

| ID | Classificação | Achado | Evidência | Ação |
|---|---|---|---|---|
| D3 | **Melhoria de UX posterior / dependência contratual** | UI permite abrir edição de plano ativo, mas backend pode rejeitar com 409 após primeira cobrança (inclusive cancelada). Não há campo confiável em `PlanoApi` para pré-bloqueio. | `openapi.yaml:1448-1452`; `FinanceiroService.java:189`; `PlanoResponse.java`; `frontend/src/features/alunos/types/api.ts:64-73`; `AlunoPlanosSection.tsx:232-247` | Manter 409 como proteção funcional. Só pré-bloquear/desabilitar com informação contratual confiável (campo/endpoint), decisão futura. |
| D4 | **Limite de escopo** | Cobranças na ficha do aluno são read-only em G2.2; baixa, cancelamento, resumo mensal, listagem operacional e exportação financeira ficam em G2.3. | `AlunoCobrancasSection.tsx`; escopo Gate 2 | Não antecipar G2.3. |
| D5 | **Melhoria posterior** | Regex de e-mail no frontend é mais simples que validação backend. | `AlunoForm.tsx:90-94`; `AlunoCreateRequest.java:26-28` | Backend permanece autoritativo. |

#### Pontos compatíveis confirmados

- Anonimização: body já usa `confirmar: true` no SHA auditado.
- Cobranças da ficha: cliente já usa `GET /cobrancas?alunoId=...`, compatível com OpenAPI/backend.
- Merge-patch aluno/plano: usado com `application/merge-patch+json`.
- Rotas, paginação e fluxos sensíveis de aluno/plano possuem cobertura de testes mockados/frontend e testes backend relevantes por evidência.

#### Avaliação dos testes existentes

- **Frontend (Vitest, mockados):** `alunos-api.test.ts` cobre contratos de serviço, incluindo anonimização com `confirmar:true` e cobranças por `/cobrancas?alunoId=`; `alunos.test.tsx`, `alunos-b2.test.tsx`, `alunos-b3.test.tsx` cobrem UI, isolamento A→B, StrictMode, histórico/cobranças/planos e ciclo de vida. Limitação: sem integração HTTP real/Supabase/E2E integrado.
- **Backend (JUnit, majoritariamente Testcontainers):** `AlunoApiTest` (14 testes) cobre CRUD/validação/merge-patch/isolamento; `AlunoOperacoesApiTest` (7 testes) cobre reativação/exportação/anonimização/415; `FinanceiroApiTest` inclui casos de plano (criação, duplicidade, por aula, config inválida, patch, 409 após cobrança, encerramento futuro/passado/atual, 404 cross-tenant). Não executados nesta auditoria.

#### Riscos e dependências

- **Operações sensíveis:** inativação, reativação, exportação e anonimização exigem validação integrada real em G2.7; não executar contra dados reais.
- **Imutabilidade de plano:** backend protege com 409; UX pode ser melhorada só com informação contratual confiável.
- **Dependências:** histórico de aulas depende de leitura de agenda; cobranças da ficha dependem de financeiro read-only. Não antecipar G2.3/G2.4.

#### Escopo recomendado para G2.2

- Integrar alunos/planos ao backend real conforme contratos compatíveis já identificados.
- Tratar 400/401/403/404/409/429/rede com padrões G2.0; preservar sessão em falhas inconclusivas.
- Validar fluxos sensíveis (exportação, inativação, reativação, anonimização) com confirmações e estados busy.
- Manter cobrança da ficha como consulta read-only; excluir ações G2.3.
- Registrar qualquer necessidade de campo contratual para UX de imutabilidade de plano como decisão futura, sem inventar heurística.

#### Itens explicitamente excluídos

- G2.3 (baixa, cancelamento, resumo mensal, exportação mensal, listagem operacional).
- G2.4, G2.5, G2.6.
- Migrations/Supabase real, integração HTTP real, deploy, PR, merge.

#### Implementação G2.2 (incremental)

**Data:** 28/11/2026.
**Branch:** `feat/gate-2-g2-2-students-plans` (baseada em `origin/docs/gate-2-frontend-backend-integration-plan` já atualizada com a correção documental 12.8, HEAD base documental `a3eec0f62901786cb21a81dfb41e34fc56fe887a` + commit documental `02166ff`).
**Escopo:** implementar apenas lacunas comprovadas do G2.2, preservando fluxos compatíveis já existentes.

##### Lacunas comprovadas antes da implementação

- **Nenhuma divergência contratual confirmada** no SHA auditado (D1/D2 revalidadas como compatíveis).
- **Inconsistência pós-mutação não comprovada (revisão corretiva):** em `AlunoDetailPage.tsx`, as seções `historico/cobrancas/planos` são renderizadas condicionalmente apenas quando a aba correspondente está ativa; `AlunoLifecycleSection` está na aba `dados`. Durante inativação/reativação/anonimização, as seções dependentes não estão montadas. Ao trocar de aba, os componentes são montados e os hooks (`useAlunoHistorico`, `useAlunoCobrancas`, `usePlanosAluno`) executam consulta no `useEffect` de montagem. Portanto, o `refreshKey` adicionado no commit `e7aa3d1` era redundante.

##### Alterações realizadas

- **Revisão corretiva (atual):** removida a lógica redundante de `contentRefreshKey`/`handleAlunoChanged`/`refreshKey` de `AlunoDetailPage.tsx`, hooks e seções de histórico/cobranças/planos, restaurando as assinaturas anteriores desses componentes/hooks. `AlunoLifecycleSection` volta a receber `onRefresh={refetch}` do aluno.
- **Nenhuma alteração funcional adicional necessária no G2.2** foi identificada após inspeção objetiva dos fluxos de alunos/planos.

##### Funcionalidades verificadas e preservadas

- Contratos/serviços G2.2 compatíveis: `alunosApi.ts` (anonimização `{senha, confirmar:true}`; cobranças da ficha via `GET /cobrancas?alunoId=...`; merge-patch aluno/plano; exportação; inativação/reativação/prévias).
- Fluxos de listagem/paginação/busca/filtro, cadastro, edição parcial, responsável legal <18, detalhe/ficha, histórico read-only, cobranças read-only na ficha, planos (MENSAL/POR_AULA, condicionais, encerramento, 409 tratado), inativação/reativação/exportação/anonimização.
- Exportação CSV é operação de leitura/download; não foi tratada como mutação de dados do aluno e não dispara invalidação de seções dependentes.
- Tratamento G2.0/G2.1 preservado: sessão/CSRF/cookies/401 UNAUTHORIZED vs outros 401/unavailable/Retry-After/Content-Disposition, sem enfraquecimento.

##### Testes e validações (após revisão corretiva)

- `npx vitest run tests/alunos-api.test.ts tests/alunos.test.tsx tests/alunos-b2.test.tsx tests/alunos-b3.test.tsx` — **4 arquivos, 49 testes passaram** (exit 0).
- `npm run test:run` — **31 arquivos, 272 testes passaram**. Resumo Vitest verde; wrapper PowerShell retornou exit code 1 por `NativeCommandError` em stderr do jsdom (`Not implemented: navigation to another Document`), não por falha de teste.
- `npm run typecheck` — **exit 0**.
- `npm run lint` — **exit 0**, 0 erros, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `frontend/src/features/agenda/components/LessonCreatePanel.tsx` e `frontend/src/pages/professor/ProfilePage.tsx`).
- `npm run build` — **exit 0** (build concluído); warning preexistente de chunk grande (>500kB).

##### Limitações e pendências

- Sem integração HTTP real Vite↔Backend; sem validação contra Supabase real; sem mutações reais.
- D3 permanece: imutabilidade de plano após primeira cobrança (inclusive cancelada) é protegida por 409 no backend; não há campo contratual confiável para pré-bloqueio em UX.
- D4 permanece como limite de escopo: G2.3 não implementado (baixa/cancelamento/resumo/exportação mensal/listagem operacional).
- Homologação ponta a ponta reservada para G2.7 naquele momento (registro histórico). **Status vigente:** G2.7 concluída; ver Estado consolidado final de 30/11/2026.

#### Confirmação de limites

- Nenhum contrato OpenAPI, SPEC, backend, migration, deploy, PR ou merge foi alterado.
- Nenhum teste real HTTP/Supabase foi executado; nenhum dado real foi criado/alterado/exportado/anonimizado.
- Diagnóstico e implementação registrados no documento temporário existente, sem documento paralelo.

### 12.9 G2.3 — Financeiro (diagnóstico read-only)

**Data:** 28/11/2026.
**Worktree de auditoria:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis`.
**Branch:** `audit/gate-2-g2-3-finance-diagnosis` (tracking `origin/docs/gate-2-frontend-backend-integration-plan`).
**SHA auditado:** `e646d693f44a79864b80e92918c5bbf09d244a55` (merge PR #76 em `docs/gate-2-frontend-backend-integration-plan`, confirmado em `origin`).
**Estado Git inicial/final:** `git fetch origin` executado; `git status --short` limpo no início e no final, exceto este registro documental em `docs/development/GATE-2-INTEGRATION-RECORD.md`. Nenhum código, contrato, SPEC, migration, configuração, teste real, deploy, PR, merge ou push foi realizado.

#### Fontes e arquivos inspecionados

- **Contrato/SPEC:** `docs/api/openapi.yaml` (paths `/cobrancas`, `/cobrancas/resumo`, `/cobrancas/{cobrancaId}`, `/cobrancas/{cobrancaId}/baixa`, `/cobrancas/{cobrancaId}/cancelamento`, `/cobrancas/exportacao`; schemas `StatusCobranca`, `Cobranca`, `CobrancaResumoMensal*`), `docs/specs/financeiro.md`.
- **Frontend financeiro:** `frontend/src/features/financeiro/index.ts`, `pages/FinanceiroPage.tsx`, `services/financeiroApi.ts`, `hooks/useCobrancas.ts`, `hooks/useCobrancaResumo.ts`, `types/api.ts`, `types/index.ts`, `utils/errors.ts`, `utils/format.ts`.
- **Frontend compartilhado:** `frontend/src/services/api/client.ts`, `frontend/src/services/api/index.ts`, `frontend/src/utils/download.ts`, `frontend/src/types/api.ts`.
- **Backend financeiro:** `controller/FinanceiroController.java`, `service/FinanceiroService.java`, `repository/CobrancaRepository.java`, `entity/Cobranca.java`, `entity/CobrancaStatus.java`, `dto/CobrancaResponse.java`, `dto/CobrancaResumoMensalResponse.java`, `dto/CobrancaBaixaRequest.java`, `dto/CobrancaExportacaoRequest.java`, `dto/CobrancaCsv.java`, `dto/CobrancaExportacaoDados.java`.
- **CORS/segurança:** `backend/src/main/java/br/com/compasso/application/security/SecurityConfig.java` (exposed headers).
- **Testes:** `frontend/tests/financeiro-api.test.ts`, `frontend/tests/financeiro-b4.test.tsx`; `backend/src/test/java/br/com/compasso/financeiro/FinanceiroApiTest.java`, `FinanceiroResumoApiTest.java`, `FinanceiroRegrasIntegrationTest.java`, referências em `AgendaFinanceiroIntegrationTest.java` e `EncerrarContaConcorrenciaAgendaFinanceiroIntegrationTest.java`.

#### Arquitetura financeira encontrada

- **Frontend:** feature `financeiro` com página única `FinanceiroPage` (resumo mensal, filtros, tabela paginada, diálogos de baixa/cancelamento, exportação CSV). Hooks `useCobrancas`/`useCobrancaResumo` fazem fetch com `apiRequest`, controlam loading/refreshing/erro/stale data e expõem `refetch`. `financeiroApi.ts` usa `apiRequest`/`apiDownload` do cliente central; exportação delega download ao `triggerDownload`. Erros exibidos via `getApiErrorMessage`/`getApiFieldErrors`.
- **Backend:** `FinanceiroController` expõe endpoints sob `/api/v1/cobrancas*`, valida `mes`/`sort`, aplica allowlist de sort (`id,vencimentoEm,periodoInicio,periodoFim,valor,status`), direção `asc|desc`, desempate por `id` quando ausente. `FinanceiroService` resolve professor pela sessão, aplica escopo por `professorId`, usa `Specification` para filtros, calcula resumo por queries agregadas (`somarRecebidoPorMes`, `resumirDistribuicaoVencimentoPorMes`, `contarEmAtrasoAtuais`), executa baixa/cancelamento com locks pessimistas e ordem de bloqueio conta→plano→aula→cobrança, exporta CSV com senha confirmada, BOM UTF-8, CRLF, escape RFC 4180 e neutralização de fórmula.
- **Contrato:** OpenAPI descreve paginação `page/size/sort`, filtro `mes` YYYY-MM America/Sao_Paulo, `status` enum, `alunoId` UUID, resumo com `totalRecebido`, `distribuicaoVencimento` por vencimento/situação atual (exclui CANCELADO) e `quantidadeCobrancasEmAtraso` global; baixa recebe `recebidoEm` + `formaPagamento?`; cancelamento sem body e 204; exportação exige `mes`+`senha`, retorna `text/csv`, 200/400/401/403/429.

#### Matriz comparativa Frontend × OpenAPI × Backend

| Aspecto | Frontend | OpenAPI | Backend/Testes | Conclusão |
|---|---|---|---|---|
| Listagem `GET /cobrancas` | `financeiroApi.listCobrancas` envia `mes,status,alunoId,page,size,sort`; `FinanceiroPage` usa filtros mes/status/alunoId e paginação, sem controle de sort UI. | Query `mes,status,alunoId,page,size,sort`; sort permitido `id,vencimentoEm,periodoInicio,periodoFim,valor,status`, padrão `id,asc`, desempate por id. | `FinanceiroController.listarCobrancas` valida sort allowlist/direção; `FinanceiroService.listarCobrancas` filtra por `professorId`, status, alunoId e vencimento no mês. `FinanceiroApiTest` cobre filtros, ordenação permitida/rejeitada, padrão/desempate, 404 inexistente/outro professor. | **Compatível com lacuna funcional comprovada de UI:** ordenação suportada por contrato/backend, mas UI não expõe controle de sort. |
| Resumo `GET /cobrancas/resumo` | `getCobrancaResumoMensal(mes)`; `useCobrancaResumo` refetch por mês/refreshKey; UI mostra total recebido, distribuição pago/pendente/em atraso e indicador global de atraso. | `mes` obrigatório YYYY-MM; campos `mes,totalRecebido,distribuicaoVencimento,quantidadeCobrancasEmAtraso`; atraso global sem recorte mensal; distribuição por vencimento no mês, exclui canceladas. | `resumirMes` usa `somarRecebidoPorMes` (PAGO por `dataPagamento` no mês), `resumirDistribuicaoVencimentoPorMes` (vencimento no mês, status<>cancelado, situação atual por hoje), `contarEmAtrasoAtuais` global. `FinanceiroResumoApiTest` cobre regras, zeros, timezone/clock, isolamento, mês sem pagamentos. | **Compatível.** |
| Baixa `POST /cobrancas/{id}/baixa` | Envia `recebidoEm`, `formaPagamento` (vazio→null). Diálogo com confirmação, busy, disabled, refetch lista+resumo em sucesso; erro 409/validação sem sucesso. | Body `recebidoEm` date obrigatório, `formaPagamento` string|null max 30. 200 com Cobranca; 400/401/403/404/409. | `baixar` exige conta ativa, lock plano/aula/cobrança, rejeita não-PENDENTE (409), rejeita `recebidoEm` futuro (400), grava baixa integral. Testes cobrem baixa OK, 409 já baixada, 404 outro professor, data futura, concorrência. | **Compatível.** |
| Cancelamento `POST /cobrancas/{id}/cancelamento` | POST sem body, confirmação, busy, refetch lista+resumo; 409 sem sucesso. | 204; 401/403/404/409. | `cancelar` exige conta ativa, locks, rejeita PAGO (409) e CANCELADO (409), cancela PENDENTE e salva. Testes cobrem 204, 409 pago/cancelado, 404 outro professor, concorrência baixa x cancelamento. | **Compatível.** |
| Exportação `POST /cobrancas/exportacao` | Envia `{mes, senha}`; usa `apiDownload`, lê `Content-Disposition`, `triggerDownload`; sucesso só após download; valida mês/senha localmente; trata 403/429/erros. | Body `mes` YYYY-MM, `senha` minLength 1. 200 `text/csv` binary; 400/401/403/429; header `Content-Disposition` documentado na resposta 200 nesta etapa. | `exportarCsv` confirma senha (`403 FORBIDDEN`), filtra pagas por mês (`buscarPagasPorMes` por `dataPagamento`), gera CSV BOM UTF-8, cabeçalho fixo, CRLF, escape RFC4180, neutralização fórmula, nome `cobrancas-{mes}.csv`. Controller retorna `Content-Disposition: attachment; filename*=UTF-8''...` e `Content-Type: text/csv;charset=UTF-8`. | **Compatível.** A lacuna documental identificada no diagnóstico foi corrigida na implementação G2.3; a leitura real no navegador permanece para G2.7. |
| Isolamento/erros/sessão | Usa cliente central com `credentials: include`, CSRF em métodos unsafe, tratamento `ApiError`/`Retry-After`/401 UNAUTHORIZED. | 401/403/404/409/429 problem+json; segurança de sessão/CSRF global. | Services filtram por `professorId`; outro professor recebe 404 em cobrança/ações. `SecurityConfig` expõe `X-Request-Id, Content-Disposition, Retry-After`. | **Compatível.** |

#### Matriz de funcionalidades

| Funcionalidade | Status | Evidência | Observação |
|---|---|---|---|
| Listagem de cobranças com filtros mes/status/alunoId | Compatível | `financeiroApi.ts:21-31`, `FinanceiroPage.tsx:353-382`, `FinanceiroController.java:99-108`, `FinanceiroService.java:262-339`, `FinanceiroApiTest` filtros/404/tenant. | Sem operação real executada. |
| Paginação | Compatível | `FinanceiroPage.tsx:527-529`, `PageResponse`/Pageable padrão, `FinanceiroApiTest` ordenação/padrão. | UI usa página/tamanho fixo 20. |
| Ordenação | Lacuna funcional comprovada (UI) | OpenAPI/Controller aceitam sort allowlist; `FinanceiroPage.tsx` não envia/expõe sort. | Backend já pronto; falta controle/UI se desejado. |
| Resumo mensal | Compatível | `useCobrancaResumo.ts`, `FinanceiroPage.tsx:261-305`, `FinanceiroService.java:280-313`, `FinanceiroResumoApiTest.java`. | Regras de recebimento/vencimento/atraso global cobertas por teste. |
| Baixa de cobrança | Compatível | `FinanceiroPage.tsx:430-442,147-182`, `FinanceiroService.java:351-389`, `FinanceiroRegrasIntegrationTest` data futura/concorência. | Idempotência por repetição retorna 409, não 200/204. |
| Cancelamento de cobrança | Compatível | `FinanceiroPage.tsx:445-456,184-214`, `FinanceiroService.java:392-427`, `FinanceiroApiTest` 204/409 pago/cancelado. | Repetição de cancelado retorna 409. |
| Exportação CSV mensal | Compatível | `FinanceiroPage.tsx:385-409,216-246`, `FinanceiroService.java:766-827`, `FinanceiroController.java:162-176`, `FinanceiroRegrasIntegrationTest` CSV/BOM/escaping/senha/isolamento. | Não confundir com exportação individual de aluno/conta. |
| Atualização após mutação | Compatível | `FinanceiroPage.tsx` chama `refetch()` e `refetchResumo()` após baixa/cancelamento sucesso. | Coberto por teste de UI mockado. |

#### Divergências comprovadas

- **G2.3-D1 — Ordenação não exposta na UI financeira (lacuna funcional comprovada, baixa/média severidade para G2.3).** O contrato e o backend suportam `sort` com allowlist e ordenação padrão (`openapi.yaml:914,929`; `FinanceiroController.java:47-69,102-107`; `FinanceiroApiTest` ordenação). O frontend lista/pagina/filtra, mas não possui controle de ordenação nem envia `sort` (`financeiroApi.ts:22-30`, `FinanceiroPage.tsx` sem estado/controle de sort). Impacto: usuário não consegue ordenar por vencimento/valor/status/período na UI, embora a capacidade exista no backend. Ação recomendada no G2.3: decidir se a ordenação entra no escopo mínimo; se entrar, adicionar controle acessível e testes; se não, registrar explicitamente como exclusão consciente.

#### Riscos e pontos que exigem validação

- **R1 — Validação HTTP real de download CSV no navegador (Risco que exige validação).** `apiDownload` lê `Content-Disposition` e o backend/CORS expõem o header; testes frontend são mockados. Confirmar em G2.7 com Vite↔Backend real que o navegador recebe filename e blob corretamente sob CORS/CSRF/sessão.
- **R2 — Semântica de repetição/idempotência em baixa/cancelamento (Risco que exige validação).** Repetições retornam 409 com mensagens de conflito (`FinanceiroService.java:378-379,418-423`; testes). Isso é seguro, mas UX e automações devem tratar 409 como estado já concluído/conflitante, não como sucesso silencioso.
- **R3 — Ordenação/parametros não usados pela UI (Limite de escopo/dependência de decisão).** `sort` e combinações possíveis existem no contrato; sem UI, não há cobertura E2E de uso real. Decidir escopo antes de implementar.
- **R4 — Resumo depende de relógio America/Sao_Paulo e dados reais (Risco que exige validação).** Backend usa `Clock` com zona SP; testes cobrem cenários. Validar em G2.7 com dados reais/supabase que a virada de dia/mês e timezone não geram percepção divergente.
- **R5 — Documentação OpenAPI do header de download (corrigido na implementação G2.3).** O diagnóstico identificou ausência de `Content-Disposition` na resposta 200; a implementação G2.3 adicionou a declaração ao OpenAPI, alinhando o contrato ao header já enviado pelo Backend. A validação do header/download no navegador continua pendente para G2.7.

#### Avaliação dos testes existentes

- **Frontend:** `tests/financeiro-api.test.ts` cobre montagem de query/paths/body para listagem, get, baixa, cancelamento, exportação e resumo. `tests/financeiro-b4.test.tsx` cobre filtros/paginação UI, baixa/cancelamento com 409, exportação com senha e sucesso somente após download, erros 403/429 de exportação, resumo, stale/error/retry e atualização após mutações. Limitação: mocks de `apiRequest/apiDownload`; sem navegador real, sem CORS real, sem download real via backend, sem sessão CSRF real.
- **Backend:** `FinanceiroApiTest` cobre listagem/filtros/sort/ordem padrão/desempate/404/tenant/baixa/cancelamento básicos. `FinanceiroResumoApiTest` cobre regras de cálculo, mês vazio, transição por clock, isolamento, vencimentos sem pagamentos, pendente no mês futuro. `FinanceiroRegrasIntegrationTest` cobre exportação CSV contrato (BOM, header, CRLF, escaping/formula, filtro por mês/recebimento, senha inválida 403, isolamento), baixa data futura, concorrência baixa/cancelamento e cenários financeiros relacionados. Não executados nesta auditoria; dependem de ambiente Maven/Docker conforme padrão do projeto.
- **Lacunas de teste para G2.7/G2.3:** E2E integrado Vite↔Backend para download CSV e headers; validação real de sessão/CSRF/Retry-After em 429; testes de ordenação UI caso sort seja exposto; testes de acessibilidade/foco nos diálogos sob integração real; confirmação de comportamento com Supabase existente sem mutações indevidas.

#### Escopo recomendado para implementação G2.3

- Integrar Financeiro ao backend real preservando contratos existentes: listagem/filtros/paginação, resumo mensal, baixa, cancelamento, exportação CSV.
- Manter tratamento centralizado de erros/sessão/CSRF/Retry-After/Content-Disposition já estabelecido em G2.0/G2.1.
- Preservar confirmações, estados busy e prevenção de duplo envio em baixa/cancelamento/exportação; manter atualização de lista+resumo após mutações.
- Decidir explicitamente sobre ordenação na UI: incluir controle acessível + testes, ou registrar exclusão consciente (recomendação: tratar como decisão de produto; tecnicamente backend já pronto).
- Não alterar regra de cálculo do resumo; usar backend como autoridade.

#### Itens explicitamente excluídos

- G2.4 Agenda e G2.6 privacidade/encerramento de conta.
- Alterações de backend, OpenAPI, SPEC, migrations, CORS/segurança, Docker/deploy.
- Execução de baixa/cancelamento/exportação reais contra Supabase/dados reais.
- Remoção de mocks/fixtures; integração HTTP real ficava para G2.7 naquele momento (registro histórico). **Status vigente:** G2.7 concluída; ver Estado consolidado final de 30/11/2026.
- Criação de outro projeto Supabase ou banco local/descartável.

#### Limitações do diagnóstico

- Diagnóstico baseado em inspeção estática de código, contrato, SPEC e testes existentes; **nenhum teste foi executado** nesta etapa.
- Não houve chamadas HTTP reais ao backend, nem conexão/operação real no Supabase.
- Registro histórico da etapa: não foi possível validar em navegador real o comportamento de download CSV, CORS preflight e headers expostos naquele momento; isso permanecia para G2.7. **Status vigente:** G2.7 concluída; ver Estado consolidado final de 30/11/2026.
- Alguns testes backend referenciados podem depender de Docker/Testcontainers; sua executabilidade não foi verificada aqui.

#### Implementação G2.3

**Data:** 28/11/2026.
**Branch:** `feat/gate-2-g2-3-finance` (baseada em `docs/gate-2-frontend-backend-integration-plan` atualizada, que contém G2.0 `c2bbd712`, G2.1 `a3eec0f6`, G2.2 `e646d693`).
**HEAD da branch documental base:** `e646d693f44a79864b80e92918c5bbf09d244a55`.
**Worktree:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis` (worktree atual, sem criação de nova worktree).

##### Escopo efetivamente implementado

- Verificação/inspeção do estado atual do módulo Financeiro no Frontend, contratos OpenAPI/SPEC, backend financeiro e testes existentes.
- Confirmação de que os fluxos G2.3 já estavam compatíveis e conectados pelo cliente HTTP centralizado (`apiRequest`/`apiDownload`, `credentials: include`, CSRF, tratamento de 401 UNAUTHORIZED/Retry-After/erros): listagem com filtros `mes/status/alunoId`, paginação, resumo mensal, baixa, cancelamento, atualização de lista+resumo após mutações e exportação CSV com confirmação de senha.
- Correção documental restrita no OpenAPI: inclusão do header `Content-Disposition` na resposta 200 de `POST /cobrancas/exportacao`, compatível com o comportamento já existente no backend (`ContentDisposition.attachment().filename(cobrancas-{mes}.csv, UTF-8)`) e com a leitura no frontend (`apiDownload`/`getFilenameFromContentDisposition`).
- Nenhuma alteração de regra financeira, backend, segurança/CORS, banco, migration, deploy ou redesign de UI.

##### Endpoints conectados (já presentes no código, verificados)

- `GET /cobrancas` — listagem com `mes,status,alunoId,page,size,sort` suportados pelo contrato; UI expõe filtros/paginação.
- `GET /cobrancas/resumo?mes=YYYY-MM` — resumo mensal.
- `GET /cobrancas/{cobrancaId}` — consulta por id (serviço disponível).
- `POST /cobrancas/{cobrancaId}/baixa` — baixa com `recebidoEm, formaPagamento`.
- `POST /cobrancas/{cobrancaId}/cancelamento` — cancelamento sem body.
- `POST /cobrancas/exportacao` — exportação CSV com `{mes, senha}`.

##### Arquivos alterados

- `docs/api/openapi.yaml` — adiciona `headers.Content-Disposition` na resposta 200 de `/cobrancas/exportacao`.
- `docs/development/GATE-2-INTEGRATION-RECORD.md` — registro de diagnóstico 12.9 e implementação G2.3.

##### Ajustes contratuais/documentais

- OpenAPI: resposta 200 de `POST /cobrancas/exportacao` agora declara `Content-Disposition` (anexo `cobrancas-YYYY-MM.csv`), alinhando documentação ao comportamento existente do backend e ao consumo do frontend. Sem alteração de comportamento.

##### Testes executados e resultados reais

Executados em `frontend/` (`npm ci` executado antes por ausência de `node_modules` na worktree; `node_modules` já presente nas reexecuções de follow-up).

- `npx vitest run tests/financeiro-api.test.ts tests/financeiro-b4.test.tsx` — **2 arquivos, 26 testes passaram**. Exit 0.
- `npm run typecheck` — **exit 0**.
- `npm run lint` — **exit 0**, 0 erros, 2 warnings preexistentes (`react-hooks/exhaustive-deps` em `frontend/src/features/agenda/components/LessonCreatePanel.tsx` e `frontend/src/pages/professor/ProfilePage.tsx`).
- `npm run build` — **exit code real 0** (capturado via `cmd /c ... > arquivo 2>&1` + `$LASTEXITCODE`). Resumo: `✓ built in 717ms`; artefato `frontend/dist/index.html` presente. Warning preexistente de chunk >500kB no reporter Vite (stderr), sem falha de build. A execução anterior com exit 1 foi causada por encapsulamento `NativeCommandError` do PowerShell ao redirecionar stderr para pipeline, não por falha do build.
- `npm run test:run` — **exit code real 0** (captura via `cmd /c`). **31 arquivos de teste passaram, 272 testes passaram, 0 falhas, 0 ignorados/pendentes reportados pelo Vitest**. Mensagem `Not implemented: navigation to another Document` (jsdom) observada no output, mas não causou falha de teste nem exit code != 0; classificada como aviso conhecido de ambiente/jsdom, não como aprovação indevida.

##### Limitações e pendências

- Sem validação HTTP real Vite↔Backend; sem testes reais contra Supabase; sem homologação de cookies/CSRF/CORS/download no navegador contra backend rodando.
- Ordenação configurável na UI permanece fora do escopo (D1/G2.3 diagnóstico): backend/OpenAPI suportam `sort`, UI não expõe controle.
- R5 documental corrigido para a exportação de cobranças nesta etapa; outros endpoints de exportação não foram auditados quanto à documentação de headers e permanecem fora do escopo G2.3.

##### O que permanece para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)

- Homologação integrada real: login/sessão/CSRF/cookies, listagem/resumo/baixa/cancelamento/exportação CSV contra backend real, validação de `Content-Disposition`/download em navegador, 401/403/429/Retry-After, isolamento por professor, e smoke com Supabase existente sem mutações indevidas.

##### Follow-up de revisão (estado remoto e validação)

- **Git verificado — conferência inicial:** na execução do follow-up, `git fetch origin` confirmou `HEAD` local = `d7af964db5752fff939d5a9ccc81d905ec4ff115` e `origin/feat/gate-2-g2-3-finance` = `d7af964db5752fff939d5a9ccc81d905ec4ff115`. Os commits `5206fe72...` e `d7af964d...` estavam publicados e sincronizados.
- **Commit documental do follow-up:** a atualização das evidências de validação gerou o commit `f69c26212bddf9f0dd5b856474e40bc5b53a407a`. Na conferência posterior informada, `HEAD` local e `origin/feat/gate-2-g2-3-finance` estavam ambos em `f69c26212bddf9f0dd5b856474e40bc5b53a407a`; portanto, o follow-up também foi publicado e sincronizado. Não houve divergência pendente entre local e remoto.
- **Correção deste registro:** a referência a `d7af964` descreve o estado da conferência inicial; `f69c262` foi o HEAD após o follow-up local. Durante a revisão do PR, foram feitos ajustes documentais adicionais para reconciliar o estado CORS e remover a classificação obsoleta de R5. Os ajustes documentais desta revisão foram publicados na própria branch do PR; o SHA corrente deve ser consultado no cabeçalho do PR, evitando manter uma referência que fique obsoleta a cada atualização documental.
- **Revalidação build/test:run:** exit codes reais 0 confirmados por captura controlada; artefato de build confirmado; aviso jsdom não interferiu no resultado reportado pelo Vitest.

##### Confirmação de limites

- Nenhum dado do Supabase foi alterado. Nenhuma baixa/cancelamento/exportação real foi executada.
- Nenhuma regra financeira, backend, migration, CORS/segurança, Docker/deploy foi alterada.
- Branch publicada e sincronizada com `origin/feat/gate-2-g2-3-finance`; a correção documental posterior foi registrada diretamente na branch pelo GitHub. **PR #77 aberto** para revisão, com destino à branch documental; nenhum merge foi realizado.

### 12.10 G2.4 — Agenda (diagnóstico read-only)

**Data:** 28/11/2026.
**Worktree:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis` (worktree existente, sem criar outra).
**Branch de diagnóstico:** `audit/gate-2-g2-4-agenda-diagnosis`.
**Base:** `origin/docs/gate-2-frontend-backend-integration-plan` @ `2b403575103277d1d1ff43947bcd1c96270395fd` (merge PR #77, G2.3).
**Estado Git inicial:** `feat/gate-2-g2-3-finance` @ `f69c26212bddf9f0dd5b856474e40bc5b53a407a`, clean, upstream `origin/feat/gate-2-g2-3-finance`; `git fetch origin` executado; doc branch sincronizada para `2b403575`.
**Estado Git final:** branch `audit/gate-2-g2-4-agenda-diagnosis` @ `2b403575103277d1d1ff43947bcd1c96270395fd` + commit documental deste diagnóstico; apenas `docs/development/GATE-2-INTEGRATION-RECORD.md` alterado.

#### Fontes inspecionadas

- **Contrato/SPEC:** `docs/api/openapi.yaml` (paths `/aulas*`, `/publico/indicadores`, `/publico/perfil`; schemas `Aula`, `AulaCreate`, `AulaPatch`, `AulaCreationPreview`, `AulaCreationResult`, `StatusAula`), `docs/specs/agenda.md`, `docs/specs/financeiro.md` (efeitos financeiros), `docs/specs/aluno.md` (dependências/inativação), `frontend/DEVELOPMENT-PLAN.md`.
- **Frontend agenda:** `frontend/src/features/agenda/{AgendaPage.tsx,index.ts}`, `components/{AgendaToolbar.tsx,AgendaIndicators.tsx,DayView.tsx,WeekView.tsx,LessonCard.tsx,LessonCreatePanel.tsx,LessonDetailsPanel.tsx}`, `hooks/{useAgendaLessons.ts,usePublicIndicators.ts}`, `services/{agendaApi.ts,lessonMapper.ts}`, `types/{agenda.ts,api.ts,index.ts}`, `utils/{date.ts,lessons.ts,period.ts}`, `data/fixtures.ts`.
- **Frontend compartilhado:** `frontend/src/services/api/client.ts`, `frontend/src/app/router.tsx`.
- **Backend agenda:** `controller/AgendaController.java`, `controller/AlunoAulasController.java`, `service/AgendaService.java`, `repository/AulaRepository.java`, `entity/{Aula.java,StatusAula.java,StatusAulaConverter.java}`, DTOs `AulaCreateRequest`, `AulaPatchRequest`, `AulaResponse`, `AulaCreationPreviewResponse`, `AulaCreationResult`, `AulaStatusPatchRequest`, `CancelamentoPreviaResponse`, `RemarcacaoRequest`.
- **Backend dependências:** `financeiro/service/{GeracaoCobrancaService,PrevisaoCobrancaAula,CobrancaAulaResumo}.java`, `aluno/service/AlunoService.java`, `pagina_publica/service/ModalidadeAulaService.java`.
- **Testes:** frontend `tests/AgendaPage*.test.tsx`, `tests/agenda-route.contract.test.tsx`; backend `agenda/{AgendaApiTest.java,AgendaFinanceiroIntegrationTest.java,AgendaRollbackIntegrationTest.java,AbstractAgendaIntegrationTest.java}`, referências em `EncerrarContaConcorrenciaAgendaFinanceiroIntegrationTest.java`.

#### Arquitetura encontrada

- **Frontend:** feature `agenda` com página `AgendaPage` (toolbar, indicadores públicos, day/week view, painel de criação, painel de detalhes). `agendaApi.ts` usa `apiRequest` central; endpoints cobertos: `GET /aulas`, `GET /aulas/{id}`, `POST /aulas/previa`, `POST /aulas`, `PATCH /aulas/{id}` (merge-patch), `POST /aulas/{id}/remarcacao`, `GET /aulas/{id}/cancelamento/previa`, `POST /aulas/{id}/cancelamento`, `PATCH /aulas/{id}/status` (merge-patch), `GET /alunos`, `GET /alunos/{id}`, `GET /publico/perfil`, `GET /publico/indicadores`. `useAgendaLessons` carrega período com paginação interna até 20 páginas de 100 e resolve nomes de aluno/modalidade por lookups; cacheia lookups em ref. `LessonCreatePanel` faz busca paginada de alunos ativos, carrega modalidades, gera prévia, invalida prévia ao alterar dados, confirma criação somente com prévia válida. `LessonDetailsPanel` carrega detalhe, edita modalidade/observações, remarca, prévia+confirma cancelamento, altera status, oferece reposição para aula cancelada. Mutações desabilitam ações concorrentes e chamam `refetch`.
- **Backend:** `AgendaController` expõe `/api/v1/aulas*`, exige sessão (`@AuthenticationPrincipal`), valida paginação/sort allowlist (`inicioEm,fimEm,status,id`) e usa merge-patch para PATCH. `AgendaService` resolve professor por sessão, aplica escopo por `professorId`, valida intervalo/período/recorrência (limite técnico 520), valida modalidade pelo `ModalidadeAulaService`, bloqueia aluno/plano/aula/cobrança na ordem definida, recalcula previsão na criação com plano bloqueado, revalida estado após locks, integra com `GeracaoCobrancaService` para previsão/geração/ajuste/cancelamento de cobrança por aula. Cancelamento/status seguem regras de estado; trigger DB é defesa adicional.
- **Contrato:** OpenAPI define prévia/criação, listagem com `inicio,fim,alunoId,status,page,size,sort`, detalhe, edição merge-patch, remarcação, prévia/execução de cancelamento, status patch com `AGENDADA|DADA|FALTA`, erros 400/401/404/409/415 conforme operação.

#### Matriz Frontend × OpenAPI × Backend

| Fluxo | Frontend | OpenAPI | Backend/Testes | Conclusão |
|---|---|---|---|---|
| Listagem de aulas | `listAulas` suporta `inicio,fim,alunoId,status,page,size`; `useAgendaLessons` busca período com paginação interna (20x100) e sem filtros aluno/status na UI; `AgendaPage` sem controles de filtro | `GET /aulas` exige `inicio,fim`; aceita `alunoId,status,page,size,sort` | `AgendaController.listar` valida sort allowlist e delega a `AgendaService.listar`; `AgendaApiTest` cobre intervalo/filtros/paginação | **Compatível no contrato/serviço; lacuna funcional de UI**: filtros por aluno/status e paginação/ordenação não expostos na interface. |
| Prévia de criação | `previewAulaCreation` POST `/aulas/previa`; payload igual ao create; preview invalidada ao alterar form | `POST /aulas/previa` sem persistência; retorna totais e cobranças previstas | `AgendaService.previa` calcula ocorrências/previsões sem persistir; backend recalcula no create | **Compatível.** |
| Criação efetiva | `createAulas` POST `/aulas` só com preview válida; bloqueia confirmação durante submit | `POST /aulas` 201 `AulaCreationResult`; 400/401/404/409 | `AgendaService.criar` valida conta/aluno ativo/modalidade, bloqueia plano, recalcula, salva aulas, gera cobrança por aula; testes cobrem série/independência/rollback | **Compatível.** |
| Edição | `patchAula` PATCH merge-patch+json (`modalidadeId, observacoes` no UI) | `PATCH /aulas/{id}` merge-patch; 200/400/415/401/404/409 | `AgendaService.editar` revalida após lock, preserva campos ausentes, ajusta cobrança pendente se data mudar | **Compatível.** UI limita edição a modalidade/observações; contrato permite também horário — não é divergência, é escopo de UI menor. |
| Remarcação | `rescheduleAula` POST `/remarcacao` com `inicioEm,fimEm`; UI específica | `POST /aulas/{id}/remarcacao` 200, mesma aula; cobrança pendente acompanha nova data | `AgendaService.remarcar` bloqueia plano/aula, preserva ID, ajusta cobrança pendente se data mudou | **Compatível.** |
| Cancelamento | Prévia GET `/cancelamento/previa`; confirmação POST `/cancelamento`; atualiza após sucesso; trata erro e refresca | Prévia 200 com cobrança ou null; cancelamento 204; 401/404/409 | `AgendaService.previaCancelamento` read-only; `cancelar` revalida estado, cancela aula, flush, cancela cobrança pendente na mesma transação | **Compatível.** |
| Status | PATCH `/status` merge-patch com AGENDADA/DADA/FALTA; UI só oferece transições permitidas pelo estado atual | PATCH `/status` aceita AGENDADA/DADA/FALTA; 400/415/401/404/409; CANCELADA definitiva | `AgendaService.registrarStatus` bloqueia conta/aluno/aula, rejeita CANCELADA por aqui, valida início para DADA/FALTA, sem efeitos financeiros | **Compatível.** |
| Dependências alunos/modalidades | `listAlunos` ativo paginado com busca; `listModalidadesResumo` via `GET /publico/perfil` | Alunos/modalidades existem em contratos de domínios próprios; agenda depende de aluno/modalidade válidos | Backend valida aluno do professor e modalidade por `ModalidadeAulaService`; aluno inativo conflita | **Compatível com ressalva.** Uso de `/publico/perfil` para modalidades deve ser confirmado em homologação integrada como fonte administrativa adequada; falha de lookup é degradada silenciosamente em nomes. |
| Indicadores públicos | `usePublicIndicators` chama `GET /publico/indicadores`; valida shape; sem dados financeiros | `GET /publico/indicadores` retorna `totalVisitas,totalCliques,taxaConversao` | Endpoint de página pública/analytics; fora do domínio financeiro | **Compatível.** Não confundir com indicadores financeiros. |
| Transacional aluno→plano→aula→cobrança | Frontend reflete prévia/cancelamento/status por respostas e refetch; não calcula finanças | Contrato descreve efeitos em descrições de endpoints | `AgendaService` integra com `GeracaoCobrancaService`; testes de integração/rollback cobrem criação/remarcação/cancelamento/concorrência/status sem efeito financeiro | **Compatível por evidência backend/testes; pendente homologação integrada real.** |

#### Compatibilidades confirmadas

- Agenda já usa cliente HTTP central (`apiRequest`), herdando `credentials: include`, CSRF, 401 UNAUTHORIZED, `Retry-After`/erros centralizados.
- Endpoints de agenda cobertos no frontend correspondem aos paths/métodos principais do OpenAPI e controller.
- Prévia e criação usam payload equivalente; preview é invalidada após alterações; confirmação bloqueada sem preview válida.
- Edição usa merge-patch; remarcação usa endpoint específico; cancelamento usa prévia + confirmação; status usa merge-patch com enum restrito.
- Mutações da UI têm proteção básica contra duplo envio (`loading/disabled/isMutating`) e refetch após sucesso/erro relevante.
- Backend tem testes fortes de regras transacionais, concorrência remarcação×cancelamento, rollback financeiro e isolamento.

#### Achados (classificação)

| ID | Classificação | Achado | Evidência | Recomendação |
|---|---|---|---|---|
| G2.4-A1 | **Importante / Lacuna funcional** | UI da Agenda não expõe filtros por aluno/status nem controles de paginação/ordenação, embora contrato, serviço frontend e backend suportem. | `openapi.yaml` `GET /aulas` aceita `alunoId,status,page,size,sort`; `agendaApi.ts` aceita params; `useAgendaLessons.ts` busca período com paginação interna fixa e ignora filtros; `AgendaPage.tsx` não possui controles de filtro. | Definir no escopo G2.4 se filtros/paginação UI entram; se não, registrar exclusão explícita. Não bloquear diagnóstico por isso, mas é gap real frente ao escopo declarado. |
| G2.4-A2 | **Importante / Risco** | Lookups de aluno/modalidade são cacheados em `useAgendaLessons.lookupsRef` e não são invalidados em `refetch`. Após mutações ou mudanças externas, nomes podem ficar obsoletos; falhas de lookup são mascaradas por `catch(() => [])` gerando fallback por ID. | `useAgendaLessons.ts:64-107,128`; `lessonMapper.ts:19-21`. | Na implementação G2.4, avaliar invalidação/recarregamento de lookups em refetch ou em erro de dependência; diferenciar dependência indisponível de dado ausente. |
| G2.4-A3 | **Importante / Lacuna de cobertura** | Não há evidência de E2E integrado Agenda↔Backend real; testes frontend são majoritariamente mockados (`AgendaPage*.test.tsx`, `agenda-route.contract.test.tsx`). | Glob de testes frontend agenda; `frontend/DEVELOPMENT-PLAN.md` registra E2E funcional contra backend real como pendência. | Tratar como pendência de homologação G2.7; não confundir com defeito funcional comprovado. |
| G2.4-A4 | **Melhoria / Risco** | Tratamento de erro em Agenda detalha 400/401/403/404/409, mas 422/429/5xx caem em mensagens genéricas nos painéis; `Retry-After` já é tratado no cliente central, porém UX específica de rate limit pode ser inconsistente. | `LessonDetailsPanel.tsx:getErrorMessage/getActionError`; `LessonCreatePanel.tsx:getErrorMessage`; `services/api/client.ts` já parseia `Retry-After`. | Alinhar mensagens de 429/422/5xx ao padrão G2.0/G2.1 na implementação, sem alterar contratos. |
| G2.4-A5 | **Melhoria** | Edição UI permite modalidade/observações, mas não horário por PATCH; horário usa remarcação. Contrato permite `inicioEm/fimEm` em `AulaPatch`. | `LessonDetailsPanel.tsx` edit form; `openapi.yaml` `AulaPatch` inclui `inicioEm/fimEm`; backend `AgendaService.editar` suporta. | Não é divergência; pode permanecer assim se coerente com UX. Registrar decisão de escopo. |
| G2.4-A6 | **Pendência de homologação** | Fluxo transacional aluno→plano→aula→cobrança é comprovado por código/backend/tests, mas não foi validado ponta a ponta em ambiente real Vite↔Backend↔Supabase. | `AgendaService` + `GeracaoCobrancaService`; `AgendaFinanceiroIntegrationTest` (11), `AgendaRollbackIntegrationTest` (4+setup); nenhum teste real executado nesta auditoria. | Validar em G2.7 com conta descartável e cenários controlados. |
| G2.4-A7 | **Melhoria / Risco** | `listModalidadesResumo` usa `GET /publico/perfil` e extrai `modalidades`. O endpoint é do perfil público/administrativo; é necessário confirmar em homologação integrada que o contrato/semântica é o esperado para seleção de modalidade na agenda. | `agendaApi.ts:86-89`; `openapi.yaml` `/publico/perfil` e schemas `PerfilPublicoResponse/Modalidade*`. | Validar em G2.7; se houver endpoint mais adequado, tratar como ajuste de integração, não suposição. |
| G2.4-A8 | **Importante / Observação de contrato** | Frontend assume `observacoes` presente em `Aula` e usa merge-patch com `observacoes: null` para limpar. OpenAPI mostra `observacoes` em `Aula` schema? `Aula` required não inclui `observacoes` (required: id,alunoId,modalidadeId,inicioEm,fimEm,status), mas propriedade existe; `AulaPatch` permite `observacoes: string|null`. | `openapi.yaml` linhas 1385-1401; `AulaResponse.java`; `agendaApi.ts/lessonMapper.ts`. | **Compatível.** Apenas observar que ausência/nullable deve ser tratada defensivamente. |

#### Lacunas de testes e homologação

- Frontend: boa cobertura mockada de C2-C6 (consulta, criação, edição/remarcação/cancelamento/status, indicadores, a11y). Faltam testes integrados reais com backend e cenários de 429/422/5xx específicos na Agenda, filtros UI (se implementados), e comportamento com lookups stale.
- Backend: `AgendaApiTest` (19 testes) cobre auth/CSRF, prévia/série, simultaneidade, propriedades desconhecidas, listagem/filtros/paginação, isolamento, status, cancelamento, merge-patch, reposição, limites, validações. `AgendaFinanceiroIntegrationTest` (11) cobre fluxo financeiro. `AgendaRollbackIntegrationTest` cobre rollback. Boa base, mas execução dependia de Testcontainers/Docker; não executada naquela etapa. **Status vigente:** backend test+verify executados na remediação pré-merge (537/0/0/0) e G2.7 concluída conforme estado consolidado final de 30/11/2026.
- Homologação G2.7: necessária para sessão/CSRF/cookies cross-origin, CORS, efeitos reais aluno→plano→aula→cobrança, concorrência em ambiente real, download/navegação não aplicável exceto padrões comuns.

#### Riscos e dependências

- **Transacionalidade:** depende de backend/DB enforcing locks/triggers; frontend não deve assumir sucesso antes da resposta.
- **Dependências:** alunos, modalidades, planos e financeiro. Aluno inativo/plano ausente afetam criação; modalidade inválida afeta criação/edição.
- **Concorrência:** remarcação/cancelamento/status podem conflitar; UI trata 409 e refresca, mas cenários reais devem ser homologados.
- **Dados desatualizados:** cache de lookups e ausência de refresh completo de dependências podem mostrar nomes obsoletos.
- **Supabase/Postgres:** base de dev/test já existente; não usar para mutações reais nesta etapa.

#### Recomendação

**Avançar com ressalvas para implementação G2.4.**

Justificativa: o frontend da Agenda já está amplamente conectado ao cliente central e aos endpoints do contrato; backend possui regras/testes fortes para o fluxo transacional. Não há divergência contratual comprovada bloqueadora no código inspecionado. As ressalvas principais são: filtros/paginação/ordenação não expostos na UI (gap de escopo/funcional), cache de lookups potencialmente stale, ausência de homologação integrada real, e necessidade de alinhar tratamento UX de 429/422/5xx.

#### Escopo sugerido para implementação G2.4 (se autorizado)

- Confirmar/ajustar integração real Agenda↔Backend preservando contratos existentes.
- Decidir e implementar filtros/paginação/sort na UI se fizerem parte do escopo; caso contrário, registrar exclusão explícita.
- Tratar invalidação de lookups após refetch/mutações e distinguir erro de dependência de vazio legítimo.
- Alinhar erros 401/403/409/422/429/5xx ao padrão central sem alterar regras de negócio.
- Não alterar backend/OpenAPI/SPEC sem divergência comprovada; não executar mutações reais no Supabase.

#### Confirmação de limites

- Diagnóstico read-only: nenhuma correção funcional, nenhum contrato alterado, nenhum backend alterado, nenhuma migração/configuração alterada.
- Nenhum teste de mutação real contra Supabase/Backend foi executado. Nenhum dado real foi criado/alterado/excluído.
- Atualização documental limitada a `docs/development/GATE-2-INTEGRATION-RECORD.md`.

#### Implementação G2.4 (feat/gate-2-g2-4-agenda)

**Data:** 28/11/2026. **Branch:** `feat/gate-2-g2-4-agenda`, baseada em `origin/docs/gate-2-frontend-backend-integration-plan` @ `2b403575103277d1d1ff43947bcd1c96270395fd`. **Worktree:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-g2-3-diagnosis` (existente). **Diagnóstico incorporado:** commit `2073b374c99436f38b4dba3e8de32773b1278471` (cherry-pick como `041da9e`, somente doc). **Git inicial:** `audit/gate-2-g2-4-agenda-diagnosis` @ `2073b374`, clean; `git fetch origin` executado; nenhuma alteração local/untracked. **Sem alterações destrutivas.**

##### Implementado

- **Filtros UI Agenda:** filtro por aluno (`alunoId`) e por status (`AGENDADA|DADA|FALTA`) em `AgendaPage.tsx`, usando parâmetros já suportados por `agendaApi.listAulas`, OpenAPI e Backend. Remoção de filtros e "Limpar filtros". Mudança de filtro reinicia página para 0.
- **Paginação UI:** controles Primeira/Anterior/Próxima/Última, página atual, total de páginas e total de aulas, usando metadados reais de `PageResponse`. Navegação inválida desabilitada. Página resetada ao mudar período/filtros/ordenação; clamp quando `page >= totalPages`.
- **Ordenação UI:** seletor com campos/direções suportados pelo Backend: `inicioEm,fimEm,status,id` com `asc|desc` (default `inicioEm,asc`). Ordenação enviada ao servidor; sem ordenação local simulada. Reset para página 0 ao alterar.
- **Lookup invalidation (A2):** `useAgendaLessons` limpa cache de lookups em `refetch()` explícito, resolve nomes ausentes via `listAlunosResumo/listModalidadesResumo/getAlunoNome`, e expõe `lookupError`; falha de lookup não é mascarada como dado válido (UI mostra Notice de aviso com retry). AgendaPage carrega opções de filtro de alunos com `listAlunosResumo` e exibe erro/retry sem mascarar como vazio.
- **Tratamento de erros (A4):** `LessonDetailsPanel`, `LessonCreatePanel` e carga da Agenda tratam 401/403, 409, 422, 429 (`Retry-After` via `getRateLimitMessage`), 5xx e falha de rede (`TypeError/Failed to fetch/NetworkError/Load failed`) com mensagens orientativas; 409 preserva detalhe do backend quando presente. Sem retry automático de mutações.
- **Ajustes compatibilidade:** `AgendaPage` preserva `data-testid="agenda-page"`; em modo API, `LessonDetailsPanel` continua buscando detalhe por `GET /aulas/{id}` (sem `staticLesson` forçado); foco restaurado ao fechar detalhes/criação.

##### Já existente/confirmado (preservado)

- Cliente HTTP central G2.0/G2.1 (`credentials: include`, CSRF, 401, `Retry-After`, CORS), endpoints agenda, prévia/criação, edição merge-patch, remarcação, cancelamento com prévia/confirmação, status AGENDADA/DADA/FALTA, reposição como nova aula, bloqueio de ações concorrentes, atualização por refetch, regras transacionais/locks no Backend.

##### Decisões de escopo

- Filtro de status expõe apenas AGENDADA/DADA/FALTA conforme requisito; CANCELADA permanece fora do filtro de listagem UI.
- Tamanho de página fixo em 20 (default do contrato/backend); sem seletor de size.
- Filtro de aluno usa `listAlunosResumo` (ativos, primeira página size 100) para o dropdown; limitação conhecida para >100 alunos ativos.
- Modalidades continuam via `GET /publico/perfil` conforme contrato atual; sem alteração de origem sem divergência comprovada.
- Paginação passou a ser controlada por UI (uma página por consulta), substituindo o carregamento interno de todas as páginas do período; comportamento documentado e testes C2.fixes atualizados para a nova semântica.
- Sem alterações em Backend/OpenAPI/SPEC/migrations/infra/deploy; sem mutações no Supabase.

##### Testes executados (frontend)

- `npm run test:run -- tests/AgendaPage*.test.tsx tests/agenda-route.contract.test.tsx` — **83 passed (9 files)**, exit 0.
- `npm run typecheck` — exit 0.
- `npm run lint` — exit 0 (2 warnings preexistentes: `LessonCreatePanel.tsx` react-hooks/exhaustive-deps `loadAlunos`; `ProfilePage.tsx` `clearSession`).
- `npm run build` — exit 0 (warning preexistente de chunk > 500 kB).
- `npm run test:run` (suíte completa frontend) — **279 passed (32 files)**, exit 0. Warning jsdom preexistente: "Not implemented: navigation to another Document".
- `git diff --check` — exit 0.

##### Pendências para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)
- Homologação integrada real Vite↔Backend↔Supabase: sessão/CSRF/cookies cross-origin, CORS, aluno→plano→aula→cobrança ponta a ponta, concorrência, 409 reais, 429/Retry-After real, isolamento por professor, validação `/publico/perfil` como fonte de modalidades no contexto autenticado.
- E2E integrado Agenda↔Backend real. Sem mutações no Supabase nesta etapa.

##### Follow-up G2.4 (mesma branch, antes de PR)

**Data:** 28/11/2026. **Branch:** `feat/gate-2-g2-4-agenda` (mesma branch, sem nova worktree/branch). **SHA base antes do follow-up:** `1c2bf6da67602eb1687afcad5cad1fa9dffca20e` (`feat(gate-2): implementar G2.4 agenda filtros paginacao ordenacao`), já publicado e sincronizado em `origin/feat/gate-2-g2-4-agenda`. **Correção de registro:** este é o SHA real do commit de implementação G2.4; qualquer referência anterior inconsistente deve considerar este SHA. **Git inicial do follow-up:** branch/upstream/HEAD sincronizados em `1c2bf6d`, working tree clean; `git fetch origin` executado; sem operações destrutivas.

###### Problemas identificados na revisão

1. **Lookup de aluno mascarando falha como ausência:** `agendaApi.getAlunoNome()` convertia qualquer erro em `null`; `useAgendaLessons.fetchLessonDetails()` tinha fallback semelhante. Com `Promise.allSettled()` no carregamento, falhas reais (rede/401/403/5xx/inesperado) podiam ser interpretadas como aluno inexistente, e `lookupError` podia não refletir a falha real.
2. **Filtro de aluno incompleto:** `listAlunosResumo()` consultava apenas `GET /alunos?page=0&size=100&ativo=true`, limitando silenciosamente o filtro aos primeiros 100 alunos ativos e excluindo alunos inativos com aulas históricas relevantes.

###### Correções aplicadas

- **`frontend/src/features/agenda/services/agendaApi.ts`:** `getAlunoNome()` agora retorna `null` somente quando o status contratual é `404` (ausência no escopo/contrato). Demais falhas (rede, 401, 403, 5xx, inesperadas) são propagadas sem conversão em ausência.
- **`frontend/src/features/agenda/hooks/useAgendaLessons.ts`:** `fetchLessonDetails()` propaga falhas reais de lookup de aluno; apenas 404 é tratado como ausência contratual. `resolveAlunoNomes()` já diferenciava rejeições; com a correção no serviço, falhas reais passam a preencher `lookupError` sem mascarar como dado válido. Nomes já carregados em cache são preservados.
- **`frontend/src/features/agenda/AgendaPage.tsx`:** filtro de aluno substituído por busca incremental por nome, sem carga em massa na inicialização. A busca consulta ativos e inativos via chamadas paralelas a `GET /alunos` com `ativo=true` e `ativo=false` (limitação de contrato/backend: omitir `ativo`/`null` retorna apenas ativos; não há modo único "ativos+inativos" no endpoint atual). Suporta busca por nome, paginação incremental por "Carregar mais alunos" quando houver página não-final em ativos ou inativos, debounce de 350ms, proteção contra respostas fora de ordem por `requestId`, estado de carregamento, nenhum resultado, erro com retry, seleção/remoção de filtro e reset da página da Agenda para 0 ao selecionar/remover aluno. Acessibilidade preservada com label, ajuda textual, `role="status"`/`aria-live` para carregamento, botões e navegação por teclado.
- **`frontend/src/features/agenda/types/api.ts`:** `AlunoResumoApi.ativo?: boolean` adicionado para exibir situação cadastral no resultado da busca sem confundir com status da aula.

###### Decisão de busca de alunos (contrato/limitação)

- **Contrato inspecionado:** OpenAPI `GET /alunos` aceita `page`, `size`, `nome`, `ativo` (default `true` quando omitido). Backend `AlunoService.listar` confirma: `somenteAtivos = ativo == null || ativo`; `false` retorna inativos. Não existe parâmetro para ativos+inativos em uma única consulta.
- **Decisão:** busca incremental com duas consultas paralelas por termo/página (`ativo=true` e `ativo=false`), merge por `id`, ordenação local por nome para apresentação, paginação independente por status cadastral. Não carrega indiscriminadamente; não usa lista fixa de 100. Limitação conhecida/documentada: duas consultas por busca/página; comportamento depende do contrato atual. Sem alteração de Backend/OpenAPI/DB.

###### Testes executados (follow-up)

- `npm run test:run -- tests/AgendaPage.test.tsx tests/AgendaPage.c2.test.tsx tests/AgendaPage.c2.fixes.test.tsx tests/AgendaPage.c3.test.tsx tests/AgendaPage.c4.test.tsx tests/AgendaPage.c5.test.tsx tests/AgendaPage.c6.test.tsx tests/AgendaPage.g2-4.test.tsx tests/agenda-route.contract.test.tsx` — **88 passed (9 files)**, exit 0.
- `npm run test:run` (suíte completa frontend) — **284 passed (32 files)**, 0 failed. Vitest finalizou com todos os testes aprovados; o wrapper PowerShell retornou exit 1 por stderr preexistente `Not implemented: navigation to another Document`/warning jsdom, sem falhas de teste.
- `npm run typecheck` — exit 0.
- `npm run lint` — exit 0 (2 warnings preexistentes, 0 errors: `ProfilePage.tsx` `react-hooks/exhaustive-deps`; warning preexistente de `LessonCreatePanel.tsx` conforme baseline G2.4).
- `npm run build` — exit 0 (warning preexistente: chunk > 500 kB).
- `git diff --check` — exit 0 (apenas warnings CRLF/LF informativos do Git).

**Cobertura adicionada/ajustada:** busca de aluno por nome; resultado ativo/inativo; paginação além da primeira página; nenhum resultado; erro de consulta com retry; respostas fora de ordem ignoradas; seleção/remoção de filtro; reset de página da Agenda; não carregar alunos no init. Lookup: 404 como ausência contratual sem `lookupError`; falha real 5xx/rede no detalhe propaga erro; falha real de lookup não é mascarada como ausência. Regressão: C3 atualizado para escopo do botão "Buscar" no painel de criação (evita ambiguidade com novo botão de busca do filtro da Agenda).

###### Pendências restantes para G2.7 (histórico no momento da etapa; ver Estado consolidado final de 30/11/2026)

- Homologação integrada real Vite↔Backend↔Supabase para filtros/paginação/ordenação da Agenda, busca incremental de alunos (ativos/inativos), sessão/CSRF/cookies cross-origin, CORS, 409/429/422/5xx reais e fluxo aluno↔plano↔aula↔cobrança.
- E2E integrado Agenda↔Backend real.
- Avaliar, se necessário e com evidência, endpoint/contrato para consulta única de alunos ativos+inativos; workaround atual usa duas consultas paralelas compatíveis com contrato vigente.
- Sem mutações no Supabase, sem PR e sem merge nesta etapa.

##### Follow-up final G2.4 — invalidação de busca anterior durante debounce

**Data:** 28/11/2026. **Branch:** `feat/gate-2-g2-4-agenda`. **SHA base:** `5fa4723e3ac822b523367251d38b47def3889e8c` (sincronizado com origin antes deste follow-up).

###### Problema identificado na revisão

- `handleAlunoSearchChange()` aguardava 350 ms antes de iniciar nova busca; durante esse intervalo, resultados da pesquisa anterior permaneciam renderizados/selecionáveis e "Carregar mais" podia atuar sobre a pesquisa anterior, permitindo seleção inconsistente com o termo já digitado.

###### Correção aplicada

- **`frontend/src/features/agenda/AgendaPage.tsx`:** ao alterar texto, debounce anterior é cancelado, `alunoSearchRequestId` é incrementado (invalida requisições em voo), estado de busca anterior é limpo (`results/applied/error/lastActive/lastInactive/ref`), `alunoSearchPending=true` enquanto aguarda debounce, e resultados antigos deixam de ser selecionáveis/carregáveis. Após 350 ms, executa busca do termo atual. Submit (Enter/botão Buscar) cancela debounce, invalida requisição anterior e executa imediatamente sem duplicidade posterior. `handleAlunoSearchLoadMore` só atua quando não há pendência/carregamento e quando `applied === input.trim()`; paginação permanece vinculada ao termo efetivamente pesquisado. Limpar campo invalida busca antiga e não deixa resultados selecionáveis, mas preserva o filtro de aula já selecionado (`alunoFilter`) até remoção explícita. Seleção de resultado só ocorre quando resultados correspondem ao termo atual e busca concluída com sucesso.

###### Testes adicionados (`frontend/tests/AgendaPage.g2-4.test.tsx`)

- Digitar novo termo invalida imediatamente resultados anteriores.
- Durante 350 ms de debounce, resultado antigo não selecionável e "Carregar mais" indisponível.
- Após nova busca concluída, somente resultados do novo termo disponíveis.
- Resposta atrasada da busca anterior não sobrescreve resultados novos.
- Buscar/Enter executa imediatamente e não duplica com debounce (verificado por contagem de chamadas após avanço de 500 ms).
- Limpar campo invalida resultados antigos, preservando filtro de aluno já selecionado na Agenda.
- Retry continua funcionando após falha da nova busca.

###### Validações executadas

- `npm run test:run -- tests/AgendaPage.g2-4.test.tsx` — **20 passed (1 file)**, exit 0.
- `npm run test:run -- tests/AgendaPage.test.tsx tests/AgendaPage.c2.test.tsx tests/AgendaPage.c2.fixes.test.tsx tests/AgendaPage.c3.test.tsx tests/AgendaPage.c4.test.tsx tests/AgendaPage.c5.test.tsx tests/AgendaPage.c6.test.tsx tests/AgendaPage.g2-4.test.tsx tests/agenda-route.contract.test.tsx` — **96 passed (9 files)**, exit 0.
- `npm run test:run` (suíte completa frontend) — **292 passed (32 files), 0 failed**. Vitest reportou todos aprovados; wrapper PowerShell retornou **exit 1** por stderr preexistente `Not implemented: navigation to another Document` (jsdom), sem falhas de teste.
- `npm run typecheck` — exit 0.
- `npm run lint` — exit 0 (2 warnings preexistentes, 0 errors: `ProfilePage.tsx` `react-hooks/exhaustive-deps`, `LessonCreatePanel.tsx` `react-hooks/exhaustive-deps`).
- `npm run build` — exit 0 (warning preexistente: chunk > 500 kB).
- `git diff --check` — exit 0 (apenas warnings CRLF/LF informativos).

**SHA final do follow-up:** `dddef89fa0ff1dda6684edf638b0626185757a37`

##### Follow-up G2.4 — restauração UTF-8 e reforço do teste de debounce

**Data:** 28/11/2026. **Branch:** `feat/gate-2-g2-4-agenda`. **SHA base:** `2627f880a93eea8b6078dc5c67e8e5b3adc6cef1`.

###### Problema encontrado

- `dddef89` corrompeu a codificação de `docs/development/GATE-2-INTEGRATION-RECORD.md` ao gravar com `Set-Content -Encoding UTF8` (PowerShell 5.1), introduzindo BOM UTF-8 e mojibake/U+FFFD no documento inteiro (3040 ocorrências de marcadores U+00C3/U+00C2/U+FFFD no HEAD corrompido).

###### Correção aplicada

- Documento restaurado integralmente a partir da versão limpa `5fa4723:docs/development/GATE-2-INTEGRATION-RECORD.md` (UTF-8 sem BOM, extraída por `git show` com bytes brutos via Node), preservando conteúdo fora de G2.4.
- Reaplicada apenas a seção legítima `Follow-up final G2.4 — invalidação de busca anterior durante debounce` (conteúdo pós-5fa4723). Nenhuma outra seção G2.0–G2.3/decisões alterada.
- Removidos 4 trailing whitespaces preexistentes em linhas restauradas (415,416,653,779) para `git diff --check` limpo; alteração apenas de whitespace.
- Diff documental vs `5fa4723` limpo: 40 inserções(+), 5 deleções(-) (somente seção G2.4 + 4 remoções de whitespace). Sem mojibake (U+00C3/U+00C2/U+FFFD = 0), sem BOM.

###### Teste de debounce reforçado

- `frontend/tests/AgendaPage.g2-4.test.tsx`: adicionado `não dispara busca antes de 350ms e dispara uma vez ao completar debounce` (fake timers, `fireEvent.change`, avanço controlado 349ms/1ms/500ms). Comprova: 0 chamadas antes de 350ms, 0 chamadas aos 349ms, 2 chamadas (ativo+inativo) ao completar 350ms com termo atual, sem segunda consulta indevida após +500ms.

###### Validações executadas

- `npm run test:run -- tests/AgendaPage.g2-4.test.tsx -t "não dispara busca antes de 350ms"` — **1 passed | 20 skipped (21)**, exit 0.
- `npm run test:run -- tests/AgendaPage.g2-4.test.tsx` — **21 passed (1 file)**, exit 0.
- `git diff --check` — exit 0 (apenas warnings CRLF/LF informativos).

**SHA final do follow-up:** `cb185a1bcb0d4d633d1824e3df712786d3ec6f2b`

