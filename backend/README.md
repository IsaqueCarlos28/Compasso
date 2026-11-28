# Backend — Compasso API

> Para preparação do ambiente, execução pelo terminal e uso em Windows sem acesso de administrador, consulte o [guia de Setup Local](../docs/SETUP.md).

API REST do projeto Compasso, construída com Java 21 e Spring Boot 4.1.2, em monólito modular.

## Requisitos

- Git.
- JDK 21.
- Acesso autorizado ao projeto Supabase de desenvolvimento (fluxo padrão de execução).
- Docker instalado e acessível ao Maven para testes de integração/Testcontainers.
- IDE compatível com Java (recomendada, mas não obrigatória).

O repositório inclui Maven Wrapper 3.3.4 (distribuição Maven 3.9.9). **Não é necessário instalar Maven globalmente.** O Wrapper não substitui o JDK: Java 21 precisa estar instalado e disponível para a IDE/terminal.

## Configuração do ambiente

O arquivo `backend/.env.enc` contém o ambiente de desenvolvimento criptografado com [age](https://age-encryption.org/) e **é versionado no Git** para que alterações nas variáveis sejam distribuídas junto com o código. O arquivo `.env` em texto puro nunca é versionado. A senha do arquivo criptografado não fica no repositório: compartilhe-a com integrantes autorizados por um canal separado.

### Preparação feita pela pessoa responsável

1. Mantenha o arquivo `.env` local em `backend/.env`, criado a partir de `.env.example`.
2. Instale o [age](https://age-encryption.org/) e o PowerShell 7 (`pwsh`).
3. Execute, a partir da raiz do repositório:

   ```powershell
   pwsh -File .\backend\scripts\encrypt-env.ps1
   ```

4. Informe uma senha forte quando o age solicitar. O age pedirá a confirmação.
5. Revise o arquivo gerado e faça commit de `backend/.env.enc` na branch de trabalho. Compartilhe a senha com os integrantes autorizados por um canal diferente do Git.

O script não sobrescreve um `.env.enc` existente. Para atualizar o ambiente, edite o `.env` local, remova a versão criptografada anterior, execute novamente o script e versione o novo `backend/.env.enc`. Assim, as mudanças de configuração acompanham o histórico do projeto sem expor os valores em texto puro.

### Configuração feita por cada integrante

1. Instale JDK 21, PowerShell 7 e [age](https://age-encryption.org/). Docker só é necessário para os testes de integração.
2. Atualize sua branch e confirme que `backend/.env.enc` está presente no repositório.
3. Execute na raiz do repositório:

   ```powershell
   pwsh -File .\backend\scripts\run-with-encrypted-env.ps1
   ```

4. Digite a senha quando o age solicitar. A aplicação será iniciada pelo Maven Wrapper.

O script descriptografa o conteúdo em memória e injeta no processo as variáveis com nomes válidos encontradas no arquivo, sem exigir alteração do script quando novas configurações forem adicionadas. Variáveis reservadas do sistema operacional, como `PATH`, `JAVA_HOME` e `TEMP`, são rejeitadas. **Ele não cria um arquivo `.env` em texto puro.** Ao encerrar a aplicação, restaura as variáveis de ambiente anteriores do processo PowerShell.

**Limite de segurança importante:** isso evita deixar uma cópia em texto puro no diretório do projeto, mas não cria isolamento contra processos executados com as mesmas permissões do usuário. Enquanto a aplicação estiver em execução, processos com acesso equivalente podem, dependendo do sistema, inspecionar variáveis de ambiente ou memória. Portanto, não execute o backend com esse fluxo enquanto uma IA local ou ferramenta não confiável tiver acesso irrestrito ao mesmo usuário/processo. A senha compartilhada também permite que qualquer integrante que a conheça descriptografe todas as versões históricas do arquivo. Ao remover alguém da equipe ou suspeitar de exposição, rotacione as credenciais, gere uma nova versão criptografada e troque a senha. Antes de tornar o repositório público, faça essa rotação também; versões antigas continuarão no histórico, mas os valores antigos precisam estar revogados.

### Alternativa: configuração local manual

Se necessário, também é possível copiar `.env.example` para `.env` na pasta `backend` e preencher as variáveis manualmente. Não compartilhe nem versione esse arquivo.

A URL JDBC deve seguir o formato:

```properties
DB_URL=jdbc:postgresql://HOST:PORTA/postgres?sslmode=require
DB_USERNAME=USUARIO_DO_BANCO
DB_PASSWORD=SENHA_DO_BANCO
```

Use os valores de host, porta e usuário correspondentes ao método de conexão escolhido no Supabase (conexão direta ou Session Pooler). Não suponha que o usuário do pooler seja igual ao usuário da conexão direta.

Consulte [Configuração do banco de desenvolvimento](docs/database/DATABASE-SETUP.md) para detalhes e cuidados.

### Variáveis de configuração

| Variável | Obrigatória | Padrão | Uso |
| --- | --- | --- | --- |
| `DB_URL` | Sim | — | URL JDBC PostgreSQL. |
| `DB_USERNAME` | Sim | — | Usuário de runtime do banco. |
| `DB_PASSWORD` | Sim | — | Senha de runtime do banco. |
| `CORS_ALLOWED_ORIGINS` | Não | `http://localhost:5173` | Origens permitidas, separadas por vírgula. Apenas origens explícitas/canônicas; sem wildcard com credenciais. |
| `EMAIL_PROVIDER` | Sim | — | `noop` (não envia; registra assunto), `resend` (API REST HTTPS) ou `smtp` (SMTP/STARTTLS/SSL). Ausência impede inicialização. |
| `EMAIL_FROM` | Com `resend` ou `smtp` | vazio | Remetente transacional. Obrigatório quando `EMAIL_PROVIDER=resend` ou `smtp`. |
| `RESEND_API_KEY` | Com `resend` | — | Chave Resend; nunca versionar/logar. |
| `SMTP_HOST` | Com `smtp` | — | Host SMTP (ex.: `smtp.gmail.com`). |
| `SMTP_PORT` | Com `smtp` | — | Porta SMTP: `587` (STARTTLS) ou `465` (SSL implícito). |
| `SMTP_USERNAME` | Com `smtp` | — | Usuário/conta SMTP. |
| `SMTP_PASSWORD` | Com `smtp` | — | Senha SMTP; para Gmail, usar senha de aplicativo. Nunca versionar/logar. |
| `SMTP_CONNECT_TIMEOUT_MS` | Não | `5000` | Timeout de conexão SMTP em ms. |
| `SMTP_READ_TIMEOUT_MS` | Não | `10000` | Timeout de leitura SMTP em ms. |
| `SMTP_WRITE_TIMEOUT_MS` | Não | `10000` | Timeout de escrita SMTP em ms. |
| `APP_PUBLIC_URL` | Não | `http://localhost:5173` | Base para links de verificação/recuperação. |
| `PORT` | Não | `8080` | Porta HTTP. |
| `FLYWAY_ENABLED` | Não | `false` | Habilita Flyway na inicialização; use apenas com coordenação/autorização. |
| `FLYWAY_USERNAME` / `FLYWAY_PASSWORD` | Profile `migration` | — | Credenciais separadas para DDL/Flyway. |
| `SERVER_FORWARD_HEADERS_STRATEGY` | Não | `framework` | Estratégia para headers `X-Forwarded-*`. Em Render/proxy HTTPS, manter `framework` (ou valor compatível) para detecção correta de esquema/HTTPS. |
| `SESSION_COOKIE_SECURE` | Não | `false` | Define cookie de sessão/CSRF como `Secure`. Em hospedagem HTTPS, definir `true`. |
| `SESSION_COOKIE_SAME_SITE` | Não | `lax` | Valor `SameSite` para cookies de sessão/CSRF (`lax`, `strict`, `none`). Em same-origin via proxy, `lax` normalmente é adequado. |

**Limitações operacionais:** com `EMAIL_PROVIDER=noop`, o fluxo por e-mail não pode ser concluído manualmente. Com `resend` usando `onboarding@resend.dev` (sem domínio verificado), a entrega real fica restrita ao destinatário autorizado pela conta Resend; envio a destinatários arbitrários exige domínio próprio verificado. Com `smtp` (Gmail), use senha de aplicativo; o Render Free bloqueia saída SMTP nas portas 25/465/587, então SMTP requer plano/ambiente com saída SMTP liberada.

## Executar

Execute os comandos a partir da pasta `backend`.

Linux/macOS:
```bash
./mvnw spring-boot:run
```

Windows PowerShell:
```powershell
.\mvnw.cmd spring-boot:run
```

## Testes

Execute os comandos a partir da pasta `backend`.

```powershell
# Testes
.\mvnw.cmd test

# Verificação completa (usada pela CI)
.\mvnw.cmd --batch-mode --no-transfer-progress verify
```

Linux/macOS: use `./mvnw` com os mesmos argumentos.

Os testes de integração utilizam PostgreSQL 17.11 efêmero via Testcontainers. **Docker precisa estar em execução e acessível ao processo Maven.** Se Docker não estiver disponível, `.\mvnw.cmd -DskipTests package` compila/empacota, mas **não valida testes** e não substitui `verify`/CI.

## Executar com Docker Compose

A raiz do repositório contém Compose para executar o Backend publicado (GHCR) usando Supabase externo. O modo backend-only permanece o padrão; o modo full-stack (Frontend + proxy `/api/*` + Backend) está implementado nesta branch e documentado em `docs/development/DEPLOYMENT-DOCKER-CD.md`. PostgreSQL local não faz parte da configuração.

### Pré-requisitos

- Docker Desktop (ou Docker Engine) com Docker Compose v2.24.4+ (recomendado; `compose.fullstack.yaml` usa `!reset`). Verifique: `docker compose version`.
- Arquivo local `backend/.env` preenchido com as variáveis de runtime descritas acima. O Compose não lê `.env.enc`; não versione nem compartilhe o arquivo em texto puro.
- Variável `BACKEND_IMAGE_DIGEST` com o digest `sha256:<64hex>` do artefato publicado pelo Backend CD. Defina no shell ou em `.env` na raiz do repositório (veja `.env.example`). **Não use tag mutável `:main`.**
- Opcional para rastreabilidade: `BACKEND_IMAGE_TAG=sha-<40hex>` (commit de origem). Valide o formato antes do Compose: `pwsh -File scripts/validate-backend-image-ref.ps1` (PowerShell) ou `bash scripts/validate-backend-image-ref.sh` (shell Unix).
- Acesso de leitura ao pacote GHCR. Como o pacote exige autenticação no ambiente validado, faça login uma vez:

```powershell
docker login ghcr.io -u SEU_USUARIO_GITHUB
```

Quando solicitado, informe um Personal Access Token (classic) com escopo `read:packages`. Não coloque o token no repositório, no Compose ou no histórico do terminal.

### Iniciar e acompanhar (backend-only)

Execute na raiz do repositório (substitua `<digest>` pelo digest publicado pelo Backend CD):

```powershell
$env:BACKEND_IMAGE_DIGEST="sha256:<64hex>"
pwsh -File scripts/validate-backend-image-ref.ps1
docker compose pull backend
docker compose up -d
docker compose ps
docker compose logs -f backend
```

A API ficará disponível em `http://localhost:8080`. Verifique `http://localhost:8080/actuator/health` e os endpoints de liveness/readiness descritos abaixo.

Para parar e remover o container criado pelo Compose:

```powershell
docker compose down
```

### Full-stack local (Fase 3, branch de infraestrutura)

```powershell
$env:BACKEND_IMAGE_DIGEST="sha256:<64hex>"
pwsh -File scripts/validate-backend-image-ref.ps1
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --build
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack ps
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack down
```

O frontend fica em `http://localhost:8080` e encaminha `/api/*` ao backend pela rede padrão do Compose (DNS por nome de serviço). O backend não publica porta host nesse modo, mas mantém conectividade de saída necessária (ex.: Supabase); ausência de publicação de porta no host não significa isolamento completo de rede. Use `backend/.env` local; `FLYWAY_ENABLED=false` é mantido.

Esse Compose não cria nem remove banco de dados, não possui volumes e não executa migrations. O Backend conecta ao banco indicado por `DB_URL` no arquivo `backend/.env`. Não use credenciais de produção.

A imagem do backend é referenciada operacionalmente pelo digest imutável `sha256:<digest>` publicado pelo Backend CD. A tag `sha-<commit>` é rastreável (identifica o commit de origem), mas a imutabilidade efetiva da tag depende de política do registry. Para atualizar, defina `BACKEND_IMAGE_DIGEST` para o novo digest publicado, valide com `scripts/validate-backend-image-ref.*` e execute `docker compose pull backend` antes de recriar o container.

## Health check

Com a aplicação em execução:

- `GET /actuator/health`
- `GET /actuator/health/liveness`
- `GET /actuator/health/readiness`

Apenas os endpoints `health` e `info` são expostos via HTTP. Detalhes internos de saúde não são expostos.

## Banco de dados e migrations

- PostgreSQL é o banco oficial. Flyway é a fonte versionada do schema em `src/main/resources/db/migration`.
- Hibernate usa `ddl-auto=validate`; não cria/altera tabelas.
- A cadeia versionada atual contém **V1–V7**. Não edite migrations aplicadas; crie migration corretiva.
- A última auditoria direta registrada do Supabase Dev (24/11/2026) confirmou V1–V7 aplicadas, com checksums coincidentes com os arquivos SQL da `main`. Evidência histórica: não deduza estado atual do banco compartilhado apenas pelo Git e não execute migrations no Supabase sem autorização explícita.
- Flyway fica desabilitado por padrão na inicialização da API. O profile `migration` usa credenciais `FLYWAY_*` separadas das credenciais de runtime `DB_*`.

Para aplicar migration aprovada no banco compartilhado (somente pessoa autorizada):

```powershell
$env:SPRING_PROFILES_ACTIVE = "migration"
.\mvnw.cmd spring-boot:run
Remove-Item Env:SPRING_PROFILES_ACTIVE
```

Detalhes operacionais: [docs/database/DATABASE-SETUP.md](docs/database/DATABASE-SETUP.md), [INTEGRITY-RULES.md](docs/database/INTEGRITY-RULES.md), [LOCAL-DATABASE.md](docs/database/LOCAL-DATABASE.md).

## Segurança do ambiente

- Use somente dados fictícios/sintéticos.
- Nunca utilize credenciais de produção no desenvolvimento.
- Nunca versione `.env` em texto puro, senhas, tokens ou connection strings reais. O único arquivo de ambiente permitido no Git é `backend/.env.enc`, criptografado com `age`.
- Não use credenciais administrativas do Supabase como credenciais permanentes da aplicação.
- O Supabase de desenvolvimento deve permanecer separado de qualquer futuro ambiente de produção.

## Segurança e contrato HTTP

- **Autenticação/sessão:** Spring Security stateful com `JSESSIONID`, timeout de inatividade de 30 minutos, `SessionRegistry` em memória. Limite de reautenticação sensível e invalidação de sessões em fluxos críticos (recuperação/encerramento) conforme implementação 2.8.6.
- **CSRF:** `CookieCsrfTokenRepository` com cookie `XSRF-TOKEN` e header `X-XSRF-TOKEN`.
- **CORS:** origens explícitas/canônicas via `CORS_ALLOWED_ORIGINS`; credenciais habilitadas; wildcard rejeitado.
- **Erros:** Problem Details (RFC 9457) com `X-Request-Id`.
- **Contrato:** OpenAPI 3.1 em [`docs/api/openapi.yaml`](../docs/api/openapi.yaml), validado por lint na CI. A presença de rota no contrato deve ser conferida contra código/testes.
- **Isolamento:** professor resolvido pela sessão autenticada; recursos de outro professor não devem ser expostos.

Limitações atuais do MVP: sessão/limitadores em memória pressupõem instância única. Cookies `Secure`/`SameSite` e estratégia de forwarded headers são configuráveis por variáveis de ambiente (`SESSION_COOKIE_SECURE`, `SESSION_COOKIE_SAME_SITE`, `SERVER_FORWARD_HEADERS_STRATEGY`), mas a configuração final depende da topologia de hospedagem/HTTPS/proxy; `Domain` do cookie não deve ser fixado sem necessidade. CORS de produção depende das origens reais.

## PostgreSQL local (opcional)

Quem preferir executar PostgreSQL localmente pode seguir [PostgreSQL local opcional](docs/database/LOCAL-DATABASE.md). Configuração individual, não obrigatória.

## Estado do Backend

Estado técnico de referência: `main` em `e77368205538ccdcc4cc566603c49849d03faccb` (25/11/2026), após integração da documentação de publicação GHCR (PR #53). O Compose backend-only foi validado na `main`; nesta branch, a Fase 3 adicionou full-stack local com proxy `/api/*`, sem integração à `main`. Detalhamento em [IMPLEMENTATION-STATUS.md](../docs/development/IMPLEMENTATION-STATUS.md).

**Implementado (evidência em código/testes/PRs integradas):**

- **Fundação:** Spring Boot 4.1.2/Java 21, validação, Problem Details, `X-Request-Id`, UUIDv7, Actuator, e-mail pós-commit (`noop`/`resend`/`smtp`).
- **Usuário/Auth:** cadastro, verificação, login/logout, `/auth/me`, recuperação/reenvio, aceite legal, sessão/CSRF/CORS, reautenticação sensível e endurecimento 2.8.6.
- **Professor:** `GET/PATCH /professor`.
- **Aluno:** cadastro, consulta/filtros, edição, reativação, inativação com prévia e efeitos transversais, histórico de aulas, exportação CSV e anonimização.
- **Agenda:** criação/recorrência, consulta, edição, remarcação, cancelamento, status e prévias; integração transacional com Financeiro.
- **Financeiro:** planos, cobranças, geração mensal/por aula, baixa, cancelamento, encerramento e exportação CSV.
- **Página pública:** perfil/modalidades/publicação, consulta pública por slug, indicadores privados e eventos públicos de analytics.
- **Conta do titular (RF44):** exportação e encerramento com coordenação transacional e invalidação de sessões.
- **Fechamento 2.8.x:** PRs #42–#47 (concorrência/atomicidade/revisão funcional/OpenAPI/migrations/segurança).
- **Docker 3.2:** PR #50 integrada; Dockerfile multi-stage e `.dockerignore`; build e execução local do container validados.
- **Publicação GHCR:** PR #52 integrada; imagem publicada, baixada e executada localmente pelo usuário.

**Pendências reais / dependentes de ambiente:**

- Validação operacional de e-mail em ambiente hospedado com domínio/remetente verificados e credenciais seguras.
- Configuração final de hospedagem: HTTPS, proxy, domínios, cookies e CORS de produção.
- **CD:** publicação da imagem Backend no GHCR implementada e validada pela PR #52. Deploy hospedado, smoke tests no ambiente e rollback ainda dependem da definição da infraestrutura.
- **Docker Compose:** backend-only validado na `main` (`compose.yaml` + Supabase externo). Nesta branch, Fase 3 adicionou `compose.fullstack.yaml` com frontend/proxy `/api/*` e validação local técnica; não integrado à `main`, sem PR/merge. PostgreSQL local não faz parte da configuração.
- Validação ponta a ponta integrada com o Frontend quando as jornadas forem implementadas.

## Docker (imagem do Backend)

**Entrega 3.2 integrada — PR #50.** A imagem foi validada localmente no container `compasso-backend-test` (`compasso-backend:3.2-test`), com inicialização Spring Boot, conexão PostgreSQL e endpoints Actuator health/liveness/readiness em estado UP. Essa validação local não representa deploy hospedado nem pipeline de CD.

Escopo da atividade 3.2: somente a imagem Docker do Backend. O Compose backend-only foi adicionado posteriormente como configuração incremental separada. Nesta branch de infraestrutura, a Fase 3 adicionou Compose full-stack local com frontend/proxy, sem publicação/deploy e sem integração à `main`; não há serviço de migrações em contêiner.

### Pré-requisitos

- Docker instalado e em execução.
- Build a partir da raiz do repositório, utilizando o contexto `backend/` (Dockerfile em `backend/Dockerfile`).
- Banco PostgreSQL acessível a partir do contêiner conforme `DB_URL` (ou teste apenas para validar falha esperada de conexão/configuração).

### Construir a imagem

Na raiz do repositório:

```powershell
docker build -t compasso-backend:local -f backend/Dockerfile backend
```

Linux/macOS (bash):

```bash
docker build -t compasso-backend:local -f backend/Dockerfile backend
```

### Executar o contêiner (exemplo)

O contêiner escuta por padrão na porta **8080** (`PORT`, opcional; padrão `8080`).

Variáveis de ambiente:
- **Obrigatórias:** `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `EMAIL_PROVIDER` (por exemplo, `noop` em desenvolvimento).
- **Opcionais (com padrão):** `APP_PUBLIC_URL` (padrão `http://localhost:5173`), `CORS_ALLOWED_ORIGINS` (padrão `http://localhost:5173`).
- Para envio real de e-mail com Resend, além de `EMAIL_PROVIDER=resend`, defina `EMAIL_FROM` e `RESEND_API_KEY` conforme a documentação de configuração.

A validação de `CORS_ALLOWED_ORIGINS` é estrita: use apenas origens canônicas (`http(s)://host[:porta]`), sem porta padrão explícita, sem caminho, consulta ou fragmento, e sem wildcard com credenciais.

No exemplo abaixo, o contêiner é iniciado em segundo plano (`-d`) **sem** `--rm`. A ausência de `--rm` preserva o contêiner após o encerramento do processo (inclusive em falhas de inicialização), o que facilita consultar os logs para diagnóstico; a remoção passa a ser manual.

**PowerShell (Windows):**
```powershell
docker run -d `
  -p 8080:8080 `
  -e PORT=8080 `
  -e DB_URL="jdbc:postgresql://HOST:5432/DB?sslmode=require" `
  -e DB_USERNAME="USUARIO" `
  -e DB_PASSWORD="SENHA" `
  -e EMAIL_PROVIDER="noop" `
  --name compasso-backend `
  compasso-backend:local
```

**Linux/macOS (bash):**
```bash
docker run -d \
  -p 8080:8080 \
  -e PORT=8080 \
  -e DB_URL="jdbc:postgresql://HOST:5432/DB?sslmode=require" \
  -e DB_USERNAME="USUARIO" \
  -e DB_PASSWORD="SENHA" \
  -e EMAIL_PROVIDER="noop" \
  --name compasso-backend \
  compasso-backend:local
```

Procedimento coerente (na ordem): 1) construir a imagem; 2) criar e iniciar o contêiner em segundo plano, sem `--rm`; 3) consultar os logs com `docker logs -f compasso-backend`; 4) parar o contêiner com `docker stop compasso-backend`; 5) remover o contêiner com `docker rm compasso-backend`.

### Verificar health (endpoints do Actuator)

Com o contêiner em execução e acessível em `http://localhost:8080`:

- `GET http://localhost:8080/actuator/health`
- `GET http://localhost:8080/actuator/health/liveness`
- `GET http://localhost:8080/actuator/health/readiness`

Apenas `health` e `info` são expostos (conforme `application.properties`). Não há `HEALTHCHECK` embutido no `Dockerfile` nesta etapa para evitar dependências extras na imagem final; em orquestração futura, utilize esses endpoints.

### Logs

- Acompanhar em tempo real (em outro terminal):
  - `docker logs -f compasso-backend`
- Últimas linhas (exemplo):
  - `docker logs --tail 200 compasso-backend`

### Parar e remover o contêiner

- Parar o contêiner: `docker stop compasso-backend`.
- Remover o contêiner (remoção manual, pois `--rm` não é utilizado): `docker rm compasso-backend`.
- Como o contêiner não é criado com `--rm`, ele permanece disponível após parar para consulta de logs e diagnóstico; remova-o quando não for mais necessário.

### Reconstruir a imagem após alterações

Após alterações no código ou no `pom.xml`, reconstrua a imagem com o mesmo comando de build. **Reconstruir a imagem não atualiza automaticamente um contêiner já em execução**: é necessário parar e remover o contêiner anterior (`docker stop compasso-backend` e `docker rm compasso-backend`) e criar outro contêiner a partir da imagem reconstruída.

### Limitações (3.2)

- Flyway desabilitado por padrão; migrações não são executadas automaticamente nesta imagem.
- O fluxo atual de migrações com perfil `migration` sobe a aplicação completa (não comprovado como processo que termina sozinho); a estratégia em contêineres será tratada em etapa posterior.
- Sessões em memória; reiniciar o contêiner encerra sessões.
- `ENTRYPOINT` em modo exec (`java -jar ...`) permite recebimento de sinais SIGTERM; o backend configura `server.shutdown=graceful` com timeout de 30s.

## Docker, CD e deploy

A imagem Docker do Backend (3.2) está integrada e documentada conforme a seção acima. Docker Compose backend-only está integrado à `main`; o full-stack local foi implementado e validado tecnicamente nesta branch (sem PR/merge). Automação de migrações em contêiner, CD e deploy permanecem pendentes. A auditoria E2E de 25/11/2026 identificou achados funcionais ainda abertos; consulte [relatório e pendências](../docs/testing/E2E-AUDIT-2026-11-25.md). Não execute deploy nem altere infraestrutura compartilhada sem autorização explícita. Consulte `docs/development/DEPLOYMENT-DOCKER-CD.md`.
