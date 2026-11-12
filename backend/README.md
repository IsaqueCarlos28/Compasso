# Backend — Compasso API

API REST do projeto Compasso, construída com Java 21 e Spring Boot 4.1.2.

## Requisitos

- Git.
- JDK 21.
- Acesso autorizado ao projeto Supabase de desenvolvimento.
- IDE compatível com Java (recomendada, mas não obrigatória).

O fluxo padrão não exige Docker, instalação local do PostgreSQL nem Maven global. O repositório inclui Maven Wrapper 3.3.4.

## Configuração do ambiente

1. Solicite à pessoa responsável pelo ambiente as informações de conexão do Supabase de desenvolvimento por um canal privado.
2. Copie `.env.example` para `.env` na pasta `backend`.
3. Preencha `DB_URL`, `DB_USERNAME` e `DB_PASSWORD` com os dados recebidos.
4. Não compartilhe nem versione o arquivo `.env`.

A URL JDBC deve seguir o formato:

```properties
DB_URL=jdbc:postgresql://HOST:PORTA/postgres?sslmode=require
DB_USERNAME=USUARIO_DO_BANCO
DB_PASSWORD=SENHA_DO_BANCO
```

Use os valores de host, porta e usuário correspondentes ao método de conexão escolhido no Supabase (conexão direta ou Session Pooler). Não suponha que o usuário do pooler seja igual ao usuário da conexão direta.

Consulte [Configuração do banco de desenvolvimento](docs/database/DATABASE-SETUP.md) para detalhes e cuidados.

## Executar

Na pasta `backend`:

Linux/macOS:
```bash
./mvnw spring-boot:run
```

Windows PowerShell:
```powershell
.\mvnw.cmd spring-boot:run
```

O Maven Wrapper baixa a distribuição Maven fixada no repositório na primeira execução. Não é necessário instalar Maven globalmente.

## Testes

Linux/macOS:
```bash
./mvnw test
```

Windows PowerShell:
```powershell
.\mvnw.cmd test
```

Os testes de integração utilizam PostgreSQL efêmero via Testcontainers. Para executá-los localmente, o ambiente precisa ter Docker compatível com Testcontainers. Isso não é requisito para executar a aplicação no fluxo padrão com Supabase. A CI executará os testes em runner com Docker disponível.

## Health check

Com a aplicação em execução:

- `GET /actuator/health`
- `GET /actuator/health/liveness`
- `GET /actuator/health/readiness`

Apenas os endpoints `health` e `info` são expostos via HTTP. Detalhes internos de saúde não são expostos.

## Banco de dados e migrations

- PostgreSQL é o banco oficial do projeto.
- Flyway é a fonte versionada do schema em `src/main/resources/db/migration`.
- Hibernate usa `ddl-auto=validate`: não cria nem altera tabelas.
- Não faça alterações manuais de schema no painel do Supabase como procedimento normal.
- Não edite migrations já aplicadas; crie uma nova migration corretiva.
- Não execute testes automatizados destrutivos no banco compartilhado.

A migration inicial foi criada a partir da A14 versão 3.3 e a CI valida o schema em PostgreSQL 16, conforme a versão indicada na seção de validação da A14. Antes de aplicar a migration no banco compartilhado, confirme que o projeto Supabase Dev utiliza a mesma versão principal.

Por padrão, Flyway não executa migrations ao iniciar a API. Para uma alteração aprovada no banco compartilhado, somente a pessoa autorizada deve configurar `FLYWAY_USERNAME` e `FLYWAY_PASSWORD` e iniciar uma vez com o perfil `migration`:

Linux/macOS:
```bash
SPRING_PROFILES_ACTIVE=migration ./mvnw spring-boot:run
```

Windows PowerShell:
```powershell
$env:SPRING_PROFILES_ACTIVE = "migration"
.\\mvnw.cmd spring-boot:run
Remove-Item Env:SPRING_PROFILES_ACTIVE
```

O perfil `migration` usa credenciais separadas para Flyway. A API continua usando `DB_USERNAME` e `DB_PASSWORD` para runtime.

## Segurança do ambiente

- Use somente dados fictícios/sintéticos.
- Nunca utilize credenciais de produção no desenvolvimento.
- Nunca versione `.env`, senhas, tokens ou connection strings reais.
- Não use credenciais administrativas do Supabase como credenciais permanentes da aplicação.
- O Supabase de desenvolvimento deve permanecer separado de qualquer futuro ambiente de produção.

## PostgreSQL local (opcional)

Quem preferir executar PostgreSQL localmente pode seguir [PostgreSQL local opcional](docs/database/LOCAL-DATABASE.md). Essa configuração é individual e não é requisito para contribuir com o Backend.

## Estado do Backend

Este é o bootstrap inicial. Ainda não foram adicionados:
- entidades e repositórios do domínio;
- autenticação e autorização;
- contrato definitivo da API.

A migration inicial existe, mas sua aplicação no Supabase compartilhado depende da confirmação da versão do PostgreSQL e da liberação das credenciais próprias de migration.

As próximas estruturas devem seguir o modelo de dados e os requisitos aprovados no Notion. Não invente campos ou regras de negócio durante a implementação.
