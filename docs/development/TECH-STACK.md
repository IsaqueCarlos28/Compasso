# Stack tecnológica — Compasso

**Status:** decisões principais aprovadas pela equipe em 09/11/2026; backend inicializado em 10/11/2026.

## 1. Front-end

| Item | Definição |
| --- | --- |
| Biblioteca de interface | React |
| Linguagem | JavaScript |
| Ferramenta de desenvolvimento/build | Vite |
| Versão do Vite | **8.0.0 (fixada)** |

### Por que Vite 8.0.0 está fixado?

A equipe utiliza essa versão durante o semestre e ela é compatível com os computadores disponíveis na faculdade. Manter a mesma versão reduz diferenças de ambiente e evita retrabalho com dependências durante o prazo do projeto.

**Regra:** não atualizar Vite automaticamente nem trocar sua versão sem decisão conjunta e teste nos computadores da faculdade.

### Compatibilidade do Node.js

A documentação oficial do Vite 8 informa suporte a Node.js **20.19+ ou 22.12+**. O projeto deverá usar uma versão de Node que atenda a esse requisito em todos os ambientes.

Antes de criar o projeto e o workflow de CI, a equipe precisa conferir qual versão está instalada nos computadores da faculdade e escolher uma versão comum. Depois, essa versão deverá ser fixada no repositório (por exemplo, em `.nvmrc` e no campo `engines` do `package.json`) e utilizada também no GitHub Actions.

Fonte: [Documentação oficial — Vite 8](https://vite.dev/blog/announcing-vite8).

### Instalação reproduzível

- Usar um único gerenciador de pacotes para toda a equipe.
- npm é a opção inicial recomendada por acompanhar o Node.js.
- Versionar o arquivo de lock (`package-lock.json`, caso npm seja confirmado).
- No CI, instalar dependências com `npm ci`, nunca com uma instalação que ignore o lockfile.
- Não versionar `node_modules`.

## 2. Back-end

| Item | Definição |
| --- | --- |
| Linguagem | Java |
| Versão-base | **Java 21 LTS** |
| Framework | Spring Boot |
| Versão do Spring Boot | **4.1.2** |
| Build | Maven |
| Empacotamento | JAR |
| Pacote-base | `br.com.compasso` |

O projeto utiliza Spring Boot 4.1.2, release estável, com Java 21. As dependências devem permanecer sob o gerenciamento de versões do Spring Boot; não definir versões individuais sem justificativa.

Dependências iniciais:
- Spring MVC (`spring-boot-starter-webmvc`) para a API REST.
- Bean Validation (`spring-boot-starter-validation`) para validação de entradas.
- Spring Data JPA (`spring-boot-starter-data-jpa`) para persistência relacional.
- PostgreSQL JDBC Driver (`org.postgresql:postgresql`).
- Spring Boot Actuator (`spring-boot-starter-actuator`) para health checks.
- Spring Boot Test (`spring-boot-starter-test`) para testes.
- Testcontainers PostgreSQL e integração Spring Boot para testes de integração com PostgreSQL real em container.

Spring Security, ferramenta de migração, documentação OpenAPI e estratégia de autenticação permanecem fora do bootstrap até serem definidas conforme os requisitos do MVP.

## 3. Banco de dados

| Item | Definição |
| --- | --- |
| SGBD | PostgreSQL |
| Modelo | Relacional |
| Identificadores | UUIDv7 |
| Ambiente de testes | PostgreSQL isolado/efêmero via Testcontainers |

O modelo de dados e as regras de integridade estão descritos na Atividade 14 do Notion. As estruturas deverão ser implementadas por migrações versionadas e validadas com testes de integração no PostgreSQL.

UUIDv7 deverá ser gerado pela aplicação Java por uma biblioteca compatível, conforme a decisão registrada na Atividade 14. Não utilizar `UUID.randomUUID()` para as chaves do domínio.

## 4. Integração contínua

- Plataforma: GitHub Actions.
- Front-end: instalação reproduzível, lint (quando configurado), testes e build.
- Back-end: compilação, testes unitários e testes de integração.
- Banco de CI: PostgreSQL temporário, com dados exclusivamente fictícios.
- Pull Requests para `main` devem passar pelas verificações antes do merge.

Os workflows serão criados quando os projetos tiverem seus arquivos de build, scripts e versões fixados. Não criar verificações fictícias que retornem sucesso sem executar validações reais.

## 5. Itens ainda não decididos

- Versão exata do Node.js comum aos computadores da equipe/faculdade.
- Gerenciador de pacotes JavaScript (npm recomendado, ainda a confirmar).
- Estratégia de autenticação e autorização.
- Hospedagem, ambientes e estratégia de deploy.
- Ferramenta de migração do PostgreSQL.
- Estratégia de documentação OpenAPI.
- Convenções finais de API e tratamento padronizado de erros.

## 6. Alterações nesta decisão

Qualquer atualização de versões principais, especialmente Vite e Node.js, deve ser feita por Pull Request, com justificativa e validação nos computadores da faculdade e no CI. A versão do Spring Boot também deve ser atualizada deliberadamente, preservando a compatibilidade com Java 21.
