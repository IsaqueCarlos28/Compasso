# Stack tecnológica — Compasso

**Status:** stack principal definida; bootstrap e preparação técnica do Backend integrados à `main`. A implementação funcional dos módulos continua pendente.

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

A estratégia de autenticação stateful com Spring Security e sessão HTTP está aprovada (D-014/SDA-006), mas a dependência e os fluxos ainda precisam ser implementados no backend. O contrato OpenAPI 3.1 já está definido em `docs/api/openapi.yaml` e validado por lint na CI; isso não significa que os endpoints estejam implementados. As convenções de erro também estão especificadas no contrato.

## 3. Banco de dados

| Item | Definição |
| --- | --- |
| SGBD | PostgreSQL |
| Modelo | Relacional |
| Identificadores | UUIDv7 |
| Banco padrão de desenvolvimento | Projeto Supabase exclusivo para desenvolvimento |
| Banco local | Opcional, por conta de cada integrante |
| Ambiente de testes na CI | PostgreSQL 17.11 efêmero via Testcontainers |
| Migrações | Flyway |

A aplicação acessa PostgreSQL convencional por JDBC. O Backend não deve depender de Supabase Auth, Storage, Edge Functions ou APIs proprietárias do provedor sem decisão técnica posterior.

O projeto Supabase de desenvolvimento deve ser separado de qualquer ambiente de produção. Usar somente dados fictícios. Não versionar credenciais nem usar credenciais administrativas como acesso permanente da aplicação.

A CI atual executa os testes de persistência com PostgreSQL 17.11, correspondente ao Supabase Dev. PostgreSQL 16 não faz parte da matriz atual, portanto essa compatibilidade não deve ser descrita como validada. Se a equipe ainda precisar de uma validação adicional em PostgreSQL 16 por exigência da versão vigente da A14, ela deverá ser confirmada e planejada separadamente.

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
- Estratégia de autenticação e autorização.
- Hospedagem, ambientes e estratégia de deploy de produção.
- Modalidade de conexão Supabase (Direct ou Session Pooler) adequada à rede de cada integrante.
- Hospedagem, ambientes e estratégia de deploy de produção.
- Versão comum do Node.js e gerenciador de pacotes JavaScript.

## 6. Alterações nesta decisão

Atualizações de versões principais e tecnologias devem ser deliberadas, justificadas e validadas por Pull Request. Preservar a compatibilidade com Java 21 e as restrições dos computadores da equipe.
