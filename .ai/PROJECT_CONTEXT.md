# Contexto técnico do projeto

## Identificação
- **Projeto:** Compasso — Professor Particular de Música.
- **Natureza:** Projeto Integrador acadêmico.
- **Objetivo:** apoiar a organização da atividade de aulas particulares de música, conforme o MVP documentado no Notion.

## Estado atual

- **Backend:** MVP implementado e integrado à `main`. API em Java 21/Spring Boot 4.1.2, monólito modular com os módulos `usuario`, `professor`, `aluno`, `agenda`, `financeiro`, `pagina_publica` e `shared`. Consulte as SPECs, a arquitetura, o OpenAPI e o código para distinguir comportamento contratado de implementação efetiva.
- **Frontend:** Frentes A, B e C integradas à `main`. A revisão final de funcionamento e UX da interface continua em andamento com dados de preparação; a integração funcional real com o Backend está reservada para uma etapa conjunta posterior (Gate 2).
- **Infraestrutura:** Docker, Compose, CI e publicação da imagem Backend no GHCR integrados. **Não há deploy hospedado**; provisionamento, secrets, migrations remotas e smoke tests hospedados dependem de planejamento e autorização explícita.
- **Validações operacionais ainda pendentes:** entrega real de e-mail pelo Gmail/SMTP com credenciais do ambiente, observação de uma execução do cron diário no runtime e validações de hospedagem/integradas.

## Stack

- **Frontend:** React 19, TypeScript, Vite 8.3.8, Tailwind CSS 4, React Router DOM 7.18.6, Node.js 22 LTS e npm 10.x.
- **Backend:** Java 21 LTS, Spring Boot 4.1.2 e Maven Wrapper 3.3.4 (distribuição Maven 3.9.9).
- **Banco:** PostgreSQL 17; Supabase Dev acessado por JDBC. Banco local é opcional.
- **Migrations:** Flyway V1–V7; Hibernate utiliza `validate`. O profile padrão não executa migrations.
- **Testes de persistência:** PostgreSQL 17.11 via Testcontainers.
- **CI/CD:** GitHub Actions; publicação da imagem Backend no GHCR por tag rastreável e digest.
- **Repositório:** monorepo.

O Backend deve continuar usando PostgreSQL convencional por JDBC, sem dependência de Supabase Auth, Storage ou Edge Functions. Docker é necessário para executar localmente os testes Testcontainers, mas não para iniciar a API.

## Fontes de verdade

- **Notion:** requisitos, regras de negócio, escopo do MVP, UX, modelo de dados, decisões de produto/arquitetura e acompanhamento.
- **Repositório:** código, testes, contrato OpenAPI, arquitetura técnica, SPECs, SDAs versionadas e procedimentos de desenvolvimento/operação.
- Em caso de divergência, não escolher silenciosamente: identificar as fontes e pedir esclarecimento antes de alterar comportamento ou contrato.

**Página do projeto:** https://app.notion.com/p/PI-Professor-particular-de-musica-3a6f51667c7c82d49d00811988e84e86

**Plano do Backend:** https://app.notion.com/p/416f51667c7c81cf8477fd251963ca88

**Decisões arquiteturais:** pasta [02_DECISOES](https://www.notion.so/405f51667c7c818bbc4ec21a5d80ecff) no Notion e cópias versionadas em [cópias versionadas das SDAs](../README.md#decisões-arquiteturais). D-014 — [sessão HTTP no MVP](https://www.notion.so/419f51667c7c817ba5fdd242ffef34a8) — complementa a SDA-006.

Referências técnicas principais: [arquitetura Backend](../docs/architecture/BACKEND-ARCHITECTURE.md), [contrato OpenAPI](../docs/api/openapi.yaml), [SPECs](../README.md#especificações-funcionais-e-técnicas), [stack tecnológica](../docs/operations/TECH-STACK.md), [runbook Docker/Compose/hospedagem](../docs/operations/DEPLOYMENT.md) e [CI/CD](../docs/operations/CI.md).

## Banco de dados

A cadeia versionada contém migrations V1–V7. A última auditoria direta registrada do Supabase Dev ocorreu em 24/11/2026 e confirmou V1–V7 com checksums coincidentes; essa evidência é histórica e não representa uma nova consulta ao banco nesta revisão.

As credenciais `compasso_runtime` e `compasso_migrator` têm finalidades separadas. O runtime não deve receber privilégios administrativos nem executar migrations durante a inicialização normal. Consulte [DATABASE-SETUP.md](../backend/docs/database/DATABASE-SETUP.md) antes de qualquer operação.

## Regra de atualização

Quando uma decisão técnica ou mudança de implementação for aprovada, atualize a documentação canônica pertinente por Pull Request. Não mantenha cópias de planos temporários nem replique aqui todo o conteúdo funcional do Notion.
