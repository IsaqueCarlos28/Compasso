# Plano de preparação de infraestrutura — Docker, Compose, CD e hospedagem

**Status:** Fases 1–5 integradas à `main` por squash na PR #65 (commit `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`, 27/11/2026). Backend CD executado com sucesso após o merge e imagem Backend publicada no GHCR por digest. Validação manual fullstack complementar (GHCR + Frontend Docker local + Supabase de desenvolvimento) registrada em 27/11/2026. **Deploy hospedado (Render/Vercel) não realizado.** Consulte também [CI-SETUP.md](CI-SETUP.md) para os workflows e evidências de execução.
**Data de referência:** 27/11/2026 (atualização pós-merge PR #65 e validação manual).
**Branch de planejamento original:** `docs/infrastructure-preparation-phases-1-5` (histórico de implementação).
**Base auditada inicial:** `main`, commit `bb7f7281fbf67534a05233b0bb4b782adf64f3ac` (PR #64 — preparação do Backend para hospedagem no Render).
**Limite explícito:** esta iniciativa prepara código, artefatos, pipelines e configuração para futura hospedagem. **Não inclui criar/ativar serviços hospedados, publicar a aplicação, executar migrations em banco compartilhado nem realizar deploy.** Integração funcional Frontend–Backend e prontidão de produção permanecem pendentes.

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
| Imagem Backend no GHCR | Implementada e publicada pós-merge PR #65 | `.github/workflows/backend-cd.yml` publica apenas `ghcr.io/isaquecarlos28/compasso-backend:sha-<commit>` após Backend CI bem-sucedida em push para `main`, com checkout do `head_sha` validado. Após merge da PR #65, Backend CD executou com sucesso e publicou `ghcr.io/isaquecarlos28/compasso-backend@sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205` (tag `sha-0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`). Sem tag mutável `:main`. |
| Docker Compose inicial | Implementado e validado localmente | PR #54; `compose.yaml` executa somente Backend e usa Supabase externo por `backend/.env`. Não contém Frontend, banco local, volumes ou serviço de migrations. |
| Preparação Backend para Render | Integrada | PR #64 / commit-base desta auditoria; propriedades configuráveis de cookies `Secure`/ `SameSite`, forwarded headers, graceful shutdown e testes HTTP reais de cookies. Isso não configura um serviço Render. |
| Frontend CI | Implementada | `.github/workflows/frontend-ci.yml` executa npm ci, typecheck, lint, Vitest, build e Playwright E2E. |
| Configuração de API no Frontend | Parcialmente preparada | Cliente usa base relativa `/api/v1` por padrão; `VITE_API_BASE_URL` pode sobrescrevê-la. Ainda não há proxy de hospedagem configurado. |
| Integração Vercel → Render | Planejada, não implementada | Não há `vercel.json`, projeto Vercel ou rewrite implementado. Os requisitos de proxy same-origin, cookies, CSRF e validações futuras estão consolidados na Fase 5 deste documento; não tratar a topologia como aprovada operacionalmente. |
| Docker Frontend | Integrado à `main` (PR #65); validado tecnicamente | `frontend/Dockerfile` multi-stage (Node 22.23.5-alpine + `nginx/nginx-unprivileged:1.30.8-alpine`, digest `sha256:637c35e46af7bc0dd3d3bcf7162e004e13ab3b370fde7cd416e2ac410b5a985a`), `frontend/.dockerignore`, `frontend/nginx.conf` com fallback SPA, cache de assets, `index.html` sem cache longo, headers de segurança e `/healthz`. Build, container, rotas/assets/headers/usuário não-root validados; Trivy 0.69.3: 0 HIGH/CRITICAL/MEDIUM/LOW após upgrade de `libxml2`, `libexpat`, `zlib` (validação 27/11/2026). Sem publicação GHCR, sem deploy hospedado. |
| Compose full-stack | Integrado à `main` (PR #65); validado localmente | `compose.yaml` preserva backend-only; `compose.fullstack.yaml` adiciona override full-stack com frontend perfil `fullstack`, proxy `/api/*`, rede padrão do Compose (DNS), healthchecks e `FLYWAY_ENABLED=false`; backend sem porta host no full-stack, sem `internal: true`. Validações locais 27/11/2026: backend-only, full-stack, proxy, 502 sem SPA quando backend indisponível, query string/POST+CSRF encaminhados. Validação manual complementar 27/11/2026: Backend GHCR por digest + Frontend local + Supabase de desenvolvimento, readiness `UP` e `/healthz` `ok`; integração funcional Frontend–Backend/chamadas reais `/api/`/operações de negócio no Supabase não testadas. Sem deploy/publicação. |
| CD Frontend / Vercel | Pendente | Não há pipeline de publicação do Frontend nem projeto Vercel conectado. |
| Deploy hospedado | Fora do escopo desta iniciativa | Não realizar nesta branch/plano. |

### 2.2 Observações e riscos identificados

- O `docs/development/CI-SETUP.md` preserva o histórico das entregas de CI/CD (PRs #52/#54). A versão existente na `main` no início desta revisão ainda continha cabeçalho e estados históricos apresentados como atuais; essa divergência foi corrigida nesta branch documental e a atualização é proposta nesta PR, sem atribuí-la retroativamente à PR #65.
- **Compose/consumo por digest (Fase 4, implementado na PR #65, integrado à `main`):** `compose.yaml` exige `BACKEND_IMAGE_DIGEST=sha256:<64hex>` (sem fallback para `:main`), referência operacional imutável do artefato. `BACKEND_IMAGE_TAG=sha-<40hex>` é opcional para rastreabilidade. Validação por `scripts/validate-backend-image-ref.*`. `.env.example` na raiz documenta as variáveis.
- **AUD-INF-01/race (Fase 4, implementado na PR #65, integrado à `main`):** `backend-cd.yml` publica somente `sha-<commit>` (sem tag mutável `:main`), eliminando a dependência de atualizar alias mutável. Publicação somente após Backend CI verde em `workflow_run` de push para `main`, com checkout de `github.event.workflow_run.head_sha`. Sem `workflow_dispatch`.
- **AUD-INF-02 (Fase 4, implementado na PR #65, integrado à `main`):** `infra-ci.yml` adiciona actionlint (digest fixado), builds Docker de Backend/Frontend (PR/push, sem push GHCR) e validação `docker compose config --quiet` para base e full-stack com placeholders seguros. Paths cobrem `backend/**`, `frontend/**`, `compose.yaml`, `compose.fullstack.yaml` e `.github/workflows/**`; suporta `workflow_dispatch` seguro (sem publicação).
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
- Alinhar `README.md`, `docs/development/CI-SETUP.md`, SPECs e este plano quando houver divergência material.
- Registrar decisões em aberto e dependências da Frente B.

Critérios de aceite:
- Estado descrito corresponde ao código e workflows integrados na `main`.
- Cada entrega declarada como concluída possui PR/commit e validação rastreável.
- Pendências e limites não são descritos como implementados.

**Resultado da revisão inicial — 27/11/2026:** Fase 1 foi concluída no escopo documental contra a base `main` em `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`. Naquela rodada, README, CI-SETUP, o retrato de status então existente e este plano foram revisados; foram corrigidas inconsistências de status do Compose e da sequência de execução, e esclarecido o uso da variável local do Frontend. A revisão pós-merge identificou que `CI-SETUP.md` ainda preservava cabeçalho/estados históricos como se fossem atuais; essa divergência está sendo corrigida nesta branch documental. Builds Docker, Compose full-stack, testes de proxy e validações em provedores foram executados nas fases posteriores, com evidências específicas abaixo. A estratégia de proxy same-origin permanece preferencial, mas não aprovada operacionalmente até os testes integrados de sessão, CSRF, cookies, headers e downloads.

### Fase 2 — Docker de produção do Frontend

**Objetivo:** construir e executar localmente uma imagem de produção do Frontend, sem alterar a forma hospedada de distribuição.

**Estado:** integrada à `main` pela PR #65 (squash, `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`). Implementada e validada tecnicamente na branch de planejamento em 27/11/2026 (correções pós-auditoria QA aplicadas). Sem publicação de imagem Frontend no GHCR, sem deploy hospedado.

#### Artefatos

- `frontend/Dockerfile`: multi-stage.
  - **Build:** `node:22.23.5-alpine` (alinhado a `.nvmrc`), `npm ci`, cópia apenas de arquivos necessários ao build (`package*.json`, tsconfigs, `vite.config.ts`, `vite-env.d.ts`, `playwright.config.ts`, `index.html`, `src/`, `tests/`) e `npm run build`. `tsc -b` no build inclui `tests` e `playwright.config.ts` conforme tsconfigs existentes.
  - **Runtime:** `nginx/nginx-unprivileged:1.30.8-alpine` (namespace oficial `nginx`, imagem estável), porta **8080**, usuário efetivo **uid 101 (nginx)**. Digest verificado no pull: `sha256:637c35e46af7bc0dd3d3bcf7162e004e13ab3b370fde7cd416e2ac410b5a985a`. Artefatos default do nginx removidos; apenas `dist/` e `nginx.conf` são copiados. Correção pós-auditoria: `apk upgrade --no-cache libxml2 libexpat zlib` aplicado no runtime para reduzir vulnerabilidades corrigíveis da base Alpine.
  - **Healthcheck Docker:** `wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1` (busybox wget disponível na imagem Alpine).
- `frontend/.dockerignore`: exclui `node_modules`, `dist`, cobertura, metadados Git/IDE, `.env`/`.env.*` (exceto `.env.example` não copiado pelo Dockerfile), artefatos Playwright, logs, temporários e arquivos de SO. `tests/` e `playwright.config.ts` permanecem no contexto porque o build TypeScript os referencia.
- `frontend/nginx.conf`: servidor estático em 8080, `server_tokens off`, fallback SPA via `try_files $uri $uri/ /index.html`, endpoint `/healthz` (200, `no-store`), `index.html` com `Cache-Control: no-cache`, `/assets/` com `public, max-age=31536000, immutable`, e headers `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`. CSP não foi adicionada por causa do script inline de tema em `index.html` e fontes externas do Google Fonts; HSTS não habilitado em HTTP local.

#### Decisões

- **Nginx unprivileged (correção pós-auditoria):** substituída a base `nginxinc/nginx-unprivileged:1.27.5-alpine` (série 1.27 fora de suporte; namespace `nginxinc` arquivado no Docker Hub) por `nginx/nginx-unprivileged:1.30.8-alpine` (namespace oficial `nginx`, stable, atualizado em 3 dias no Docker Hub no momento da verificação). Disponibilidade confirmada por `docker manifest inspect` e `docker pull`. Características verificadas: não-root (uid 101), porta 8080, PID em `/tmp/nginx.pid`, diretórios temporários/cache compatíveis.
- **Base de API preservada:** nenhuma `VITE_API_BASE_URL` foi passada no build; o bundle mantém o padrão relativo `/api/v1`. Variáveis `VITE_*` são públicas e embutidas no build; nenhum segredo foi usado.
- **Sem proxy backend:** o container serve apenas o Frontend estático. Ausência de proxy `/api/` é intencional na Fase 2; chamadas `/api/*` atualmente caem no fallback SPA e retornam `index.html` (200). O tratamento explícito de `/api/*` pertence à Fase 3, para evitar que chamadas de API sejam respondidas indevidamente pelo fallback SPA no Compose full-stack.

#### Comandos executados (evidência)

Validação frontend (workdir `frontend`, 27/11/2026, antes da correção pós-auditoria):
- `npm ci` — exit 0. A primeira tentativa excedeu o timeout da ferramenta, mas o processo concluiu e as dependências ficaram instaladas; execução repetida para garantir consistência, concluída com 0 vulnerabilidades.
- `npm run typecheck` — exit 0.
- `npm run lint` — exit 0, 2 warnings preexistentes em `src/features/agenda/components/LessonCreatePanel.tsx` e `src/pages/professor/ProfilePage.tsx` (`react-hooks/exhaustive-deps`).
- `npm run test:run` — na execução completa da suíte, foi observado um timeout em `tests/AgendaPage.c4.test.tsx` (“remarca aula via POST /remarcacao preservando identidade”, 5000ms). A execução isolada do arquivo passou (15/15). Demais testes passaram (118/119 na execução completa). Não foi realizada comparação com o SHA inicial, portanto a causa do timeout não foi determinada.
- `npm run build` — exit 0.
- `npm run test:e2e` — 18 passed (Playwright, preview Vite; compatível com o artefato de build).

Docker pós-auditoria (raiz do repositório, código validado no working tree desta branch, base de commit `9964513`):
- `docker manifest inspect nginx/nginx-unprivileged:1.30.8-alpine` — manifesto disponível.
- `docker pull nginx/nginx-unprivileged:1.30.8-alpine` — digest `sha256:637c35e46af7bc0dd3d3bcf7162e004e13ab3b370fde7cd416e2ac410b5a985a`.
- `docker build -f frontend/Dockerfile -t compasso-frontend:phase2 ./frontend` — exit 0.
- `docker run -d --name compasso-frontend-phase2 -p 8082:8080 compasso-frontend:phase2` — container iniciado, status `healthy`.
- `docker rm -f compasso-frontend-phase2` — limpeza após validação.

#### Validação do container (pós-auditoria)

- **Disponibilidade:** `GET /healthz` => 200; `GET /` => 200.
- **Rotas SPA:** `/login`, `/cadastro`, `/agenda`, `/app`, `/p/algum-slug` => 200. Rota inexistente `/rota-inexistente` retornou `index.html` (200), permitindo tratamento pelo React Router.
- **API sem proxy (esperado na Fase 2):** `GET /api/v1/health` retornou 200 com `index.html` (fallback SPA); comportamento registrado como limitação/pendência de Fase 3.
- **Assets:** CSS/JS reais gerados pelo build (`/assets/index-D1_3y4x7.js`, `/assets/index-CJ5rvF79.css`) retornaram 200.
- **Headers/cache:** `index.html` com `Cache-Control: no-cache`; assets com `public, max-age=31536000, immutable`; `/healthz` com `Cache-Control: no-store`; security headers presentes (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`); `Server: nginx` sem versão; sem HSTS.
- **Usuário efetivo:** `uid=101(nginx) gid=101(nginx)`.
- **Imagem:** `compasso-frontend:phase2` — **93,004,617 bytes (~88.7 MiB)**; Id `sha256:cb2ec36ed4b01af9a0c81fe14637dbf93befc0b54f1893d7c680ae302968a08e`.
- **Inspeção:** sem arquivos `.env*` no filesystem do container; sem `node`, `npm`, `/app` ou `/workspace` no runtime; `Config.Env` sem `VITE_API_BASE_URL`/segredos; bundle contém `/api/v1` e não contém `localhost:8080`.
- **Logs:** startup nginx normal, sem erros/warn/crit/alert relevantes.

#### Verificação de vulnerabilidades (pós-auditoria)

- **Ferramenta:** Trivy 0.69.3 (container `aquasec/trivy:0.69.3`, cache em volume `trivy-cache`).
- **Comando principal:** `docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v trivy-cache:/root/.cache/trivy aquasec/trivy:0.69.3 image --no-progress compasso-frontend:phase2`
- **Escopo:** varredura da imagem final (OS Alpine 3.24.4 e artefatos presentes na imagem). Trivy reportou `Number of language-specific files: 0`; secrets não reportados como achados no resumo.
- **Resultado inicial (antes do upgrade de pacotes):** 6 HIGH, 0 CRITICAL em `libxml2` (2.13.9-r3; correções 2.13.9-r4/r5). Varredura completa adicional mostrou 4 MEDIUM (3 `libexpat`, 1 `zlib`), 0 HIGH, 0 CRITICAL.
- **Correção aplicada:** `apk upgrade --no-cache libxml2 libexpat zlib` no runtime stage.
- **Resultado final:** `Total: 0 (UNKNOWN: 0, LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0)`. Scan HIGH/CRITICAL também retornou 0.
- **Limitações:** análise depende do banco de vulnerabilidades do Trivy no momento da execução; não substitui SBOM/scan contínuo em CI; Trivy 0.69.3 avisou disponibilidade de 0.76.2. Docker Scout não pôde ser usado por exigir login Docker.

#### Limitações

- Validação executada localmente com Docker Desktop/WSL2; não representa validação em Vercel/Render.
- O timeout observado em `AgendaPage.c4.test.tsx` na execução completa do Vitest não teve causa determinada (sem comparação com SHA inicial); não foi alterado teste/timeout.
- CSP não adicionada para evitar bloqueio do script inline de tema e fontes externas já presentes no frontend.
- `/api/*` cai no fallback SPA na Fase 2 por ausência de proxy; tratamento explícito fica para Fase 3.
- **Estado histórico ao final da Fase 2 (antes das Fases 3/4):** Compose full-stack, proxy `/api/*` e publicação GHCR ainda estavam pendentes. **Estado atual:** Compose full-stack e proxy `/api/*` foram implementados/validados na Fase 3 e integrados à `main` pela PR #65; Backend CD executou após merge da PR #65 e imagem foi publicada no GHCR. **Permanece pendente:** deploy hospedado (Render/Vercel) e integração funcional Frontend–Backend.

**Não faz parte desta fase:** publicar imagem Frontend no GHCR ou fazer deploy Vercel.

### Fase 3 — Docker Compose full-stack local

**Objetivo:** permitir executar Frontend e Backend juntos localmente, mantendo Supabase como banco externo.

**Estado:** integrada à `main` pela PR #65 (squash, `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`). Implementada e validada tecnicamente na branch de planejamento em 27/11/2026. Validação manual complementar 27/11/2026 registrada com Backend GHCR por digest + Frontend Docker local + Supabase de desenvolvimento (readiness/healthz OK; integração funcional não testada). Sem deploy hospedado.

#### Arquitetura implementada

```text
Navegador
   |
   | http://localhost:8080 (origem única)
   v
Frontend (Nginx unprivileged + React SPA, serviço compose `frontend`)
   |
   | /api/* (rede padrão do Compose, DNS: http://backend:8080)
   v
Backend (Spring Boot, serviço compose `backend`, :8080 interno)
   |
   v
Supabase PostgreSQL externo (configurado por backend/.env)
```

- **Rede:** rede padrão do Compose (`compasso-bootstrap_default`), com resolução por DNS de nome de serviço. O backend não publica porta no host no modo full-stack, mas mantém conectividade de saída necessária ao Supabase. Ausência de publicação de porta no host não significa isolamento completo de rede; `internal: true` não foi usado para não prejudicar essa conectividade.
- **Frontend:** build local `./frontend/Dockerfile`, imagem `compasso-frontend:fullstack-local`, perfil `fullstack`.
- **Backend:** `ghcr.io/isaquecarlos28/compasso-backend@${BACKEND_IMAGE_DIGEST}` onde `BACKEND_IMAGE_DIGEST=sha256:<64hex>` é obrigatório (sem fallback para `:main`). Digest = identificador imutável do artefato; tag `sha-<commit>` = rastreabilidade do commit de origem.
- **Banco:** Supabase externo via `backend/.env`; sem PostgreSQL local, sem volumes, sem migrations automáticas.

#### Modos de execução

| Modo | Comando | Portas host | Observação |
|---|---|---:|---|
| Backend-only (preservado) | `docker compose -f compose.yaml up -d` | Backend `8080:8080` | Fluxo existente; não depende do frontend. |
| Full-stack | `docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --build` | Frontend `8080:8080` | Origem única; backend sem porta host publicada (`ports: !reset []` no override). |

**Decisão de composição:** foi usado `compose.fullstack.yaml` como override. Isso preserva `docker compose up` (backend-only) sem alteração de comportamento e evita conflito de porta 8080. A preferência inicial de `docker compose --profile fullstack up` sem arquivo extra não foi adotada porque o backend publica 8080 no modo default; remover essa porta no fullstack requer override explícito. O comando full-stack documentado é o caminho suportado. **Versão mínima:** Docker Compose v2.24.4+ (recomendado), pois o override usa `ports: !reset []`; verificar com `docker compose version`.

#### Configuração e segurança

- **Env/secrets:** backend usa `backend/.env` (local, não versionado, já ignorado por `.gitignore`). Não foram criadas credenciais. Compose exibe variáveis resolvidas em `config`; evidências foram coletadas com `--quiet`/filtros para evitar exposição de segredos.
- **Migrations:** `FLYWAY_ENABLED=false` no compose base e no override full-stack.
- **CORS/origem:** override full-stack define `CORS_ALLOWED_ORIGINS=http://localhost:8080` e `APP_PUBLIC_URL=http://localhost:8080` para a origem única local. `Origin` não é reescrito pelo Nginx.
- **Forwarded headers:** `SERVER_FORWARD_HEADERS_STRATEGY=framework` no override full-stack; Nginx encaminha `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-Port`.
- **Cookies/CSRF:** `SESSION_COOKIE_SECURE=false`, `SESSION_COOKIE_SAME_SITE=lax` no full-stack local HTTP. `Set-Cookie` e `X-XSRF-TOKEN`/`XSRF-TOKEN` foram preservados nas respostas proxied observadas. Não foi declarada aprovação integral de sessão/CSRF ponta a ponta com escrita persistente.
- **Proxy `/api/*`:** `location /api/` com `proxy_pass` para `backend:8080`; DNS Docker resolvido em request time (`resolver 127.0.0.11`, variável). `/api/*` não cai no fallback SPA; backend indisponível retorna 502 do Nginx, não `index.html` 200.
- **SPA fallback:** preservado para rotas React (`/`, `/login`, `/agenda`, `/p/:slug`, etc.). `/healthz` continua sendo respondido pelo frontend.

#### Healthchecks e dependências

- **Backend:** `curl -fsS http://localhost:8080/actuator/health/readiness` (curl presente na imagem GHCR atual). `start_period 30s`, `interval 10s`, `timeout 5s`, `retries 12`.
- **Frontend:** HEALTHCHECK do Dockerfile (`wget` busybox em `/healthz`).
- **Dependência:** frontend `depends_on: backend: condition: service_healthy` no full-stack.
- **Limitação:** `depends_on` saudável não garante prontidão funcional de domínio; frontend `/healthz` permanece saudável mesmo com backend indisponível (semântica do frontend). A saúde full-stack deve ser interpretada pelos dois containers.

#### Testes executados (27/11/2026)

| Teste | Comando/ação | Resultado | Evidência |
|---|---|---|---|
| Config base | `docker compose -f compose.yaml config --quiet` | OK | exit 0 |
| Config full-stack | `docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack config --quiet` | OK | exit 0; inspeção filtrada confirmou portas/env/profile/depends_on |
| Backend-only up | `docker compose -f compose.yaml up -d` | OK | container `compasso-bootstrap-backend-1` healthy, `0.0.0.0:8080->8080/tcp` |
| Backend-only health | `curl http://localhost:8080/actuator/health` e `/readiness` | OK | 200 / `{"status":"UP"}` |
| Backend-only Flyway | inspeção env + logs | OK | `FLYWAY_ENABLED=false`; sem logs Flyway |
| Backend-only down | `docker compose -f compose.yaml down` | OK | container e rede removidos |
| Full-stack up | `docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --build` | OK | frontend built, backend healthy, frontend healthy |
| SPA/health frontend | GET `/`, `/login`, `/agenda`, `/p/algum-slug`, `/healthz` | OK | todos 200 |
| Proxy API real segura | GET `/api/v1/auth/me` | OK | 401 `application/problem+json` do backend, não SPA |
| API inexistente | GET `/api/v1/nao-existe` | OK | 401 do backend (rota não pública/autenticada), sem HTML SPA |
| Query string | GET `/api/v1/publico/nao-existe?foo=bar&x=1` | OK | 404 Problem Details; log nginx mostrou query preservada |
| Método/corpo/CSRF | POST `/api/v1/auth/login` com cookie XSRF-TOKEN e header `X-XSRF-TOKEN` | OK | 400 Problem Details do backend (`MALFORMED_JSON` por payload de teste), comprovando encaminhamento método/corpo/headers |
| Backend indisponível | `stop backend` + GET `/api/v1/auth/me` | OK | 502 Bad Gateway do Nginx; `/healthz` 200; `/login` 200 |
| Encerramento full-stack | `... down` | OK | containers e rede removidos; sem containers órfãos do projeto |

#### Limitações

- Validação local com Docker Desktop/WSL2 e credenciais locais existentes; não valida hospedagem Vercel/Render.
- Não foram executados testes de escrita persistente, autenticação com conta real, downloads CSV autenticados ou fluxos completos de sessão/CSRF autenticada. Isso fica para estabilização/Fase 5 conforme autorização e ambiente.
- Backend healthcheck depende de `curl` presente na imagem GHCR atual; se a imagem mudar, revisar healthcheck.
- `CORS_ALLOWED_ORIGINS` no override full-stack é fixado para `http://localhost:8080`; cenários com múltiplas origens locais exigem ajuste consciente.
- `X-Forwarded-Port` usa `$server_port` (8080 no container); adequado ao mapeamento 8080:8080 documentado.
- Tag mutável `:main` não é publicada pelo Backend CD nem usada por padrão no Compose; defina `BACKEND_IMAGE_DIGEST=sha256:<64hex>` (digest publicado) e, opcionalmente, `BACKEND_IMAGE_TAG=sha-<40hex>` para rastreabilidade. Valide com `scripts/validate-backend-image-ref.*`.

#### Validação operacional manual complementar (27/11/2026)

Evidência operacional manual reportada (não é deploy, não altera o escopo das fases 1–5):

- **Commit:** `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53` (PR #65).
- **Imagem Backend:** `ghcr.io/isaquecarlos28/compasso-backend@sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205`.
- **Comando:** `docker compose -p compasso-supabase-test -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --no-build backend frontend` (após pull do Backend e build separado do Frontend).
- **Resultado observado:** `compasso-supabase-test-backend-1 Healthy`, `compasso-supabase-test-frontend-1 Started`; backend `Up ... (healthy)`, readiness `{"status":"UP"}` via `/actuator/health/readiness`; frontend `Up ... (healthy)`, porta `0.0.0.0:8080->8080/tcp`, `/healthz` retornou `ok`.
- **Supabase:** configuração efetiva do container apontando para Supabase de desenvolvimento confirmada; sem credenciais/URL JDBC/secrets registrados. Não houve teste independente de leitura/escrita/negócio no banco.
- **Não testados:** integração funcional Frontend–Backend, chamadas reais ao proxy `/api/`, operações reais de leitura/escrita no Supabase. A classificação detalhada das validações manuais está registrada na seção **Fase 3 — Validação operacional manual complementar** deste plano.

### Fase 4 — Consolidação de CI/CD e artefatos

**Objetivo:** deixar os pipelines coerentes, rastreáveis e prontos para uma futura publicação, sem disparar deploy hospedado.

**Estado:** integrada à `main` pela PR #65 (squash, `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`). Implementada e validada na branch de planejamento em 27/11/2026; checks de PR executados no GitHub Actions. Após merge, Backend CD executou com sucesso e publicou imagem Backend no GHCR por digest. Proteção de branch/tags GHCR e políticas externas permanecem pendentes. Sem deploy hospedado, sem publicação Frontend GHCR, sem alterações no Supabase/migrations.

#### Implementação

- **`backend-ci.yml` (preservado):** lint OpenAPI e `./mvnw --batch-mode --no-transfer-progress verify` com Java 21 e PostgreSQL 17.11 via Testcontainers. Sem `-DskipTests`.
- **`infra-ci.yml` (novo):** PR/push `main` para `backend/**`, `frontend/**`, `compose.yaml`, `compose.fullstack.yaml`, `.env.example`, `scripts/**`, `.github/workflows/**`, e `workflow_dispatch` para validação manual segura (sem publicação). Jobs: `actionlint` 1.7.7 fixado por digest, build Docker Backend/Frontend (sem push), validação de formato de referência de imagem (`scripts/validate-backend-image-ref.sh`) e `docker compose config --quiet` para base e full-stack com placeholders seguros (`backend/.env.example` + `BACKEND_IMAGE_DIGEST/TAG` fictícios). Não inicia containers, não executa migrations, não conecta ao Supabase.
- **`backend-cd.yml` (corrigido):** dispara apenas em `workflow_run` do Backend CI (`completed`, `main`, `event=push`, `conclusion=success`), faz checkout do `github.event.workflow_run.head_sha` e publica **somente** `ghcr.io/isaquecarlos28/compasso-backend:sha-<commit>`. Não publica tag mutável `:main`, eliminando a dependência de atualização de alias mutável e a TOCTOU associada. Registra digest do registry no step summary. Sem `workflow_dispatch`.
- **`frontend-ci.yml` (preservado):** validações existentes mantidas. Docker Frontend coberto pela Infra CI.
- **Compose/consumidores:** `compose.yaml` exige `BACKEND_IMAGE_DIGEST=sha256:<64hex>` (sem fallback para `:main`); `BACKEND_IMAGE_TAG=sha-<40hex>` opcional para rastreabilidade. `scripts/validate-backend-image-ref.*` rejeita valores ausentes/vazios/inválidos. `.env.example` na raiz documenta variáveis. READMEs e docs atualizados.
- **AUD-INF-08:** `backend/Dockerfile` mantém `-DskipTests` no empacotamento; Backend CI executa testes completos; Infra CI valida build Docker.

#### Rastreabilidade e operação

- **Tag publicada:** `sha-<commit>` (rastreável, identifica commit de origem). Imutabilidade efetiva da tag depende de política do registry configurada/comprovada (pendência externa).
- **Digest:** `sha256:<digest>` é o identificador imutável do artefato publicado; recuperar no summary do job Backend CD (`Image digest`) ou via `docker buildx imagetools inspect ghcr.io/isaquecarlos28/compasso-backend:sha-<commit>`.
- **Executar Compose (operacional):** `BACKEND_IMAGE_DIGEST=sha256:<64hex> docker compose -f compose.yaml up -d` (ou definir em `.env` na raiz a partir de `.env.example`) após validar com `scripts/validate-backend-image-ref.*`.
- **Atualizar versão:** definir novo `BACKEND_IMAGE_DIGEST` para o digest publicado, validar, `docker compose pull backend`, recriar container. Opcionalmente registrar `BACKEND_IMAGE_TAG=sha-<40hex>` para rastreabilidade.
- **Concorrência:** `backend-cd-main`, `cancel-in-progress: false`. Execuções para SHAs diferentes publicam tags diferentes; mesma tag SHA pode ser reempurrada (conteúdo esperado idêntico para mesmo SHA). Proteção de tag no GHCR não foi configurada nesta tarefa.

#### Permissões e segurança

- `contents: read` por padrão; `packages: write` apenas no job de publicação Backend CD.
- Actions fixadas por SHA; sem `pull_request_target`.
- PRs não publicam imagens GHCR. Frontend não publicado no GHCR.
- Sem segredos em builds/logs; compose validation usa placeholders.

#### Limitações

- Execução pós-merge do Backend CD e publicação GHCR foram observadas após a PR #65 (imagem por digest registrada neste documento/auditoria). Monitoramento contínuo, retenção e comportamento operacional de longo prazo permanecem dependentes do ambiente GitHub/GHCR.
- Imutabilidade efetiva de tag no GHCR depende de configuração externa não comprovada aqui.
- Obrigatoriedade de checks por branch protection depende de configuração no GitHub.
- Compose validation é estrutural; não prova runtime/Supabase/migrations.

### Fase 5 — Preparação de configuração Render + Vercel + Supabase

**Objetivo:** deixar inventariadas e documentadas as configurações necessárias para futura hospedagem, sem provisionar ou publicar serviços.

#### Backend / Render

Preparar matriz de variáveis e origem dos valores:

| Variável | Preparação esperada | Observação |
|---|---|---|
| `DB_URL` | Secret/configuração privada do ambiente | URL JDBC do banco do ambiente de hospedagem; não reutilizar automaticamente Supabase Dev. |
| `DB_USERNAME` / `DB_PASSWORD` | Secrets | Usuário de runtime com privilégios mínimos; não usar credencial administrativa. |
| `EMAIL_PROVIDER` | Configuração obrigatória | `noop` para desenvolvimento/testes sem envio real; `resend` ou `smtp` quando o ambiente precisar enviar e-mails. A seleção é explícita, sem fallback silencioso. |
| `EMAIL_FROM` | Remetente | Obrigatório para Resend/SMTP; usar endereço autorizado pelo provedor. |
| `RESEND_API_KEY` | Secret, somente Resend | Exigida quando `EMAIL_PROVIDER=resend`; entrega para destinatários arbitrários depende de domínio verificado. |
| `SMTP_HOST`, `SMTP_PORT` | Configuração, somente SMTP | Para Gmail, `smtp.gmail.com` e porta `587` (STARTTLS) ou `465` (SSL implícito). |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | Secrets, somente SMTP | Para Gmail, usar senha de aplicativo; não usar a senha normal da conta. |
| `SMTP_CONNECT_TIMEOUT_MS`, `SMTP_READ_TIMEOUT_MS`, `SMTP_WRITE_TIMEOUT_MS` | Configuração opcional, somente SMTP | Timeouts do adaptador SMTP; consultar `.env.example` e README do Backend para valores padrão. |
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
- Headers de segurança e CSP em modo Report-Only inicialmente, após inventário real de recursos; não aplicar política bloqueante sem teste. Para a primeira configuração Vercel, avaliar `Referrer-Policy: strict-origin-when-cross-origin` e `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Construir a CSP considerando o script inline de bootstrap do tema e Google Fonts (`fonts.googleapis.com`/`fonts.gstatic.com`).
- HSTS somente depois de confirmar HTTPS ponta a ponta; começar com `max-age=300`, sem `includeSubDomains` e sem `preload`.
- Não comprar domínio próprio para o MVP; usar origens fornecidas pelos provedores inicialmente.

**Validações obrigatórias antes de considerar a integração funcional:**
- Login, logout, sessão expirada e requisições autenticadas com cookies preservados pelo proxy.
- CSRF em POST/PATCH/DELETE, com cookie `XSRF-TOKEN` e header `X-XSRF-TOKEN`.
- Downloads CSV e preservação de `Content-Disposition`/headers de resposta.
- Problem Details, `X-Request-Id` e respostas 401/403/404/5xx atravessando o proxy.
- Confirmar que o frontend implantado não faz chamadas absolutas diretas ao Render, que o tráfego usa HTTPS e que não há mixed content.
- Confirmar forwarded headers, `request.isSecure()`, cookies `Secure`/`SameSite` e ausência de cache indevido em respostas autenticadas/API.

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
