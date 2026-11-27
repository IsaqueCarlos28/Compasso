# Auditoria crítica do plano de infraestrutura — Fases 1–5

**Data da auditoria inicial:** 27/11/2026  
**Atualização deste documento:** 27/11/2026 (pós-merge da PR #65 e validação operacional manual; checks da PR validados no SHA `82f2bb2501dd7366ffa89ab8a772281b2a88be7f`; Backend CD pós-merge e imagem GHCR por digest confirmados). Revisão documental complementar na branch `docs/infra-fullstack-supabase-validation-evidence`.
**Branch auditada:** `docs/infrastructure-preparation-phases-1-5`  
**Base da comparação:** `main` em `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`  
**Escopo:** consistência do plano com arquivos/workflows existentes, riscos arquiteturais, gates de CI/CD e critérios de aceite.  
**Limite:** a auditoria inicial foi documental/estática. As atualizações posteriores incorporam evidências específicas: checks da PR #65, execução pós-merge do Backend CD, publicação da imagem GHCR por digest e validação manual de pull/Compose full-stack com Supabase de desenvolvimento. Essas evidências não comprovam configuração externa de proteção do GitHub/GHCR, runtime hospedado, integração funcional Frontend–Backend, operações de negócio no Supabase ou deploy.

## 1. Resultado executivo

**Resultado original (27/11/2026): APROVAÇÃO CONDICIONAL.**  
**Estado atual (atualização pós-merge PR #65, 27/11/2026):** AUD-INF-01 e AUD-INF-02 foram corrigidos em código/workflows. A Infra CI e os demais checks da PR #65 executaram com sucesso no SHA `82f2bb2501dd7366ffa89ab8a772281b2a88be7f` (seção 6). Após merge por squash em `main` (`0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`), o Backend CD executou com sucesso e publicou a imagem Backend no GHCR por digest imutável (`sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205`, tag `sha-0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`). Uma validação operacional manual complementar (seção 8) confirmou pull por digest, Compose fullstack com Supabase de desenvolvimento, readiness `UP` e frontend `/healthz` `ok`. Permanecem pendentes: proteções externas GitHub/GHCR, runtime hospedado Vercel/Render, integração funcional Frontend–Backend/proxy `/api/`, e operações reais de negócio no Supabase.

A direção planejada foi implementada nas Fases 1–5 e integrada pela PR #65: Docker Backend/Frontend, Compose backend-only/full-stack, CI/CD e documentação de preparação Render/Vercel/Supabase. A implementação não inclui provisionamento nem deploy hospedado; a validação operacional manual posterior está limitada aos itens explicitados na seção 8.

## 2. Achados

### AUD-INF-01 — Backend CD manual pode publicar sem CI verde para o mesmo SHA

**Severidade original: Alta**  
**Status atual: Corrigido em código/workflow e validado pós-merge.** Backend CI e Infra CI da PR #65 passaram no SHA `82f2bb2`; após merge por squash em `main` (`0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`), o Backend CD executou com sucesso e publicou a imagem por digest (`sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205`). Proteções externas de branch/tags GHCR permanecem pendentes.

Evidência original (auditoria inicial):
- `.github/workflows/backend-cd.yml` permitia `workflow_dispatch`.
- A condição do job aceitava execução manual quando `github.ref == refs/heads/main`.
- Nesse caminho, o workflow fazia checkout de `github.sha`, mas não consultava nem exigia uma execução bem-sucedida de Backend CI para esse mesmo SHA.

Correção implementada:
- `workflow_dispatch` removido de `.github/workflows/backend-cd.yml`.
- Publicação somente em `workflow_run` do Backend CI com `event=push`, `head_branch=main`, `conclusion=success`.
- Checkout do `github.event.workflow_run.head_sha`.
- Publicação apenas da tag rastreável `sha-<commit>`; digest registrado no step summary; sem tag mutável `:main`.

Pendências externas / não comprovadas:
- Proteção de branch/checks obrigatórios no GitHub.
- Política de imutabilidade/proteção/retenção de tags no GHCR e permissões do pacote.
- Monitoramento contínuo/operacional do ciclo de publicação (execução pós-merge inicial já observada).

### AUD-INF-02 — Mudanças de infraestrutura não têm cobertura de CI suficiente

**Severidade original: Alta**  
**Status atual: Corrigido em código/workflows e validado em execução real da Infra CI da PR #65 no SHA `82f2bb2` (run `46030893420`: ambos os builds Docker e validação Compose passaram).**

Evidência original (auditoria inicial):
- Backend CI não executava `docker build` em PR.
- Frontend CI não construía imagem Docker.
- `compose.yaml` não aparecia nos filtros dos workflows.
- Mudanças de infra podiam passar sem validação de artefato/Compose.

Correção implementada:
- Adicionado `.github/workflows/infra-ci.yml` (PR/push `main` + `workflow_dispatch` seguro) com: actionlint (digest fixado), validação de formato de referência de imagem (`scripts/validate-backend-image-ref.*`), Docker build Backend e Frontend sem push, e `docker compose config --quiet` para base e full-stack com placeholders seguros.
- Path filters cobrem `backend/**`, `frontend/**`, `compose.yaml`, `compose.fullstack.yaml`, `.env.example`, `scripts/**`, `.github/workflows/**`.
- Backend CI e Frontend CI receberam paths adicionais para `compose.yaml`/`compose.fullstack.yaml`.

Pendências externas / não comprovadas:
- Configuração de checks obrigatórios/branch protection no GitHub.

### AUD-INF-03 — Referência a documento Vercel/Render não foi confirmada

**Severidade: Média**  
**Status atual: Parcialmente endereçado em documentação; integração hospedada continua pendente.** O plano `DEPLOYMENT-DOCKER-CD.md`, seção Fase 5, agora descreve a topologia pretendida e os riscos/itens de validação do proxy. Não existe, porém, um artefato independente `VERCEL-RENDER-INTEGRATION.md`, configuração Vercel (`vercel.json`) ou integração hospedada implementada.

Evidência original:
- O plano inicial apontava `docs/development/VERCEL-RENDER-INTEGRATION.md` como documentação existente.
- O arquivo não foi localizado nesse caminho na branch auditada. Também não foi encontrado nos caminhos alternativos consultados (`docs/deployment/` e nome `VERCEL-RENDER.md`).

Risco: a auditoria inicial atribui evidência documental que não foi comprovada.

Recomendação / limite atual:
- Tratar a Fase 5 como preparação documental, não como configuração ou integração operacional Vercel → Render.
- Manter a implementação do rewrite/proxy hospedado e seus testes de ponta a ponta como pendência de uma etapa futura autorizada.

### AUD-INF-04 — Proxy same-origin, CORS e cookies exigem teste de ponta a ponta

**Severidade: Alta**

Evidência:
- `frontend/src/services/api/client.ts` usa `VITE_API_BASE_URL`, com padrão `/api/v1`, `credentials: 'include'`, lê o cookie `XSRF-TOKEN` e envia `X-XSRF-TOKEN` em métodos não seguros.
- `backend/src/main/resources/application.properties` configura CORS com origens explícitas e credenciais, cookie de sessão/CSRF configurável (`Secure`, `SameSite`) e forwarded headers.
- A topologia proposta pretende encaminhar `/api/*` da origem Vercel para Render.

Risco: “same-origin no navegador” não prova que o Backend deixará de validar o header `Origin`. Se o proxy encaminhar esse header, a política CORS do Backend ainda poderá rejeitar a origem Vercel. Além disso, o fluxo de sessão depende de encaminhamento correto de `Set-Cookie`, cookie CSRF legível pelo JavaScript, métodos, query, body, status e downloads CSV.

Recomendação para Fases 3 e 5:
- Preferir proxy same-origin para o MVP stateful.
- Testar explicitamente encaminhamento de `Origin`, `Host`, `X-Forwarded-Proto`, `Set-Cookie`, `Cookie`, `X-XSRF-TOKEN`, `Content-Disposition` e respostas Problem Details.
- Definir política host-only de cookies; não definir `Domain` tentando compartilhar cookie entre domínios de provedores diferentes.
- Se for considerada chamada direta do browser entre Vercel e Render, tratar como arquitetura diferente, exigindo análise de CORS com credenciais, `SameSite=None; Secure` e restrições de cookies cross-site.
- O aceite precisa cobrir login, `/auth/me`, mutação protegida por CSRF, logout, sessão expirada e download CSV.

### AUD-INF-05 — Matriz de variáveis precisava incluir credenciais de migration

**Severidade: Média**  
**Status atual: Corrigido documentalmente na PR #65.** A matriz da Fase 5 inclui credenciais Flyway separadas das credenciais de runtime e restritas ao perfil `migration`.

Evidência original:
- `backend/src/main/resources/application.properties` usa `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `EMAIL_PROVIDER`, `EMAIL_FROM`, `APP_PUBLIC_URL`, `CORS_ALLOWED_ORIGINS`, `SERVER_FORWARD_HEADERS_STRATEGY`, `SESSION_COOKIE_SECURE`, `SESSION_COOKIE_SAME_SITE`, `FLYWAY_ENABLED` e `PORT`.
- `backend/src/main/resources/application-migration.properties` habilita Flyway e usa `FLYWAY_USERNAME` e `FLYWAY_PASSWORD`.
- O README do Backend identifica `RESEND_API_KEY` como necessária quando o provider é `resend`, e `EMAIL_FROM` obrigatório com esse provider.

Correção aplicada ao plano na branch de planejamento (integrada via PR #65):
- A matriz Fase 5 agora inclui `FLYWAY_USERNAME` e `FLYWAY_PASSWORD` como secrets separados das credenciais de runtime e restritos ao perfil `migration`.

Recomendação:
- Manter `FLYWAY_ENABLED=false` no serviço normal.
- Nunca configurar secrets de migration no serviço web de runtime.
- Documentar procedimento futuro separado, com revisão, backup/restore definido e autorização humana; esta iniciativa não executa migration.

### AUD-INF-06 — Estado da documentação de implementação estava desatualizado

**Severidade: Média**  
**Status atual: Corrigido documentalmente na PR #65.** `IMPLEMENTATION-STATUS.md` agora usa o SHA integrado `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`, registra a PR #64 e distingue preparação para Render de provisionamento/deploy.

Evidência original (antes da correção documental):
- `docs/development/IMPLEMENTATION-STATUS.md` declarava como commit de referência da `main` o SHA `e10df8d59c18e8dc8b655da10c89bfcb2f944cf7` (PR #62).
- A comparação atual da branch de planejamento contra `main` identifica a base `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`, posterior à integração da preparação Backend para Render (PR #64).
- O documento de status precisava incorporar explicitamente a evidência/escopo da PR #64 e alinhar sua fotografia de referência; essa correção foi integrada na PR #65.

Risco: documentos de status contraditórios podem levar a repetir trabalho ou tratar preparação Render como inexistente.

Recomendação original (executada na Fase 1):
- Atualizar o SHA de referência e registrar a PR #64 como preparação de código, sem sugerir que Render foi provisionado ou que houve deploy.
- Atualizar a sequência de próximas entregas para refletir a iniciativa de infraestrutura Fases 1–5 e a Frente B em paralelo.
- Manter a distinção entre GHCR (publicação de artefato), preparação de hospedagem e deploy efetivo.

### AUD-INF-07 — Compose atual depende de arquivo local obrigatório e usa tag mutável

**Severidade original: Média**  
**Status atual: Parcialmente endereçado em código/doc (Fases 3/4, integradas à `main` pela PR #65).** O Compose atual não usa mais `:main`; exige `BACKEND_IMAGE_DIGEST=sha256:<64hex>` sem fallback, valida a referência por `scripts/validate-backend-image-ref.*` e mantém o pré-requisito de `backend/.env` documentado. Healthcheck/readiness estão presentes. As evidências abaixo descrevem o estado original que motivou o achado, não o estado atual.

Evidência:
- `compose.yaml` usa `ghcr.io/isaquecarlos28/compasso-backend:main`.
- O serviço exige `./backend/.env` via `env_file`.
- O serviço define `FLYWAY_ENABLED=false`, mas não declara healthcheck, rede explícita ou política de restart.
- O README do Backend orienta criar `backend/.env` localmente; o arquivo não deve ser versionado.

Risco original: setup dependia do arquivo local e da tag mutável; a ausência de healthcheck dificultava distinguir container iniciado de API pronta. A parte da tag mutável e da ausência de healthcheck foi superada pelas alterações integradas à `main` pela PR #65; permanece o pré-requisito de `backend/.env`.

Recomendação para Fase 3:
- A recomendação de abandonar a tag mutável foi implementada: o Compose exige digest e aceita tag SHA opcional apenas para rastreabilidade.
- O pré-requisito de `backend/.env` permanece documentado; secrets não são inseridos em defaults.
- Healthcheck/readiness estão presentes na configuração atual.
- **Estado original (auditoria inicial, antes da publicação efetiva):** não inferir validação de pull/execução por digest real enquanto não houvesse digest efetivamente publicado.
- **Estado posterior (27/11/2026, seção 8):** pull por digest e execução do Compose full-stack com a imagem publicada foram validados manualmente em ambiente local com Supabase de desenvolvimento.
- **Limite que permanece:** essa validação não comprova integração funcional Frontend–Backend, chamadas reais de negócio/proxy `/api/*`, operações reais de negócio no Supabase nem deploy hospedado.

### AUD-INF-08 — Docker build atual não valida testes; isso precisa ser separado claramente

**Severidade original: Média**  
**Status atual: Endereçado (Fase 4).** Backend CI continua executando `mvn verify` completo; Infra CI constrói imagens Docker backend/frontend em PR/push sem publicar; `backend/Dockerfile` mantém `-DskipTests` no empacotamento (decisão documentada).

Evidência:
- `backend/Dockerfile` usa `-DskipTests` nas etapas de dependências e empacotamento.
- No estado original auditado, Backend CI executava Maven `verify`, mas não construía a imagem Docker em PR; a Infra CI adicionada na Fase 4 (PR #65, integrada à `main`) passou a validar o build Docker sem push.
- O fluxo de publicação GHCR constrói imagem após CI no push para `main`.

Risco: o Dockerfile pode quebrar em PR mesmo com Maven CI verde, e a falha só aparecer no fluxo de publicação após merge.

Recomendação:
- Fase 4 deve construir a imagem em PR sem publicar, além da suíte Maven.
- Não é necessário executar testes duas vezes dentro do Dockerfile; preservar separação entre testes de CI e empacotamento da imagem.

### AUD-INF-09 — Estratégia de imagem Frontend precisa ser proporcional à Vercel

**Severidade original: Baixa/Média**  
**Status atual: Alinhado (Fase 4).** Infra CI valida build Docker do Frontend sem push; nenhuma publicação de imagem Frontend no GHCR. Deploy Vercel permanece fora de escopo.

Evidência:
- A hospedagem planejada para o Frontend é Vercel, cujo fluxo natural é build do repositório e publicação de artefatos estáticos.
- Docker Frontend é necessário para Compose local, mas não existe consumidor de imagem Frontend definido para Render/GHCR.

Recomendação:
- Implementar Dockerfile Frontend para execução local/Compose.
- Usar build nativo da Vercel como estratégia de hospedagem futura, se mantida a topologia.
- Não publicar imagem Frontend no GHCR sem consumidor concreto; validar build Docker em CI, sem push.
- Não confundir imagem Docker local com artefato de deploy Vercel.

## 3. Verificações positivas

- Docker Backend usa build multi-stage, runtime Java 21 JRE e usuário não-root; o contexto GHCR é `./backend`.
- `.dockerignore` do Backend exclui `.env`, padrões `.env.*` (com exceção do exemplo), diretório `target`, arquivos locais e documentação desnecessária.
- Compose atual usa Supabase externo, não inclui banco local e fixa `FLYWAY_ENABLED=false`.
- Backend usa `DB_*` obrigatórias, `EMAIL_PROVIDER` obrigatório, `PORT` configurável, forwarded headers, graceful shutdown e probes Actuator.
- `application-migration.properties` separa usuário/senha Flyway das credenciais de runtime.
- Frontend usa Node 22.23.5 em `.nvmrc`; `package.json` declara Node `>=22.22.2 <23` e npm `>=10 <11`.
- O cliente HTTP usa base relativa `/api/v1` por padrão, envia cookies com `credentials: include`, lê o cookie CSRF e trata downloads via `Content-Disposition`.
- O plano não autoriza criar serviços, publicar aplicação ou executar migrations em banco compartilhado.

## 4. Correções realizadas nesta iniciativa / PR #65 (atualização)

### Corrigidas em código/workflows
- **AUD-INF-01:** `backend-cd.yml` sem `workflow_dispatch`; publicação somente após Backend CI verde para o mesmo SHA (`workflow_run`), checkout de `head_sha`, tag `sha-<commit>` e digest no summary; sem tag mutável `:main`.
- **AUD-INF-02:** `infra-ci.yml` adicionada com actionlint, validação de ref de imagem, Docker build backend/frontend sem push e compose config base/fullstack com placeholders; path filters ampliados.
- **Correção PR #65 (Buildx SHA):** `docker/setup-buildx-action` atualizado de `e468171a9de216ec0890500328b0a0e1d4f1ba35b` (inválido) para `e468171a9de216ec08956ac3ada2f0791b6bd435` (v3.11.1, tag oficial verificada) nos 3 usos (infra-ci backend, infra-ci frontend, backend-cd).

### Corrigidas apenas documentalmente
- Referência Vercel/Render não confirmada marcada como pendente (AUD-INF-03).
- Matriz Fase 5 inclui `FLYWAY_USERNAME`/`FLYWAY_PASSWORD`.
- Exigências de teste de proxy/cookies/CSRF/forwarded headers/downloads registradas (AUD-INF-04).
- Terminologia tag rastreável vs digest imutável alinhada; docs de CI/CD/Compose atualizadas.

### Pendências dependentes de configuração externa
- Proteção da branch `main`, required checks e regras de aprovação no GitHub.
- Política de imutabilidade/proteção/retenção de tags no GHCR e permissões do pacote.
- Monitoramento contínuo do ciclo Backend CD/publicação GHCR (execução pós-merge inicial observada; ver seções 5 e 8).

### Validações ainda não realizadas/comprovadas
- Smoke/runtime integrado completo com proxy hospedado real (Vercel/Render).
- Integração funcional Frontend–Backend através do proxy `/api/*` (chamadas reais de negócio, autenticação, CSRF ponta a ponta).
- Operações reais de leitura/escrita de negócio no Supabase (além de readiness/inicialização). Pull por digest e execução Compose fullstack com Supabase de desenvolvimento foram validados manualmente em 27/11/2026 (seção 8), sem cobrir esses itens.

## 5. Gate / status para revisão

- **AUD-INF-01:** correção do Backend CD e checks de CI da PR validados; execução pós-merge do `workflow_run` observada com sucesso e imagem publicada no GHCR por digest (ver seções 1 e 8). Proteções externas de branch/tags GHCR permanecem pendentes.
- **AUD-INF-02:** corrigido e validado pela Infra CI no run `46030893420`, incluindo os builds Docker Backend/Frontend sem push e validação Compose.
- **AUD-INF-03 (doc Vercel/Render):** permanece pendente de artefato/decisão consolidada.
- **AUD-INF-04 (proxy/sessão/CSRF/CORS):** permanece dependente de validação integrada.
- **AUD-INF-07 (Compose tag mutável):** superado pelo modelo atual com `BACKEND_IMAGE_DIGEST` obrigatório e sem fallback `:main`; rastreabilidade por `sha-<commit>` e digest.
- **Proteção de branch/required checks GHCR:** pendência externa, não comprovada por código.

## 6. Evidências de GitHub Actions

Os seguintes runs foram concluídos com sucesso para o commit `82f2bb2501dd7366ffa89ab8a772281b2a88be7f`:

- **Infra CI — run `46030893420`:** lint de workflows, build Docker Backend sem push, build Docker Frontend sem push e validação das configurações Compose; os quatro jobs passaram. Nos dois jobs Docker, o step `Set up Docker Buildx` foi concluído com sucesso.
- **Backend CI — run `46030893240`:** validação do contrato OpenAPI e `mvn verify` com PostgreSQL 17.11 passaram.
- **Frontend CI — run `46030893167`:** typecheck, lint, testes unitários/componentes, bundle de produção, instalação do Chromium e E2E passaram.

Links: [Infra CI](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893420) · [Backend CI](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893240) · [Frontend CI](https://github.com/IsaqueCarlos28/Compasso/actions/runs/46030893167).

A execução anterior da Infra CI (`46028108868`) falhou devido ao SHA inválido do Buildx; a execução posterior acima comprova que os dois jobs Docker passaram após a correção. Para esse SHA de PR (`82f2bb2`), o Backend CD não foi executado. Após o merge por squash da PR #65 em `main` (`0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`), o Backend CD executou com sucesso e publicou a imagem no GHCR por digest (`sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205`, tag `sha-0d189b6abd0b6905311b5dfd9cd7aad38c5fda53`), conforme evidência operacional reportada.

## 8. Validação operacional manual — Backend GHCR + Frontend Docker + Supabase

**Data da execução:** 27/11/2026
**Tipo:** validação operacional manual reportada (evidência complementar; não substitui validação automatizada/CI pós-merge nem deploy).

### Contexto
- **Commit de referência da infraestrutura:** `0d189b6abd0b6905311b5dfd9cd7aad38c5fda53` (PR #65 integrada à `main`).
- **Imagem Backend (digest imutável):** `ghcr.io/isaquecarlos28/compasso-backend@sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205`
- **Worktree de execução:** `C:\Users\jcmusic\Desktop\Isaque\Projetos\Compasso-Bootstrap`
- **Compose files:** `compose.yaml` + `compose.fullstack.yaml`
- **Profile:** `fullstack`

### Comandos / evidências reportadas

Inicialização (após pull do Backend por digest e build separado do Frontend; `--no-build` na subida):

```powershell
docker compose -p compasso-supabase-test -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --no-build backend frontend
```

Resultado reportado:

```text
Network compasso-supabase-test_default Created
Container compasso-supabase-test-backend-1 Healthy
Container compasso-supabase-test-frontend-1 Started
```

**Backend**
- Imagem efetiva: `ghcr.io/isaquecarlos28/compasso-backend@sha256:5644c9c2ce0638c59792d9859a23f567aae3ad237804fe4a5dc9433c17011205`
- Configuração efetiva de conexão: apontando para Supabase de desenvolvimento (destino verificado no ambiente do container; credenciais/URL JDBC/secrets não registrados).
- Estado observado: `Up 2 minutes (healthy)`
- Health check (dentro do container):

```powershell
docker compose -p compasso-supabase-test -f compose.yaml -f compose.fullstack.yaml --profile fullstack exec backend curl -fsS http://localhost:8080/actuator/health/readiness
```

Resposta:

```json
{"status":"UP"}
```

**Frontend**
- Imagem local: `compasso-frontend:fullstack-local`
- Estado observado: `Up About a minute (healthy)`
- Porta publicada: `0.0.0.0:8080->8080/tcp`
- Health check:

```powershell
Invoke-RestMethod http://localhost:8080/healthz
```

Resposta:

```text
ok
```

### Classificação das evidências

| Item | Resultado |
|---|---|
| Pull da imagem Backend por digest | PASS |
| Uso do digest no Compose | PASS |
| Ausência de build local do Backend | PASS |
| Configuração efetiva apontando para Supabase | PASS |
| Inicialização do Backend | PASS |
| Health check Backend | PASS |
| Build local do Frontend | PASS |
| Inicialização do Frontend | PASS |
| Health check Frontend | PASS |
| Execução simultânea dos dois containers | PASS |
| Integração funcional Frontend–Backend | NÃO TESTADA |
| Chamadas reais ao proxy `/api/` | NÃO TESTADAS |
| Operações reais de leitura/escrita no Supabase | NÃO TESTADAS |

### Limitações e interpretação

- **Supabase:** comprovou-se que a configuração efetiva do container aponta para o Supabase de desenvolvimento e que o Backend inicializou com readiness `UP`. **Não** foi realizado teste independente de leitura/escrita SQL ou operação de negócio no banco nesta rodada; o health check de readiness **não** é evidência de consulta SQL de negócio bem-sucedida.
- **Frontend:** comprovou-se build local, inicialização e `healthz`. O Frontend ainda está em desenvolvimento e a integração real com o contrato da API será realizada posteriormente. **Não** classificar integração Frontend–Backend como concluída; **não** classificar ausência de chamadas à API como falha desta validação; **não** declarar autenticação/operações de negócio testadas. A existência de configuração/proxy Nginx não equivale a integração funcional comprovada.
- **Escopo:** esta evidência não conclui deploy Render/Vercel, configuração de produção, integração funcional Frontend–Backend, nem testes de operações de negócio contra Supabase. Fases 1–5 permanecem com pendências externas/validações integradas.

## 9. Conclusão

As Fases 1–5 foram integradas à `main` pela PR #65. Os achados originais de alta severidade AUD-INF-01 e AUD-INF-02 foram corrigidos em código/workflows; a Infra CI, Backend CI e Frontend CI passaram no SHA registrado na seção 6. Isso valida os checks de PR e a construção das imagens sem publicação nesse fluxo. A seção 8 registra validação operacional manual complementar (Backend GHCR por digest + Frontend Docker local + Supabase de desenvolvimento) com readiness/healthz positivos.

**Não declarar as Fases 1–5 integralmente validadas ainda.** Permanecem pendentes a verificação de branch protection/required checks, as políticas e permissões do GHCR, os testes integrados de proxy/sessão/CSRF/CORS e hospedagem Vercel/Render, a integração funcional Frontend–Backend e operações reais de negócio no Supabase. A execução pós-merge do Backend CD e a validação manual pull/digest + Compose fullstack com Supabase de desenvolvimento (seção 8) já foram registradas.
