# Contexto técnico do projeto

## Identificação
- **Projeto:** Compasso — Professor Particular de Música.
- **Natureza:** Projeto Integrador acadêmico.
- **Objetivo:** apoiar a organização da atividade de aulas particulares de música, conforme o MVP documentado no Notion.

## Estado atual

- **Backend:** API em Java 21/Spring Boot 4.1.2, monólito modular com os módulos `usuario`, `professor`, `aluno`, `agenda`, `financeiro`, `pagina_publica` e `shared`.
- **Frontend:** aplicação React/TypeScript integrada à API real. A topologia publicada utiliza Frontend na Vercel, Backend no Render e PostgreSQL hospedado no Supabase.
- **Infraestrutura:** Docker/Compose, GitHub Actions e publicação da imagem Backend no GHCR. O runbook descreve execução local, topologia hospedada e limites operacionais.
- **Limites:** a identidade do projeto Supabase conectado ao Render não está confirmada; a aplicação remota de V8.1–V11 no Supabase Dev não está confirmada; homologação manual não comprova monitoramento contínuo ou disponibilidade garantida. O envio via Resend foi testado no ambiente publicado; domínio próprio verificado e SMTP Gmail não estão confirmados.

## Stack

- **Frontend:** React 19, TypeScript, Vite 8.3.8, Tailwind CSS 4, React Router DOM 7.18.6, Node.js 22 LTS e npm 10.x.
- **Backend:** Java 21 LTS, Spring Boot 4.1.2 e Maven Wrapper 3.3.4 (distribuição Maven 3.9.9).
- **Banco:** PostgreSQL; Supabase é acessado por JDBC. Banco local é opcional.
- **Migrations:** Flyway V1–V11, incluindo V8.1; Hibernate utiliza `validate`. O profile padrão não executa migrations.
- **Testes de persistência:** PostgreSQL 17.11 via Testcontainers.
- **CI/CD:** GitHub Actions; publicação da imagem Backend no GHCR por tag rastreável e digest.
- **Repositório:** monorepo.

O Backend utiliza PostgreSQL convencional por JDBC, sem dependência de Supabase Auth, Storage ou Edge Functions. Docker é necessário para executar localmente os testes Testcontainers, mas não para iniciar a API diretamente.

## Fontes de verdade

- **Notion:** requisitos, regras de negócio, escopo do MVP, UX, modelo de dados e decisões de produto.
- **Repositório:** código, testes, contrato OpenAPI, arquitetura técnica, SPECs, SDAs versionadas e procedimentos de desenvolvimento/operação.
- Em caso de divergência, identificar as fontes e pedir esclarecimento antes de alterar comportamento ou contrato. Não presumir que uma decisão documentada esteja implementada sem conferir código e testes.

**Página do projeto:** https://app.notion.com/p/PI-Professor-particular-de-musica-3a6f51667c7c82d49d00811988e84e86

**Decisões arquiteturais:** pasta [02_DECISOES](https://www.notion.so/405f51667c7c818bbc4ec21a5d80ecff) no Notion e cópias versionadas em [docs/sdas](../README.md#decisões-arquiteturais). D-014 — [sessão HTTP no MVP](https://www.notion.so/419f51667c7c817ba5fdd242ffef34a8) — complementa a SDA-006.

Referências técnicas: [arquitetura Backend](../docs/architecture/BACKEND-ARCHITECTURE.md), [contrato OpenAPI](../docs/api/openapi.yaml), [SPECs](../README.md#especificações-funcionais-e-técnicas), [stack tecnológica](../docs/operations/TECH-STACK.md), [runbook](../docs/operations/DEPLOYMENT.md) e [CI/CD](../docs/operations/CI.md).

## Banco de dados

A cadeia versionada contém migrations V1–V11, incluindo V8.1. A aplicação remota de V8.1–V11 no Supabase Dev não está confirmada; não inferir o estado do banco remoto a partir dos arquivos do repositório. A identidade do projeto Supabase conectado ao Render também precisa ser confirmada antes de classificar ambientes ou executar operações.

As credenciais `compasso_runtime` e `compasso_migrator` têm finalidades separadas. O runtime não deve receber privilégios administrativos nem executar migrations durante a inicialização normal. Consulte [Configuração do banco](../backend/docs/database/DATABASE-SETUP.md) antes de qualquer operação.

## Regra de documentação

A documentação versionada descreve o estado atual e as decisões vigentes. Não duplicar planos temporários, cronologias de PR, gates, relatórios históricos ou acompanhamento de tarefas.
