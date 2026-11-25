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
| `EMAIL_PROVIDER` | Sim | — | `noop` (não envia; registra assunto) ou `resend` (API REST). Ausência impede inicialização. |
| `EMAIL_FROM` | Com `resend` | vazio | Remetente transacional. Obrigatório com `resend`. |
| `RESEND_API_KEY` | Com `resend` | — | Chave Resend; nunca versionar/logar. |
| `APP_PUBLIC_URL` | Não | `http://localhost:5173` | Base para links de verificação/recuperação. |
| `PORT` | Não | `8080` | Porta HTTP. |
| `FLYWAY_ENABLED` | Não | `false` | Habilita Flyway na inicialização; use apenas com coordenação/autorização. |
| `FLYWAY_USERNAME` / `FLYWAY_PASSWORD` | Profile `migration` | — | Credenciais separadas para DDL/Flyway. |

**Limitações operacionais:** com `EMAIL_PROVIDER=noop`, o fluxo por e-mail não pode ser concluído manualmente. Com `resend` usando `onboarding@resend.dev` (sem domínio verificado), a entrega real fica restrita ao destinatário autorizado pela conta Resend; envio a destinatários arbitrários exige domínio próprio verificado.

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

Limitações atuais do MVP: sessão/limitadores em memória pressupõem instância única; política final de cookies `Secure`/`SameSite`/`Domain`, HTTPS/proxy e CORS de produção dependem da topologia de hospedagem.

## PostgreSQL local (opcional)

Quem preferir executar PostgreSQL localmente pode seguir [PostgreSQL local opcional](docs/database/LOCAL-DATABASE.md). Configuração individual, não obrigatória.

## Estado do Backend

Estado técnico de referência: `main` em `add5e1211b92a09274e22445cbc6f17eeaab74ed` (25/11/2026), após integração da Fase 2.8.6 (PR #47). Detalhamento em [IMPLEMENTATION-STATUS.md](../docs/development/IMPLEMENTATION-STATUS.md).

**Implementado (evidência em código/testes/PRs integradas):**

- **Fundação:** Spring Boot 4.1.2/Java 21, validação, Problem Details, `X-Request-Id`, UUIDv7, Actuator, e-mail pós-commit (`noop`/`resend`).
- **Usuário/Auth:** cadastro, verificação, login/logout, `/auth/me`, recuperação/reenvio, aceite legal, sessão/CSRF/CORS, reautenticação sensível e endurecimento 2.8.6.
- **Professor:** `GET/PATCH /professor`.
- **Aluno:** cadastro, consulta/filtros, edição, reativação, inativação com prévia e efeitos transversais, histórico de aulas, exportação CSV e anonimização.
- **Agenda:** criação/recorrência, consulta, edição, remarcação, cancelamento, status e prévias; integração transacional com Financeiro.
- **Financeiro:** planos, cobranças, geração mensal/por aula, baixa, cancelamento, encerramento e exportação CSV.
- **Página pública:** perfil/modalidades/publicação, consulta pública por slug, indicadores privados e eventos públicos de analytics.
- **Conta do titular (RF44):** exportação e encerramento com coordenação transacional e invalidação de sessões.
- **Fechamento 2.8.x:** PRs #42–#47 (concorrência/atomicidade/revisão funcional/OpenAPI/migrations/segurança).

**Pendências reais / dependentes de ambiente:**

- Validação operacional de e-mail em ambiente hospedado com domínio/remetente verificados e credenciais seguras.
- Configuração final de hospedagem: HTTPS, proxy, domínios, cookies e CORS de produção.
- Docker, CD e deploy com aprovação manual (planejados, não implementados).
- Validação ponta a ponta integrada com o Frontend quando as jornadas forem implementadas.

## Docker (imagem do Backend)

Escopo 3.2: somente imagem Docker do Backend. Nao ha docker-compose, migrate em container nem Docker do Frontend.

### Build
Na raiz do repositorio:
```powershell
docker build -t compasso-backend:local -f backend/Dockerfile backend
```

### Executar (exemplo)
Variaveis obrigatorias: DB_URL, DB_USERNAME, DB_PASSWORD, EMAIL_PROVIDER (ex.: noop), APP_PUBLIC_URL, CORS_ALLOWED_ORIGINS (canonico). Nao use localhost como host do DB dentro do container sem ajuste.
```powershell
docker run --rm -p 8080:8080 -e PORT=8080 -e DB_URL="jdbc:postgresql://HOST:5432/DB?sslmode=require" -e DB_USERNAME="USUARIO" -e DB_PASSWORD="SENHA" -e EMAIL_PROVIDER="noop" -e APP_PUBLIC_URL="http://localhost:5173" -e CORS_ALLOWED_ORIGINS="http://localhost:5173" --name compasso-backend compasso-backend:local
```

### Health
- GET /actuator/health
- GET /actuator/health/liveness
- GET /actuator/health/readiness
Sem HEALTHCHECK no Dockerfile (3.2); use os endpoints acima no orquestrador.

### Logs/parar
- docker logs -f compasso-backend
- docker stop compasso-backend

### Limitacoes 3.2
- Flyway desabilitado por padrao; migrations nao executam automaticamente.
- Perfil migration hoje sobe a aplicacao completa (nao comprovado terminar sozinho); estrategia em etapa posterior.
- Sessoes em memoria; restart encerra sessoes.
- ENTRYPOINT exec para sinais SIGTERM; sem server.shutdown gracioso configurado.

## Docker, CD e deploy
Imagem do Backend (3.2) disponivel. Compose, migrate em container, CD e deploy continuam pendentes. Nao fazer deploy sem autorizacao. Ver docs/development/DEPLOYMENT-DOCKER-CD.md.
