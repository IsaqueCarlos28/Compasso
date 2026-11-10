# Backend — Compasso API

API REST do projeto Compasso, construída com Java 21 e Spring Boot 4.1.2.

## Requisitos locais

- JDK 21.
- Maven 3.6.3 ou superior.
- PostgreSQL disponível localmente.

> O Maven Wrapper será adicionado assim que puder ser gerado e validado no ambiente de desenvolvimento da equipe.

## Configuração do banco local

Crie um banco PostgreSQL chamado `compasso` e um usuário local com acesso a ele. A configuração padrão da aplicação espera:

- Banco: `compasso`
- Usuário: `compasso`
- Senha: `compasso_dev_only`

Esses valores são apenas conveniências para desenvolvimento local. Não reutilize essa senha em ambientes compartilhados ou de produção. Em outros ambientes, configure as variáveis `DB_URL`, `DB_USERNAME` e `DB_PASSWORD`.

A aplicação usa `spring.jpa.hibernate.ddl-auto=validate`: ela não cria nem altera tabelas automaticamente. Como o schema ainda será implementado com migrações versionadas, a aplicação poderá não iniciar até que as tabelas esperadas sejam criadas.

## Executar

Na pasta `backend`:

```bash
mvn spring-boot:run
```

Para executar os testes:

```bash
mvn test
```

Para gerar o JAR:

```bash
mvn clean package
```

## Health check

Com a aplicação em execução:

- `GET /actuator/health`
- `GET /actuator/health/liveness`
- `GET /actuator/health/readiness`

Apenas os endpoints `health` e `info` são expostos via HTTP. Detalhes internos de saúde não são expostos.

## Estado do backend

Este é o bootstrap inicial. Ainda não foram adicionados:
- entidades e repositórios do domínio;
- migrações do PostgreSQL;
- autenticação e autorização;
- contrato definitivo da API;
- testes de integração com PostgreSQL.

As próximas estruturas devem seguir o modelo de dados e os requisitos aprovados no Notion. Não invente campos ou regras de negócio durante a implementação.
