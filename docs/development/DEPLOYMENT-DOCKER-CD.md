# Runbook de Docker, Compose e hospedagem

**Estado de referência:** 01/12/2026, após a publicação e homologação inicial do ambiente hospedado.
**Situação:** Docker Backend/Frontend, Compose backend-only/full-stack, Infra CI e Backend CD estão integrados. Além do fluxo local, o MVP está publicado com Frontend na Vercel e Backend no Render, conectado ao PostgreSQL hospedado no Supabase. A comunicação, o envio de e-mail pelo Resend e a recuperação de senha com retorno ao domínio do Frontend foram confirmados pelo usuário em homologação manual.

Este documento concentra os procedimentos de execução conteinerizada e a configuração operacional conhecida da hospedagem. A configuração detalhada dos workflows e as evidências de CI/CD ficam em [CI-SETUP.md](CI-SETUP.md). Não registrar segredos nem presumir valores mascarados do painel do provedor.

## 1. Topologia atual

### Backend-only

```text
Navegador / cliente
       |
       | http://localhost:8080
       v
Backend Spring Boot (container)
       |
       v
Supabase PostgreSQL de desenvolvimento (externo)
```

- Usa a imagem Backend publicada no GHCR, identificada por digest.
- Publica a porta `8080` no host.
- Lê as variáveis de runtime de `backend/.env`.
- Não inicia PostgreSQL local, não cria volumes e não executa migrations automaticamente.

### Full-stack local

```text
Navegador
   |
   | http://localhost:8080
   v
Frontend React + Nginx (container)
   |                         |
   | /api/*                  | rotas SPA
   v                         v
Backend Spring Boot       React SPA
   |
   v
Supabase PostgreSQL de desenvolvimento (externo)
```

- O Frontend é construído localmente pelo Docker Compose.
- O Nginx encaminha `/api` e `/api/*` para `backend:8080`, preservando o fluxo de cookies e CSRF.
- O Backend não publica porta no host nesse modo; o Frontend ocupa `localhost:8080`.
- A rede padrão do Compose permite comunicação por DNS entre serviços e saída do Backend para o Supabase. Não usar `internal: true`, pois isso bloquearia a conectividade externa necessária.

## 2. Requisitos e arquivos de configuração

- Docker Engine ativo e acessível.
- Docker Compose **v2.24.4 ou superior**; o override full-stack usa `!reset` para remover a porta publicada pelo Backend.
- JDK 21 e Maven Wrapper são necessários para executar o Backend fora do Docker, não para apenas iniciar os containers.
- Acesso de leitura à imagem GHCR do Backend. Se o pacote exigir autenticação, autentique-se no GHCR antes de executar `pull`.
- Não use dados reais no ambiente de desenvolvimento.

Há dois arquivos de ambiente distintos:

| Arquivo | Finalidade |
|---|---|
| `.env` na raiz | Interpolação do Compose: digest obrigatório da imagem Backend e, opcionalmente, tag de rastreabilidade. Modelo: [`.env.example`](../../.env.example). |
| `backend/.env` | Variáveis de runtime da API: conexão Supabase e configuração de e-mail. Modelo: [`backend/.env.example`](../../backend/.env.example). |

Ambos são locais e não devem ser commitados. O Compose lê `backend/.env` como `env_file`; ele precisa existir em texto simples para o Docker Compose. O fluxo `backend/.env.enc` com `age` é destinado ao script de execução local via Maven e não substitui automaticamente o `env_file` do Compose.

### Referência da imagem Backend

- `BACKEND_IMAGE_DIGEST` é obrigatório e deve ser o digest real publicado pelo Backend CD: `sha256:` seguido de 64 caracteres hexadecimais minúsculos.
- `BACKEND_IMAGE_TAG` é opcional e serve somente para rastreabilidade: `sha-` seguido do SHA de 40 caracteres.
- Não usar `:main`, `:latest`, digests inventados ou tags mutáveis como referência operacional.
- O digest identifica o artefato imutável; a tag `sha-<commit>` identifica o commit de origem.

Obtenha o digest no resumo do job **Backend image published** da execução bem-sucedida do Backend CD correspondente ao SHA desejado. Não copie um digest antigo presumindo que ele representa a versão mais recente.

### Variáveis de runtime do Backend

Preencha `backend/.env` conforme [SETUP.md](../SETUP.md), [README do Backend](../../backend/README.md) e [DATABASE-SETUP.md](../../backend/docs/database/DATABASE-SETUP.md). Em particular:

- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`: conexão JDBC e credenciais de runtime do banco de desenvolvimento.
- `EMAIL_PROVIDER`: `noop` para desenvolvimento/testes sem envio real; `resend` ou `smtp` quando o ambiente precisar enviar e-mails.
- `EMAIL_FROM`: remetente autorizado para Resend/SMTP.
- `RESEND_API_KEY`: secret somente quando `EMAIL_PROVIDER=resend`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`: configuração/credenciais somente quando `EMAIL_PROVIDER=smtp`. Para Gmail, usar senha de aplicativo; nunca a senha normal da conta.
- `APP_PUBLIC_URL`: origem usada nos links de e-mail.
- `CORS_ALLOWED_ORIGINS`: origens explícitas, sem wildcard com credenciais.

O Compose força `PORT=8080` e `FLYWAY_ENABLED=false`. O overlay full-stack também define `APP_PUBLIC_URL=http://localhost:8080`, `CORS_ALLOWED_ORIGINS=http://localhost:8080`, `SERVER_FORWARD_HEADERS_STRATEGY=framework`, `SESSION_COOKIE_SECURE=false` e `SESSION_COOKIE_SAME_SITE=lax` para o cenário local HTTP.

## 3. Executar Backend-only

A partir da raiz do repositório:

1. Crie o arquivo raiz `.env` a partir do modelo, sem sobrescrever um arquivo existente:

```bash
if [ ! -f .env ]; then cp .env.example .env; fi
```

2. Edite `.env` e informe o digest real:

```dotenv
BACKEND_IMAGE_DIGEST=sha256:<digest-real-publicado-pelo-backend-cd>
# Opcional:
BACKEND_IMAGE_TAG=sha-<sha-de-40-caracteres>
```

3. Garanta que `backend/.env` exista e contenha as variáveis reais de runtime:

```bash
if [ ! -f backend/.env ]; then cp backend/.env.example backend/.env; fi
```

4. Valide a referência e a configuração, baixe a imagem e inicie:

```bash
bash scripts/validate-backend-image-ref.sh
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml pull backend
docker compose -f compose.yaml up -d
docker compose -f compose.yaml ps
```

A API fica disponível em `http://localhost:8080`. Verifique readiness em `http://localhost:8080/actuator/health/readiness`. Antes de trocar do modo full-stack para backend-only, encerre o modo anterior usando exatamente os mesmos arquivos Compose e profile utilizados para iniciá-lo, liberando a porta `8080`.

Para acompanhar logs e encerrar:

```bash
docker compose -f compose.yaml logs -f backend
docker compose -f compose.yaml down
```

## 4. Executar Frontend + Backend (full-stack)

Com os arquivos de ambiente preparados e o digest do Backend configurado:

```bash
bash scripts/validate-backend-image-ref.sh
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack config --quiet
docker compose -f compose.yaml -f compose.fullstack.yaml pull backend
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --build
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack ps
```

Acesse `http://localhost:8080`. O endpoint `/healthz` verifica o container Frontend; `/actuator/health/readiness` verifica a prontidão do Backend diretamente quando a porta estiver publicada no modo backend-only. Antes de trocar do modo backend-only para full-stack, encerre o modo anterior com `docker compose -f compose.yaml down` para liberar a porta `8080`.

Para acompanhar logs ou encerrar o modo full-stack:

```bash
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack logs -f
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack down
```

**Interpretação da saúde:** o healthcheck do Frontend pode continuar saudável mesmo quando o Backend estiver indisponível. Um erro `502 Bad Gateway` em `/api/*` indica que o Nginx não conseguiu alcançar o Backend; `/healthz` sozinho não comprova saúde funcional full-stack.

## 5. Atualizar ou reverter a imagem Backend

1. Localize no GitHub Actions a execução bem-sucedida do Backend CD para o SHA que deseja utilizar.
2. Copie o digest do resumo **Backend image published**.
3. Atualize `BACKEND_IMAGE_DIGEST` no `.env` raiz ou no ambiente do shell.
4. Valide, baixe e recrie o serviço:

```bash
bash scripts/validate-backend-image-ref.sh
docker compose -f compose.yaml pull backend
docker compose -f compose.yaml up -d
```

No modo full-stack, use os mesmos arquivos Compose e o profile `fullstack` dos comandos da seção anterior.

Para rollback, restaure o digest anterior conhecido e repita a validação e a recriação. Não tente rollback por `:main` ou `:latest`; use o digest previamente registrado. Preserve o valor anterior antes de atualizar.

## 6. Diagnóstico rápido

| Sintoma | Verificação |
|---|---|
| Compose informa `BACKEND_IMAGE_DIGEST` ausente/inválido | Confira o `.env` raiz ou a variável exportada e execute `bash scripts/validate-backend-image-ref.sh`. |
| Falha ao baixar imagem GHCR | Confira o digest e, se o pacote for privado, autentique-se no GHCR com credencial autorizada. |
| Backend não inicia | Confira `backend/.env`, conectividade/credenciais JDBC e logs com `docker compose logs backend`. |
| Backend unhealthy | Consulte logs e `/actuator/health/readiness`; o healthcheck usa `curl` disponível na imagem Backend publicada. |
| Frontend abre, mas chamadas `/api/*` retornam 502 | Verifique se o serviço Backend está ativo/healthy e se os dois serviços estão no mesmo projeto/rede Compose. |
| `docker compose` rejeita `!reset` | Atualize Docker Compose para v2.24.4 ou superior. |
| Migrations aparecem inesperadamente | Confira a configuração: Compose deve manter `FLYWAY_ENABLED=false`. Não habilite migrations como parte da inicialização normal. |

Para validar somente a estrutura dos arquivos sem iniciar containers:

```bash
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack config --quiet
```

A validação estrutural não comprova conectividade com Supabase, autenticação, persistência ou fluxos de negócio.

## 7. CI e publicação de imagens

Os detalhes dos workflows, triggers, permissões, gates, SHAs e evidências estão em [CI-SETUP.md](CI-SETUP.md).

Resumo operacional:

- Backend CI executa OpenAPI lint e `mvnw verify` com Java 21 e PostgreSQL 17.11 via Testcontainers.
- Frontend CI executa typecheck, lint, Vitest, build e Playwright E2E.
- Infra CI valida workflows, builds Docker sem push e configurações Compose com placeholders seguros.
- Backend CD publica somente a imagem Backend, por tag `sha-<commit>`, após Backend CI bem-sucedida para o mesmo push na `main`; o digest do registry é a referência imutável.
- Não há publicação Frontend no GHCR nesta configuração. Não há gatilho manual de publicação do Backend CD.

## 8. Hospedagem publicada — Vercel + Render + Supabase

### 8.1 Topologia homologada

```text
Navegador
   |
   | HTTPS
   v
Frontend React — Vercel
https://compasso-six-nu.vercel.app
   |
   | chamadas /api/* encaminhadas pelo proxy da Vercel
   v
Backend Spring Boot — Render
https://compasso-3t0f.onrender.com
   |
   v
PostgreSQL — Supabase
```

- **Frontend:** projeto Vercel com Root Directory `frontend`, build `npm run build` e saída `dist`, conforme configuração do projeto.
- **Proxy:** `frontend/vercel.ts` encaminha `/api` e `/api/:path*` para o Backend. A variável server-side `BACKEND_URL` deve conter somente a origem HTTPS do Render, sem caminho `/api`, query ou fragmento.
- **Backend:** serviço Web no Render, executando a imagem publicada do Backend e escutando a porta definida pelo ambiente (`PORT`).
- **Banco:** PostgreSQL hospedado no Supabase. Os logs de inicialização apresentados durante a homologação identificaram PostgreSQL 17.11 no pooler `aws-0-sa-east-1`; não registrar URL JDBC, usuário ou senha no repositório.
- **Identidade do projeto Supabase:** a evidência de homologação confirma PostgreSQL hospedado, mas o registro disponível não identifica se o projeto usado pelo Render é o projeto Dev já documentado ou um projeto separado. Não classificar o banco como produção nem presumir separação do Dev sem conferir o identificador do projeto e a configuração autorizada. O guia de banco exige separação entre Dev e qualquer ambiente de produção.

### 8.2 Variáveis de ambiente

Configure os valores diretamente nos painéis dos provedores. Os nomes abaixo foram identificados na configuração e/ou nos logs apresentados; **nenhum segredo ou valor mascarado deve ser copiado para a documentação**.

| Provedor | Variável | Configuração/propósito |
|---|---|---|
| Vercel | `BACKEND_URL` | Origem HTTPS do serviço Render: `https://compasso-3t0f.onrender.com`. |
| Vercel | `VITE_API_BASE_URL` | Base pública usada pelo cliente; no proxy same-origin, `/api/v1`. |
| Render | `APP_PUBLIC_URL` | Origem pública do Frontend: `https://compasso-six-nu.vercel.app`. É usada para compor links enviados por e-mail, inclusive redefinição de senha. |
| Render | `CORS_ALLOWED_ORIGINS` | Lista de origens permitidas pelo Backend. Incluir a origem exata do Frontend, sem barra final ou caminho: `https://compasso-six-nu.vercel.app`. |
| Render | `EMAIL_PROVIDER` | `resend` para o adaptador Resend. |
| Render | `RESEND_API_KEY` | Chave secreta da API Resend. |
| Render | `EMAIL_FROM` | Remetente configurado para o provedor; precisa ser aceito/verificado conforme as regras da conta Resend. |
| Render | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Conexão e credenciais do PostgreSQL Supabase. |
| Render | `PORT` | Porta fornecida pelo Render. |
| Render | `SERVER_FORWARD_HEADERS_STRATEGY` | `framework`, para considerar os headers encaminhados pelo proxy. |
| Render | `SESSION_COOKIE_SECURE` | `true` no ambiente HTTPS. |
| Render | `SESSION_COOKIE_SAME_SITE` | `lax`, conforme configuração homologada. |
| Render | `FLYWAY_ENABLED` | Manter conforme o procedimento operacional aprovado; não habilitar migrations remotamente como parte de um ajuste de configuração. |

Após alterar variáveis no Render ou na Vercel, aplique/salve a configuração e execute um novo deploy quando o provedor exigir. Confirme nos logs que a nova instância iniciou sem erro antes de testar os fluxos.

### 8.3 CORS: formato estrito da origem

Durante a configuração inicial, o Backend recusou iniciar com:

```text
compasso.security.cors.allowed-origins contém origem malformada:
https://compasso-six-nu.vercel.app/
```

A validação implementada em `SecurityConfig.validarOrigemCors` aceita somente scheme, host e porta opcional. Portanto, a origem não pode conter barra final, caminho, query ou fragmento. Use:

```text
https://compasso-six-nu.vercel.app
```

e não:

```text
https://compasso-six-nu.vercel.app/
```

Não usar wildcard para contornar o problema. Manter somente as origens necessárias e explícitas. Se a aplicação voltar a falhar na inicialização, consultar o primeiro erro de configuração CORS nos logs do Render antes de investigar o navegador.

### 8.4 E-mail e recuperação de senha

- O Backend deve usar `EMAIL_PROVIDER=resend`, com `RESEND_API_KEY` e `EMAIL_FROM` configurados no Render.
- Foi recebido em Gmail um e-mail real de recuperação de senha durante a homologação; a mensagem observada foi enviada por `onboarding@resend.dev`. Essa evidência comprova o envio/recebimento daquele teste, mas não comprova por si só que um domínio próprio de envio esteja verificado ou que o remetente definitivo esteja configurado.
- O link de redefinição deve apontar para o Frontend publicado, e não para o host do Backend. Para isso, `APP_PUBLIC_URL` no Render deve ser `https://compasso-six-nu.vercel.app`.
- A primeira mensagem recebida continha link para `https://compasso-3t0f.onrender.com/redefinir-senha`. Após corrigir `APP_PUBLIC_URL` e publicar a configuração, o usuário confirmou que o fluxo passou a funcionar com o endereço do Frontend.
- Nunca registrar tokens reais de redefinição, chaves Resend ou conteúdo de credenciais nos logs/documentos.

### 8.5 Checklist de validação operacional

A homologação manual relatada pelo usuário confirmou os seguintes pontos no ambiente publicado:

- [x] Frontend acessível pelo domínio Vercel.
- [x] Backend iniciado no Render e conectado ao PostgreSQL Supabase (logs de inicialização apresentados).
- [x] Comunicação Frontend–Backend após correção da origem CORS.
- [x] Envio e recebimento de e-mail de recuperação via Resend.
- [x] Link de redefinição direcionado ao Frontend Vercel após ajuste de `APP_PUBLIC_URL`.
- [x] Usuário confirmou o funcionamento após os ajustes.

Este checklist registra a homologação manual informada nesta etapa; não substitui monitoramento contínuo, teste automatizado de produção, auditoria de segurança ou declaração de prontidão para produção comercial.

## 9. Limites e autorizações

A publicação e a homologação manual descritas na seção 8 já foram realizadas. Isso não constitui autorização permanente para mudanças futuras. Continuam exigindo planejamento e autorização explícita:

- provisionar, remover ou alterar serviços/recursos Render, Vercel ou Supabase;
- publicar novas versões ou executar rollback remoto;
- comprar domínio ou alterar DNS;
- aplicar migrations, executar SQL ou alterar dados/estrutura do Supabase compartilhado;
- realizar operações destrutivas, backup/restore ou testes com impacto em dados reais;
- alterar credenciais, políticas de segurança ou configuração de e-mail.

A homologação registrada é evidência do funcionamento observado no momento do teste, não uma garantia de disponibilidade contínua nem uma declaração de prontidão para produção comercial.
