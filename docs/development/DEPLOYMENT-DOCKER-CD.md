# Plano de preparação de infraestrutura — Docker, Compose, CD e hospedagem

**Status:** Fase 1 concluída documentalmente; execução limitada às Fases 1–5. Consulte [auditoria crítica do plano](INFRASTRUCTURE-PLAN-AUDIT.md).  
**Data de referência:** 27/11/2026.  
**Branch de planejamento:** `docs/infrastructure-preparation-phases-1-5`.  
**Base auditada:** `main`, commit `bb7f7281fbf67534a05233b0bb4b782adf64f3ac` (PR #64 — preparação do Backend para hospedagem no Render).  
**Limite explícito:** esta iniciativa prepara código, artefatos, pipelines e configuração para futura hospedagem. **Não inclui criar/ativar serviços hospedados, publicar a aplicação, executar migrations em banco compartilhado nem realizar deploy.** Qualquer deploy dependerá de autorização explícita posterior.

## 1. Objetivo e contexto

Adiantar a infraestrutura em paralelo à integração da Frente B (Alunos e Financeiro), para que, após a conclusão funcional e as correções do Frontend, reste principalmente a validação integrada e a decisão de publicar.

A infraestrutura deve continuar simples e proporcional ao MVP acadêmico. Não introduzir Kubernetes, múltiplas instâncias, banco local obrigatório, ferramentas pagas adicionais ou camadas de abstração sem necessidade comprovada.

### Topologia-alvo planejada

| Camada | Tecnologia/provedor | Papel |
|---|---|---|
| Frontend hospedado | Vercel | Distribuir a aplicação React/Vite |
| Backend hospedado | Render | Executar a API Spring Boot a partir de imagem Docker |
| Banco de dados | Supabase PostgreSQL | Persistência externa, separada por ambiente |
| Imagem Backend | GitHub Container Registry (GHCR) | Armazenar imagens identificadas por SHA |
| CI/CD | GitHub Actions + integração Git da Vercel, se adotada | Validar código e preparar/publicar artefatos conforme gates aprovados |

A topologia é uma decisão de planejamento, não uma declaração de que serviços Render/Vercel já foram criados ou configurados.

### Princípios obrigatórios

1. **Sem deploy nesta iniciativa:** nenhuma publicação de aplicação em Render/Vercel e nenhuma alteração de infraestrutura hospedada.
2. **Sem impacto na Frente B:** mudanças de infraestrutura em branch/worktree dedicada; coordenar alterações que toquem configuração compartilhada do Frontend.
3. **Reprodutibilidade:** builds baseados em lockfiles e imagens identificadas por commit sempre que possível.
4. **Segredos fora do Git e das imagens:** nunca inserir credenciais em Docker build args, variáveis `VITE_*`, logs ou arquivos versionados.
5. **Migrations sob controle humano:** Flyway desabilitado por padrão; nenhuma migration em Supabase compartilhado sem revisão e autorização explícita.
6. **Não presumir produção:** ambientes de desenvolvimento, validação e eventual hospedagem devem ter credenciais e bancos separados.
7. **Evidência por SHA:** registrar comandos, resultados, imagens/digests, workflows e PRs usados para declarar cada etapa concluída.

## 2. Auditoria do estado inicial

A auditoria inicial foi feita na `main` em `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`. O estado observado é:

### 2.1 Entregas existentes

| Área | Estado observado | Evidência / limite |
|---|---|---|
| Docker Backend | Implementado e integrado | PR #50; `backend/Dockerfile` multi-stage, runtime Java 21 JRE, usuário não-root e `.dockerignore`. Build e execução local foram validados. |
| Imagem Backend no GHCR | Implementada | PR #52; `.github/workflows/backend-cd.yml` publica `ghcr.io/isaquecarlos28/compasso-backend` com tag imutável `sha-<commit>` e alias mutável `:main`, após Backend CI bem-sucedida em push para `main`. |
| Docker Compose inicial | Implementado e validado localmente | PR #54; `compose.yaml` executa somente Backend e usa Supabase externo por `backend/.env`. Não contém Frontend, banco local, volumes ou serviço de migrations. |
| Preparação Backend para Render | Integrada | PR #64 / commit-base desta auditoria; propriedades configuráveis de cookies `Secure`/ `SameSite`, forwarded headers, graceful shutdown e testes HTTP reais de cookies. Isso não configura um serviço Render. |
| Frontend CI | Implementada | `.github/workflows/frontend-ci.yml` executa npm ci, typecheck, lint, Vitest, build e Playwright E2E. |
| Configuração de API no Frontend | Parcialmente preparada | Cliente usa base relativa `/api/v1` por padrão; `VITE_API_BASE_URL` pode sobrescrevê-la. Ainda não há proxy de hospedagem configurado. |
| Integração Vercel → Render | Decisão ainda não consolidada em artefato verificável | O caminho `docs/development/VERCEL-RENDER-INTEGRATION.md` citado inicialmente não foi localizado na branch auditada; não há `vercel.json`, projeto Vercel ou rewrite implementado. A estratégia de proxy precisa ser especificada e testada antes de ser tratada como documentada. |
| Docker Frontend | Pendente | Não foi identificado Dockerfile de produção para o Frontend. |
| Compose full-stack | Pendente | O Compose atual não inclui o Frontend nem proxy local. |
| CD Frontend / Vercel | Pendente | Não há pipeline de publicação do Frontend nem projeto Vercel conectado. |
| Deploy hospedado | Fora do escopo desta iniciativa | Não realizar nesta branch/plano. |

### 2.2 Observações e riscos identificados

- A documentação `docs/development/CI-SETUP.md` foi alinhada nesta branch ao estado das PRs #52 e #54; a atualização ainda precisa passar por revisão e merge.
- O `compose.yaml` atual usa a tag mutável `:main`. Para validações reproduzíveis, avaliar parâmetro de imagem/tag imutável sem quebrar o uso local atual.
- O workflow Backend CD depende de conclusão bem-sucedida do Backend CI em push para `main` e faz checkout do SHA validado. **A execução manual (`workflow_dispatch`) não verifica uma execução CI verde para o mesmo SHA**; estar restrita à branch `main` não equivale a passar pelo gate. Corrigir ou remover esse caminho manual na Fase 4.
- Os filtros atuais de Backend CI não incluem `compose.yaml` nem toda a documentação de infraestrutura; Frontend CI não inclui mudanças em `compose.yaml`/documentação geral e não constrói a imagem Docker do Frontend. Além disso, Backend CI não executa `docker build` do Backend em PR. Mapear os caminhos e validações necessários na Fase 4.
- A configuração de cookies/forwarded headers da PR #64 é preparatória. Os valores finais dependem de como Vercel encaminhará as chamadas e de quais origens serão efetivamente usadas.
- Sessões e limitadores do Backend são mantidos em memória. O MVP deve permanecer em uma única instância até existir uma decisão arquitetural e suporte para estado compartilhado.
- O projeto Supabase de desenvolvimento não deve ser reutilizado como banco de produção/hospedagem.
- A Fase 5 deve registrar separadamente as credenciais de runtime (`DB_*`) e as credenciais DDL/migration (`FLYWAY_*`), conforme o perfil `migration`; o processo de migration deve permanecer manual, fora do startup do serviço.
- O Backend tem pendências de validação funcional/E2E registradas nos relatórios de auditoria. Preparar infraestrutura não equivale a aprovar a prontidão funcional para publicação.

## 3. Fases e sequência de execução

As fases abaixo são o escopo autorizado desta iniciativa. A conclusão de uma fase exige evidência e revisão antes de avançar.

### Fase 1 — Auditoria e consolidação

**Objetivo:** manter uma fonte de verdade atualizada sobre o que já existe e o que falta.

Atividades:
- Conferir `origin/main`, PRs recentes, SHAs e workflows antes de iniciar cada etapa.
- Revisar Dockerfile, `.dockerignore`, Compose, GHCR, CI/CD e documentação.
- Confirmar que exemplos/configurações não incluem segredos.
- Alinhar `README.md`, `docs/development/CI-SETUP.md`, `docs/development/IMPLEMENTATION-STATUS.md` e este plano quando houver divergência material.
- Registrar decisões em aberto e dependências da Frente B.

Critérios de aceite:
- Estado descrito corresponde ao código e workflows integrados na `main`.
- Cada entrega declarada como concluída possui PR/commit e validação rastreável.
- Pendências e limites não são descritos como implementados.

**Resultado da revisão — 27/11/2026:** Fase 1 concluída no escopo documental. README, CI-SETUP, IMPLEMENTATION-STATUS, este plano e a auditoria foram conferidos contra a base `main` em `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`. Foram corrigidas as inconsistências de status do Compose e da sequência de execução, e esclarecido o uso da variável local do Frontend. Não foram executados builds Docker, Compose full-stack, testes de proxy ou validações em provedores; essas atividades pertencem às fases seguintes. A estratégia de proxy same-origin permanece preferencial, mas não aprovada operacionalmente até os testes integrados de sessão, CSRF, cookies, headers e downloads.

### Fase 2 — Docker de produção do Frontend

**Objetivo:** construir e executar localmente uma imagem de produção do Frontend, sem alterar a forma hospedada de distribuição.

Atividades previstas:
- Inspecionar rotas, fallback SPA, assets, build Vite e comportamento do cliente HTTP antes de escolher servidor estático.
- Criar Dockerfile multi-stage compatível com Node.js 22.23.5 / npm 10.x, instalando dependências com `npm ci` e gerando build de produção.
- Escolher e configurar servidor HTTP estático leve, com fallback de rotas SPA, headers de segurança coerentes e execução não-root quando suportado.
- Criar `.dockerignore` do Frontend; excluir `node_modules`, artefatos, arquivos locais e ambientes/segredos.
- Definir claramente que variáveis `VITE_*` são incorporadas ao bundle no build e são públicas. Nenhum segredo pode ser exposto nelas.
- Preservar a base relativa `/api/v1` para permitir proxy same-origin; não fixar URL de produção antes da decisão final de hospedagem.
- Validar build, inicialização, rotas profundas, refresh, assets, comportamento HTTP e ausência de arquivos/segredos indevidos na imagem.

Critérios de aceite:
- Build Docker reproduzível a partir da raiz com contexto documentado.
- Container inicia e serve corretamente as rotas do Frontend.
- Refresh em rotas SPA não retorna 404 indevido.
- Imagem executa com usuário não-root, quando tecnicamente suportado pelo servidor escolhido.
- Nenhum segredo é copiado para imagem ou bundle.
- Evidência de tamanho, logs, healthcheck/endpoint de disponibilidade e comandos de limpeza documentada.

**Não faz parte desta fase:** publicar imagem Frontend no GHCR ou fazer deploy Vercel.

### Fase 3 — Docker Compose full-stack local

**Objetivo:** permitir executar Frontend e Backend juntos localmente, mantendo Supabase como banco externo.

Topologia local prevista:

- Serviço Frontend com imagem/build local da Fase 2.
- Serviço Backend usando imagem GHCR já publicada ou build local controlado, conforme decisão documentada.
- Proxy/reverse proxy local para expor uma origem única e encaminhar `/api/*` ao Backend, se essa for a estratégia confirmada após validar a integração.
- Supabase externo configurado por arquivo local não versionado.
- Sem serviço PostgreSQL local obrigatório e sem serviço de migrations automático.

Atividades:
- Evoluir o `compose.yaml` sem quebrar o fluxo Backend-only já validado.
- Configurar rede interna e nomes de serviço; não expor portas internas desnecessariamente.
- Configurar healthchecks e dependências somente quando o endpoint/semântica forem confirmados.
- Definir como selecionar tag imutável do Backend e como atualizar imagens.
- Documentar arquivos `.env` necessários, placeholders e validação de configuração.
- Manter `FLYWAY_ENABLED=false` por padrão.
- Validar inicialização, comunicação Frontend → proxy → Backend, sessão, CSRF, downloads e erros HTTP usando ambiente de teste autorizado.
- Garantir que `docker compose down` não apague dados externos; não criar volumes de banco sem decisão.

Critérios de aceite:
- Stack local sobe e encerra de forma previsível.
- Frontend consegue alcançar Backend pelo caminho documentado.
- Healthchecks refletem disponibilidade real, sem mascarar falhas.
- Backend mantém acesso ao Supabase externo sem expor credenciais.
- Migrations não são executadas automaticamente.
- Fluxo Backend-only anterior continua documentado ou possui migração explícita e testada.

### Fase 4 — Consolidação de CI/CD e artefatos

**Objetivo:** deixar os pipelines coerentes, rastreáveis e prontos para uma futura publicação, sem disparar deploy hospedado.

Estado existente a preservar:
- Backend CI executa lint OpenAPI e `./mvnw verify` com PostgreSQL efêmero.
- Frontend CI executa `npm ci`, typecheck, lint, testes, build e Playwright.
- Backend CD publica no GHCR somente após Backend CI bem-sucedida em push para `main`, identificando a imagem pelo SHA e mantendo `:main` como alias.

Atividades:
- Revisar filtros `paths` dos workflows para que mudanças em Dockerfiles, Compose, configuração de proxy, scripts e workflows acionem as validações pertinentes.
- Garantir que mudanças de infraestrutura não fiquem sem validação apenas porque os filtros atuais não as incluem.
- Avaliar build de imagem Frontend em CI como validação de artefato. Publicação GHCR da imagem Frontend é decisão separada e só deve ser adotada se houver consumidor real para ela.
- Preservar permissões mínimas, Actions fixadas em SHA, concorrência adequada e ausência de `pull_request_target` para executar código não confiável.
- Manter o vínculo entre commit validado e artefato produzido; não publicar artefato de SHA diferente do validado.
- Definir política de tags, retenção, rastreabilidade e tratamento de falhas.
- Documentar o modelo de integração Git da Vercel como alternativa nativa futura, sem conectar projeto nem autorizar publicação nesta fase.
- Se for necessário workflow manual futuro, documentar gates e aprovação; não criar gatilho que faça deploy automaticamente.

Critérios de aceite:
- CI executa as validações correspondentes às mudanças de infraestrutura.
- Build de imagens relevantes é reproduzível e validado.
- Artefatos são rastreáveis por SHA.
- Nenhuma pipeline desta fase publica aplicação em Render/Vercel.
- CD Backend existente permanece protegida pelo CI e sem credenciais de aplicação no build.

### Fase 5 — Preparação de configuração Render + Vercel + Supabase

**Objetivo:** deixar inventariadas e documentadas as configurações necessárias para futura hospedagem, sem provisionar ou publicar serviços.

#### Backend / Render

Preparar matriz de variáveis e origem dos valores:

| Variável | Preparação esperada | Observação |
|---|---|---|
| `DB_URL` | Secret/configuração privada do ambiente | URL JDBC do banco do ambiente de hospedagem; não reutilizar automaticamente Supabase Dev. |
| `DB_USERNAME` / `DB_PASSWORD` | Secrets | Usuário de runtime com privilégios mínimos; não usar credencial administrativa. |
| `EMAIL_PROVIDER` | Configuração | `noop` apenas em testes; envio real exige provedor aprovado e configuração válida. |
| `EMAIL_FROM` / `RESEND_API_KEY` | Remetente e secret, se Resend for adotado | Entrega real depende de domínio/remetente verificados e credenciais. |
| `APP_PUBLIC_URL` | Origem pública HTTPS do Frontend | Usada em links enviados por e-mail; preencher somente quando a origem estiver definida. |
| `CORS_ALLOWED_ORIGINS` | Lista explícita de origens canônicas | Mesmo com proxy same-origin no navegador, confirmar se o proxy encaminha o header `Origin`: o filtro CORS do Backend ainda pode validar/rejeitar a origem encaminhada. Não presumir que CORS é dispensável; não usar wildcard com credenciais. |
| `SERVER_FORWARD_HEADERS_STRATEGY` | `framework`, sujeito à validação do proxy | Preparação já introduzida pela PR #64. |
| `SESSION_COOKIE_SECURE` | `true` em HTTPS | Preparação já introduzida pela PR #64. |
| `SESSION_COOKIE_SAME_SITE` | `lax` como hipótese para same-origin | Confirmar com proxy real e testes; não adotar `None` sem necessidade. |
| `FLYWAY_ENABLED` | `false` por padrão | Migrations seguem procedimento separado, revisado e autorizado. |
| `FLYWAY_USERNAME` / `FLYWAY_PASSWORD` | Secrets separados das credenciais de runtime | Usados pelo perfil `migration` (`application-migration.properties`); não configurar no serviço normal de runtime. |
| `PORT` | Fornecida pela plataforma | Não fixar porta pública; aplicação já lê `PORT`. |

Também preparar:
- Serviço Render baseado na imagem GHCR e método de autenticação de registry, se o pacote permanecer privado.
- Política de instância única enquanto sessão/limitadores forem em memória.
- Health endpoint de referência: `/actuator/health` e readiness conforme suporte da plataforma.
- Comportamento de graceful shutdown e timeout de 30s, já preparado no Backend.
- Política de logs sem dados pessoais, tokens ou segredos.

#### Frontend / Vercel

Preparar:
- Root Directory: `frontend`.
- Build command: `npm run build` (confirmar compatibilidade com build configurado no projeto).
- Output Directory: `dist`.
- Node.js: linha 22, versão recomendada registrada em `frontend/.nvmrc`.
- `VITE_API_BASE_URL=/api/v1` para a estratégia same-origin; variável pública, nunca segredo.
- Rewrite/proxy futuro de `/api/:path*` para o serviço Render, preservando métodos, query, body, cookies, `Set-Cookie`, `X-XSRF-TOKEN`, status e headers relevantes. Validar também o tratamento de `Origin`, `Host`, `X-Forwarded-*`, `Content-Disposition` (downloads CSV) e o comportamento de cookies host-only; não definir `Domain` de cookie entre domínios de provedores diferentes.
- Preferir proxy same-origin para a sessão stateful do MVP. Uma chamada direta do browser entre domínios Vercel/Render exige revisão específica de `SameSite`, CORS com credenciais e restrições de cookies cross-site; não tratar como equivalente ao proxy.
- Sem cache indevido de respostas autenticadas/API.
- Headers de segurança e CSP em modo Report-Only inicialmente, após inventário real de recursos; não aplicar política bloqueante sem teste.
- Não comprar domínio próprio para o MVP; usar origens fornecidas pelos provedores inicialmente.

#### Supabase

- Definir banco/projeto separado para hospedagem, sem assumir que o projeto Dev será promovido.
- Inventariar versão/schema e estado de migrations antes de qualquer futura aplicação.
- Definir credenciais de runtime com privilégio mínimo e credenciais de migration separadas.
- Não executar SQL, migrations, alterações de schema, backup/restore ou operações destrutivas nesta iniciativa.

#### Critérios de aceite da Fase 5

- Matriz de variáveis, secrets, origem, responsável e ambiente documentada sem valores secretos.
- Topologia e fluxo de proxy descritos com limites e riscos.
- Configurações de Render/Vercel preparadas em documentação e arquivos versionáveis apenas quando não causarem provisionamento/publicação.
- Estratégia de sessão, CSRF, cookies, CORS, e-mail e migrations revisada.
- Nenhum serviço hospedado criado/ativado e nenhum deploy executado.

## 4. Dependências e coordenação com a Frente B

A Frente B segue seu próprio plano e branch. A infraestrutura não deve bloquear sua implementação local.

Pontos de coordenação:
- A variável `VITE_API_BASE_URL` e o caminho relativo `/api/v1` são compartilhados; evitar alterações concorrentes no cliente HTTP.
- A estratégia de proxy depende do comportamento final do cliente HTTP, cookies, CSRF e downloads; validar com fluxos reais quando a Frente B estiver integrada.
- Dockerfile/Compose podem ser desenvolvidos sem aguardar todas as telas, mas a validação full-stack final dependerá de rotas e fluxos existentes.
- Alterações de API/contrato ou CORS devem ser tratadas com o Backend e refletidas no OpenAPI/testes quando aplicável.
- Não usar mocks como evidência de conectividade real entre serviços; distinguir testes locais isolados, integração com Backend e deploy hospedado.

## 5. Fora do escopo — Fase 6 ou iniciativa posterior

Os itens abaixo **não estão autorizados nesta iniciativa**:

- Criar/conectar projetos Render ou Vercel.
- Publicar ou atualizar serviços hospedados.
- Fazer deploy de Backend, Frontend ou sistema integrado.
- Configurar domínio/DNS próprio ou comprar domínio.
- Aplicar migrations ou alterar banco Supabase compartilhado.
- Executar smoke tests em ambiente hospedado.
- Realizar validação operacional de e-mail com credenciais reais.
- Configurar backup/restore ou executar rollback em ambiente remoto.
- Declarar prontidão de produção ou apresentação final.

Uma etapa futura deverá ser planejada separadamente e autorizada explicitamente. Ela deverá incluir revisão funcional/E2E, segurança, secrets, banco/migrations, deploy, smoke tests, observabilidade e rollback.

## 6. Governança de Git e QA

- Antes de cada etapa: atualizar referências remotas e conferir `origin/main`; não trabalhar sobre uma base presumida.
- Usar branch/worktree dedicada para infraestrutura; não misturar commits da Frente B.
- Não executar `reset`, `clean`, rebase, merge ou exclusão destrutiva sem autorização explícita.
- Preservar arquivos locais não versionados e artefatos de ferramentas.
- PR pequena por fase/entrega, com escopo e evidências explícitas.
- Exigir CI aplicável verde e revisão humana antes do merge.
- Revisar o diff, permissões de Actions, secrets, conteúdo de imagens, tags e documentação.
- Não considerar documentação como prova de execução; registrar separadamente planejado, implementado e validado.

## 7. Critério de encerramento desta iniciativa

A iniciativa de preparação estará concluída quando as Fases 1–5 estiverem implementadas e revisadas, com:
- Docker Frontend validado localmente.
- Compose full-stack local validado, com Supabase externo e migrations desabilitadas.
- CI/CD coerente, com artefatos rastreáveis e sem deploy automático não autorizado.
- Configurações de Render/Vercel/Supabase documentadas e revisadas.
- Documentação central e status do repositório alinhados ao estado real.
- Nenhum deploy hospedado realizado.

**Conclusão das Fases 1–5 não significa que o Compasso foi implantado, que a integração E2E funcional está aprovada ou que o sistema está pronto para produção.**
