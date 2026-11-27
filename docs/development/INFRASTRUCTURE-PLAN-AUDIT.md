# Auditoria crítica do plano de infraestrutura — Fases 1–5

**Data:** 27/11/2026  
**Branch auditada:** `docs/infrastructure-preparation-phases-1-5`  
**Base da comparação:** `main` em `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`  
**Escopo:** consistência do plano com arquivos/workflows existentes, riscos arquiteturais, gates de CI/CD e critérios de aceite.  
**Limite:** revisão documental e estática do repositório. Não foram executados Docker builds, Compose, testes de runtime, Render ou Vercel nesta auditoria.

## 1. Resultado executivo

**Resultado: APROVAÇÃO CONDICIONAL — o plano ainda não deve ser considerado pronto para implementação sem incorporar as correções abaixo.**

A direção geral é válida: aproveitar Docker Backend, GHCR, Compose inicial e preparação Render já integrados; desenvolver Docker Frontend e Compose full-stack local; consolidar CI/CD e preparar variáveis/topologia sem executar deploy.

A auditoria encontrou um bypass no gate manual do Backend CD, lacunas de acionamento/validação da CI para artefatos de infraestrutura, uma referência documental inexistente no caminho citado e decisões de proxy/cookies/CORS que precisam de critérios de teste explícitos.

## 2. Achados

### AUD-INF-01 — Backend CD manual pode publicar sem CI verde para o mesmo SHA

**Severidade: Alta**

Evidência:
- `.github/workflows/backend-cd.yml` permite `workflow_dispatch`.
- A condição do job aceita execução manual quando `github.ref == refs/heads/main`.
- Nesse caminho, o workflow faz checkout de `github.sha`, mas não consulta nem exige uma execução bem-sucedida de Backend CI para esse mesmo SHA.
- O caminho automático `workflow_run` exige Backend CI concluída com sucesso, evento `push` e branch `main`; o caminho manual não tem o mesmo gate.

Risco: uma execução manual na `main` pode publicar imagem mesmo que o SHA atual não tenha passado pela CI (ou se a CI não tiver sido executada).

Recomendação para Fase 4:
- Preferencialmente remover `workflow_dispatch` se não houver necessidade operacional real; ou
- exigir uma execução CI bem-sucedida e associada ao SHA exato que será publicado, validando evento, branch, conclusão e `head_sha`.
- Adicionar teste/revisão estática do gate. Não descrever o CD manual como protegido pela CI até essa correção.

### AUD-INF-02 — Mudanças de infraestrutura não têm cobertura de CI suficiente

**Severidade: Alta**

Evidência:
- `.github/workflows/backend-ci.yml` filtra `backend/**`, `docs/api/**` e os próprios workflows Backend. Alterações em `backend/Dockerfile` acionam o workflow, mas o job executa lint OpenAPI e Maven `verify`; não executa `docker build` em Pull Request.
- `.github/workflows/frontend-ci.yml` filtra `frontend/**` e alguns documentos/workflows. Uma futura alteração em Dockerfile do Frontend acionará a CI existente, mas ela não constrói a imagem.
- `compose.yaml` na raiz não aparece nos filtros dos workflows atuais. Uma alteração apenas no Compose não aciona Backend CI nem Frontend CI.
- O plano de infraestrutura e documentação correlata também não estão cobertos de forma geral pelos filtros atuais.

Risco: PR pode alterar Compose, Dockerfiles ou proxy sem validar a construção/semântica do artefato correspondente; alterações isoladas em `compose.yaml` podem não iniciar nenhum workflow relevante.

Recomendação para Fase 4:
- Criar validação explícita de Docker build para Backend e Frontend em PR, sem publicar imagens.
- Validar Compose com `docker compose config` usando valores fictícios/placeholders seguros e sem exigir credenciais reais.
- Garantir que mudanças em `compose.yaml`, Dockerfiles, `.dockerignore`, scripts de infraestrutura, proxy e workflows acionem os checks corretos.
- Não depender apenas de filtros de paths estreitos; revisar também o comportamento quando workflows são ignorados para que PR não fique sem checks relevantes.

### AUD-INF-03 — Referência a documento Vercel/Render não foi confirmada

**Severidade: Média**

Evidência:
- O plano inicial apontava `docs/development/VERCEL-RENDER-INTEGRATION.md` como documentação existente.
- O arquivo não foi localizado nesse caminho na branch auditada. Também não foi encontrado nos caminhos alternativos consultados (`docs/deployment/` e nome `VERCEL-RENDER.md`).

Risco: a auditoria inicial atribui evidência documental que não foi comprovada.

Recomendação:
- Não declarar integração Vercel → Render como “documentada” até existir um artefato real e revisado.
- Especificar a arquitetura/proxy na Fase 5 e manter o estado como decisão pendente até então.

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

Evidência:
- `backend/src/main/resources/application.properties` usa `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `EMAIL_PROVIDER`, `EMAIL_FROM`, `APP_PUBLIC_URL`, `CORS_ALLOWED_ORIGINS`, `SERVER_FORWARD_HEADERS_STRATEGY`, `SESSION_COOKIE_SECURE`, `SESSION_COOKIE_SAME_SITE`, `FLYWAY_ENABLED` e `PORT`.
- `backend/src/main/resources/application-migration.properties` habilita Flyway e usa `FLYWAY_USERNAME` e `FLYWAY_PASSWORD`.
- O README do Backend identifica `RESEND_API_KEY` como necessária quando o provider é `resend`, e `EMAIL_FROM` obrigatório com esse provider.

Correção aplicada ao plano nesta branch:
- A matriz Fase 5 agora inclui `FLYWAY_USERNAME` e `FLYWAY_PASSWORD` como secrets separados das credenciais de runtime e restritos ao perfil `migration`.

Recomendação:
- Manter `FLYWAY_ENABLED=false` no serviço normal.
- Nunca configurar secrets de migration no serviço web de runtime.
- Documentar procedimento futuro separado, com revisão, backup/restore definido e autorização humana; esta iniciativa não executa migration.

### AUD-INF-06 — Estado da documentação de implementação está desatualizado

**Severidade: Média**

Evidência:
- `docs/development/IMPLEMENTATION-STATUS.md` declara como commit de referência da `main` o SHA `e10df8d59c18e8dc8b655da10c89bfcb2f944cf7` (PR #62).
- A comparação atual da branch de planejamento contra `main` identifica a base `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`, posterior à integração da preparação Backend para Render (PR #64).
- O documento de status ainda precisa incorporar explicitamente a evidência/escopo da PR #64 e alinhar sua fotografia de referência.

Risco: documentos de status contraditórios podem levar a repetir trabalho ou tratar preparação Render como inexistente.

Recomendação para Fase 1:
- Atualizar o SHA de referência e registrar a PR #64 como preparação de código, sem sugerir que Render foi provisionado ou que houve deploy.
- Atualizar a sequência de próximas entregas para refletir a iniciativa de infraestrutura Fases 1–5 e a Frente B em paralelo.
- Manter a distinção entre GHCR (publicação de artefato), preparação de hospedagem e deploy efetivo.

### AUD-INF-07 — Compose atual depende de arquivo local obrigatório e usa tag mutável

**Severidade: Média**

Evidência:
- `compose.yaml` usa `ghcr.io/isaquecarlos28/compasso-backend:main`.
- O serviço exige `./backend/.env` via `env_file`.
- O serviço define `FLYWAY_ENABLED=false`, mas não declara healthcheck, rede explícita ou política de restart.
- O README do Backend orienta criar `backend/.env` localmente; o arquivo não deve ser versionado.

Risco: setup falha se o arquivo local não existir; a tag `:main` é mutável e pode tornar uma execução não reproduzível. A ausência de healthcheck impede que o Compose distinga container iniciado de API pronta.

Recomendação para Fase 3:
- Manter `:main` como conveniência opcional, mas suportar tag por SHA via variável obrigatória/documentada para validação reproduzível.
- Documentar pré-requisito de `backend/.env` e falhar com mensagem clara; não inserir secrets em defaults.
- Definir healthcheck baseado no endpoint Actuator efetivamente exposto e validar que não mascara falha.
- Avaliar `depends_on: condition: service_healthy` somente se houver dependência real entre serviços.
- Não adicionar restart policy/volumes/rede customizada por padrão sem justificar o comportamento.

### AUD-INF-08 — Docker build atual não valida testes; isso precisa ser separado claramente

**Severidade: Média**

Evidência:
- `backend/Dockerfile` usa `-DskipTests` nas etapas de dependências e empacotamento.
- Backend CI executa Maven `verify`, mas não constrói a imagem Docker em PR.
- O fluxo de publicação GHCR constrói imagem após CI no push para `main`.

Risco: o Dockerfile pode quebrar em PR mesmo com Maven CI verde, e a falha só aparecer no fluxo de publicação após merge.

Recomendação:
- Fase 4 deve construir a imagem em PR sem publicar, além da suíte Maven.
- Não é necessário executar testes duas vezes dentro do Dockerfile; preservar separação entre testes de CI e empacotamento da imagem.

### AUD-INF-09 — Estratégia de imagem Frontend precisa ser proporcional à Vercel

**Severidade: Baixa/Média**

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

## 4. Correções documentais realizadas nesta branch

- Corrigida a referência à integração Vercel/Render: o caminho citado não foi confirmado como arquivo existente.
- Registrado o bypass do gate no `workflow_dispatch` do Backend CD.
- Registradas as lacunas de filtros de paths e de validação de Docker build em PR.
- Incluídas as credenciais `FLYWAY_USERNAME` / `FLYWAY_PASSWORD` na matriz Fase 5.
- Acrescentadas exigências de teste para `Origin`, cookies, CSRF, forwarded headers e downloads no proxy.

Essas correções são documentais. Não alteram os workflows, Dockerfiles, Compose, código Backend/Frontend ou configuração de provedores.

## 5. Gate para iniciar implementação

Antes de considerar a Fase 1 concluída:
1. Atualizar `IMPLEMENTATION-STATUS.md` para o SHA atual da `main` e registrar a PR #64 com escopo correto.
2. Revisar a correção de documentação do plano e confirmar o limite explícito sem deploy.
3. Decidir se o `workflow_dispatch` do Backend CD será removido ou corrigido na Fase 4; não é necessário alterar isso antes da fase de CI/CD, mas não pode permanecer descrito como gate seguro.
4. Manter a arquitetura de proxy como decisão pendente até haver teste integrado de sessão/CSRF/download.
5. Obter CI aplicável verde e revisão humana antes de merge da documentação.

## 6. Conclusão

O plano é uma boa base de execução, mas a auditoria não recomenda tratá-lo como “aprovado sem ressalvas”. Os riscos mais importantes são o bypass de CI no disparo manual do CD, a falta de validação de Docker/Compose em PR e a necessidade de provar o comportamento de sessão/CSRF/CORS através do proxy.

Com as correções acima e a atualização do documento de status, a Fase 1 poderá ser encerrada. As Fases 2–5 podem então avançar em branches/worktrees de implementação dedicadas, sem deploy hospedado.
