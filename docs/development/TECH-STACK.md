# Stack tecnológica — Compasso

**Status:** stack principal definida; preparação do Backend em andamento na branch `chore/backend-dev-bootstrap`.

## 1. Front-end

| Item | Definição |
| --- | --- |
| Biblioteca de interface | React |
| Linguagem | JavaScript |
| Ferramenta de desenvolvimento/build | Vite |
| Versão do Vite | **8.0.0 (fixada)** |

### Compatibilidade do Node.js

A documentação oficial do Vite 8 informa suporte a Node.js **20.19+ ou 22.12+**. A equipe ainda precisa conferir a versão disponível nos computadores da faculdade e fixar uma versão comum no repositório e no CI.

Fonte: [Documentação oficial — Vite 8](https://vite.dev/blog/announcing-vite8).

### Instalação reproduzível

- Usar um único gerenciador de pacotes para toda a equipe.
- npm é a opção inicial recomendada, ainda sujeita à confirmação.
- Versionar o arquivo de lock quando o gerenciador for confirmado.
- No CI, instalar dependências de forma reproduzível.
- Não versionar `node_modules`.

## 2. Back-end

| Item | Definição |
| --- | --- |
| Linguagem | Java |
| Versão-base | **Java 21 LTS** |
| Framework | Spring Boot |
| Versão do Spring Boot | **4.1.2** |
| Build | Maven com Maven Wrapper 3.3.4 (distribuição Maven 3.9.9) |
| Empacotamento | JAR |
| Pacote-base | `br.com.compasso` |

As dependências devem permanecer sob o gerenciamento de versões do Spring Boot; não definir versões individuais sem justificativa.

Dependências do bootstrap:
- Spring MVC (`spring-boot-starter-webmvc`) para a API REST.
- Bean Validation (`spring-boot-starter-validation`) para validação de entradas.
- Spring Data JPA (`spring-boot-starter-data-jpa`) para persistência relacional.
- PostgreSQL JDBC Driver (`org.postgresql:postgresql`).
- Flyway Core e módulo PostgreSQL para migrations versionadas.
- Spring Boot Actuator para health checks.
- Spring Boot Test para testes.
- Testcontainers PostgreSQL e integração Spring Boot para testes de integração com PostgreSQL real.

Spring Security e a integração da documentação serão configurados em etapas próprias. A estratégia de autenticação por sessão, autorização, convenções de erros e contrato OpenAPI 3.1 já foram aprovados. O contrato oficial está em `docs/api/openapi.yaml`.

## 3. Banco de dados

| Item | Definição |
| --- | --- |
| SGBD | PostgreSQL |
| Modelo | Relacional |
| Identificadores | UUIDv7 |
| Banco padrão de desenvolvimento | Projeto Supabase exclusivo para desenvolvimento |
| Banco local | Opcional, por conta de cada integrante |
| Ambiente de testes | PostgreSQL 16 e 17.11 isolados/efêmeros via Testcontainers |
| Migrações | Flyway |

A aplicação acessa PostgreSQL convencional por JDBC. O Backend não deve depender de Supabase Auth, Storage, Edge Functions ou APIs proprietárias do provedor sem decisão técnica posterior.

O projeto Supabase de desenvolvimento deve ser separado de qualquer ambiente de produção. Usar somente dados fictícios. Não versionar credenciais nem usar credenciais administrativas como acesso permanente da aplicação.

A A14 versão 3.3 determina revalidação do modelo em PostgreSQL 16. Para preservar essa compatibilidade e também reproduzir o ambiente real, Testcontainers e CI validam a migration em PostgreSQL 16 e 17.11; esta última corresponde à versão observada no Supabase Dev.

O modelo de dados e as regras de integridade estão descritos na Atividade 14 do Notion. As estruturas serão implementadas por migrations Flyway e validadas com testes de integração no PostgreSQL.

UUIDv7 deverá ser gerado pela aplicação Java por biblioteca compatível, conforme a A14. Não utilizar `UUID.randomUUID()` para as chaves do domínio.

## 4. Integração contínua

- Plataforma: GitHub Actions.
- Back-end: compilação, testes unitários e testes de integração.
- Banco de CI: PostgreSQL temporário, com dados exclusivamente fictícios.
- Front-end: instalação reproduzível, lint quando configurado, testes e build.
- Pull Requests para `main` devem passar pelas verificações antes do merge.

Não criar verificações fictícias que retornem sucesso sem executar validações reais.

## 5. Itens ainda não decididos

- Versão exata do Node.js comum aos computadores da equipe/faculdade.
- Gerenciador de pacotes JavaScript.
- Hospedagem, ambientes e estratégia de deploy de produção.
- Versão principal do PostgreSQL no projeto Supabase de desenvolvimento.
- Modalidade de conexão Supabase (Direct ou Session Pooler) para os integrantes.
- Política final de credenciais separadas para runtime e migrations.
- Biblioteca e integração da interface de documentação interativa (por exemplo, Swagger UI), se adotada.
- Detalhamento dos endpoints, DTOs, filtros e códigos de erro específicos de cada módulo.

## 6. Alterações nesta decisão

Atualizações de versões principais e tecnologias devem ser deliberadas, justificadas e validadas por Pull Request. Preservar a compatibilidade com Java 21 e as restrições dos computadores da equipe.
