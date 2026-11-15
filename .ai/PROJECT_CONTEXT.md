# Contexto técnico do projeto

## Identificação
- **Projeto:** Compasso — Professor Particular de Música
- **Natureza:** Projeto Integrador acadêmico.
- **Comunidade atendida:** professor particular de música.
- **Objetivo geral:** apoiar a organização da atividade de aulas particulares, conforme escopo e MVP documentados no Notion.

## Estado do projeto
O repositório está em preparação para o início da implementação. O bootstrap do Backend foi preparado e integrado à `main`. Consulte o código e os documentos de desenvolvimento para o estado operacional atual.

## Stack aprovada
- **Front-end:** React com JavaScript.
- **Build e desenvolvimento:** Vite 8.0.0.
- **Back-end:** Java 21 LTS com Spring Boot 4.1.2.
- **Build do backend:** Maven Wrapper 3.3.4 com distribuição Maven 3.9.9; empacotamento JAR.
- **Banco de dados:** PostgreSQL.
- **Banco padrão de desenvolvimento:** projeto Supabase dedicado à equipe; versão atual 17.11.
- **Conexão JDBC:** Session Pooler do Supabase, porta 5432.
- **Migrations:** Flyway.
- **Credenciais:** `compasso_runtime` para runtime e `compasso_migrator` para migrations.
- **Testes de integração:** Testcontainers com PostgreSQL 17.
- **Repositório:** monorepo.
- **CI:** GitHub Actions.

O backend deve utilizar PostgreSQL convencional por JDBC e permanecer independente de recursos proprietários do Supabase. Banco local é opcional. Docker é necessário para executar localmente os testes Testcontainers, mas não para iniciar a API.

## Fonte de verdade
A página principal do projeto no Notion contém o estado atual, requisitos, decisões, UX, modelo de dados e planejamento. Consulte-a antes de responder sobre comportamento esperado do produto.

**Página do projeto:** https://app.notion.com/p/PI-Professor-particular-de-musica-3a6f51667c7c82d49d00811988e84e86

**Plano de preparação do Backend:** https://app.notion.com/p/416f51667c7c81cf8477fd251963ca88

**Decisões arquiteturais (SDA):** pasta `02_DECISOES` no Notion.

O GitHub contém código, testes e a referência técnica para implementação em `docs/architecture/BACKEND-ARCHITECTURE.md`. As convenções globais e o contrato HTTP ficam em `docs/api/README.md` e `docs/api/openapi.yaml` (OpenAPI 3.1). Nesta primeira versão, o contrato formaliza as convenções globais e `GET /api/v1/auth/me`; os demais endpoints serão adicionados após as SPECs.

## Estado das migrations
- V1 e V2 aplicadas e validadas no Supabase Dev.
- Versão atual do schema: 2, registrada pelo Flyway.
- Flyway permanece desativado no profile padrão; o profile `migration` utiliza credenciais específicas.
- O papel de runtime não possui permissão `DELETE` em `plano_pagamento` e `pagamento`, preservando registros históricos.

## Regra de atualização
Quando uma decisão técnica for aprovada, atualize a documentação técnica do repositório por Pull Request. Não copie para cá todo o conteúdo funcional do Notion.
