# Contexto técnico do projeto

## Identificação
- **Projeto:** Compasso — Professor Particular de Música
- **Natureza:** Projeto Integrador acadêmico.
- **Comunidade atendida:** professor particular de música.
- **Objetivo geral:** apoiar a organização da atividade de aulas particulares, conforme escopo e MVP documentados no Notion.

## Estado do projeto
O repositório está em preparação para o início da implementação. A stack principal está registrada em `docs/development/TECH-STACK.md`. O bootstrap do Backend foi preparado em uma branch específica e integrado à `main`.

## Stack aprovada
- **Front-end:** React com JavaScript.
- **Ferramenta de build e desenvolvimento:** Vite **8.0.0**, versão fixada por compatibilidade com os computadores e o ambiente utilizados pela equipe na faculdade.
- **Back-end:** Java 21 LTS com Spring Boot **4.1.2**.
- **Build do backend:** Maven Wrapper 3.3.4 com distribuição Maven 3.9.9; empacotamento JAR.
- **Banco de dados:** PostgreSQL.
- **Banco padrão de desenvolvimento:** projeto Supabase dedicado ao desenvolvimento da equipe.
- **Versão do PostgreSQL no Supabase Dev:** 17.11.
- **Conexão JDBC de desenvolvimento:** Session Pooler do Supabase, porta 5432.
- **Migrations:** Flyway.
- **Credenciais:** papéis separados para runtime (`compasso_runtime`) e migrations (`compasso_migrator`), com variáveis de ambiente próprias.
- **Testes de integração:** PostgreSQL 16 isolado via Testcontainers, conforme a validação solicitada na A14; CI também valida PostgreSQL 17.11.
- **Repositório:** monorepo.
- **CI:** GitHub Actions.

O Backend deve utilizar PostgreSQL convencional por JDBC e permanecer independente de recursos proprietários do Supabase. O banco local é opcional; Docker e instalação local de PostgreSQL não são requisitos para começar a desenvolver.

## Fonte de verdade
A página principal do projeto no Notion contém o estado atual, requisitos, decisões, UX, modelo de dados e planejamento. Consulte-a antes de responder sobre comportamento esperado do produto.

**Página do projeto:** https://app.notion.com/p/PI-Professor-particular-de-musica-3a6f51667c7c82d49d00811988e84e86

**Plano de preparação do Backend:** https://app.notion.com/p/416f51667c7c81cf8477fd251963ca88

O GitHub contém o código, testes, arquitetura técnica implementada e decisões técnicas aprovadas.

## Estado das migrations
- V1: aplicada e validada no Supabase Dev.
- V2: aplicada e validada no Supabase Dev.
- Versão atual do schema: 2, registrada pelo Flyway.
- Flyway permanece desativado no perfil padrão; o perfil `migration` utiliza credenciais específicas e deve ser ativado apenas para aplicar migrations autorizadas.
- O papel de runtime não possui permissão `DELETE` em `plano_pagamento` e `pagamento`, preservando os registros históricos.

## Definições técnicas ainda pendentes
Não presumir como decididos:
- versão exata do Node.js compartilhada por todos os computadores;
- gerenciador de pacotes JavaScript;
- estratégia de autenticação/autorização;
- provedor e configuração de hospedagem de produção;
- documentação OpenAPI e padrão final de erros.

## Regra de atualização
Quando uma decisão técnica for aprovada, atualize a documentação técnica do repositório por Pull Request. Não copie para cá todo o conteúdo funcional do Notion.
