# Compasso

Plataforma web de apoio à gestão de aulas particulares de música, com área administrativa para o professor e página pública de divulgação.

**Estado geral:** o Backend do MVP e as três frentes de preparação do Frontend estão integrados ao repositório. A interface está em revisão final de funcionamento e UX com dados de preparação; a integração real com a API será uma etapa posterior. A infraestrutura Docker/Compose/CI/CD foi integrada, mas ainda não houve deploy hospedado.

## Fontes de verdade

- **Notion:** problema, comunidade, escopo do MVP, requisitos, regras de negócio, decisões de produto e acompanhamento acadêmico.
- **Repositório:** código, testes, contrato OpenAPI, arquitetura técnica, SPECs, SDAs versionadas e procedimentos de desenvolvimento/operação.
- Uma decisão funcional aprovada no Notion orienta a implementação. Alterações aprovadas de contrato e implementação devem ser refletidas na documentação versionada. Não tratar uma especificação ou rota OpenAPI como prova de implementação sem conferir código e testes.

## Estrutura

```text
.
├── .github/       # Workflows e modelos de contribuição
├── .ai/           # Contexto e regras para assistentes
├── backend/       # API Spring Boot e documentação específica do banco
├── frontend/      # Aplicação React + TypeScript
└── docs/          # Documentação compartilhada, SPECs, SDAs e contrato
```

## Começando

- [Setup local](docs/SETUP.md): preparação do ambiente e execução do Backend.
- [README do Backend](backend/README.md): visão rápida, configuração e comandos.
- [README do Frontend](frontend/README.md): preparação e execução do Frontend.
- [Contribuição](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Orientações para agentes](AGENTS.md).

## Backend

API REST em Java 21, Spring Boot 4.1.2 e PostgreSQL 17, organizada como monólito modular. O escopo funcional do MVP está implementado; a documentação por módulo está em [SPECs](docs/specs/README.md), a arquitetura em [BACKEND-ARCHITECTURE.md](docs/architecture/BACKEND-ARCHITECTURE.md) e o contrato HTTP em [OpenAPI 3.1](docs/api/openapi.yaml).

Validações operacionais ainda não devem ser confundidas com implementação: entrega real Gmail/SMTP com credenciais do ambiente, observação de execução do cron no runtime e validações integradas de hospedagem permanecem dependentes de ambiente. Relatórios E2E datados em `docs/testing/` são evidências históricas e devem ser lidos considerando seus SHAs/datas.

## Frontend

O projeto utiliza React, TypeScript, Vite e Tailwind CSS. As frentes A, B e C estão integradas; a revisão atual concentra-se em funcionamento e UX da interface com dados de preparação. A integração real com o Backend está deliberadamente reservada para uma etapa conjunta posterior. Consulte o plano vigente em [frontend/DEVELOPMENT-PLAN.md](frontend/DEVELOPMENT-PLAN.md).

## Infraestrutura

- Docker Backend, Docker Frontend, Compose backend-only e full-stack, Infra CI e Backend CD/GHCR foram integrados à `main` pela PR #65.
- A preparação do Backend para futura hospedagem foi integrada pela PR #64.
- A imagem Backend é publicada no GHCR por tag rastreável `sha-<commit>` e digest.
- **Deploy hospedado em Render/Vercel não realizado.** Provisionamento, secrets, topologia final, smoke tests e rollback devem ser tratados em etapa própria, com autorização explícita.

Consulte o [runbook de Docker, Compose e hospedagem](docs/development/DEPLOYMENT-DOCKER-CD.md) para estado e procedimentos operacionais. O [setup de CI](docs/development/CI-SETUP.md) descreve os workflows, gates e evidências.

## Banco de dados

Flyway é a fonte versionada do schema; a cadeia atual contém migrations V1–V7. Testes de persistência usam PostgreSQL 17.11 via Testcontainers. A última auditoria direta registrada do Supabase Dev ocorreu em 24/11/2026 e confirmou V1–V7 com checksums coincidentes; trata-se de evidência histórica, não de uma nova verificação do estado atual do banco.

- [Configuração do Supabase Dev](backend/docs/database/DATABASE-SETUP.md)
- [PostgreSQL local opcional](backend/docs/database/LOCAL-DATABASE.md)
- [Regras de integridade](backend/docs/database/INTEGRITY-RULES.md)

Não aplicar migrations no banco compartilhado sem revisão e autorização explícita.

## Documentação de referência

- [Stack tecnológica](docs/development/TECH-STACK.md)
- [Arquitetura do Backend](docs/architecture/BACKEND-ARCHITECTURE.md)
- [Decisões arquiteturais (SDAs)](docs/sdas/README.md)
- [Especificações dos módulos](docs/specs/README.md)
- [Contrato OpenAPI](docs/api/openapi.yaml)
- [Segurança](docs/security/SECURITY-CHECKLIST.md)
- [Runbook de infraestrutura](docs/development/DEPLOYMENT-DOCKER-CD.md)

O Notion mantém requisitos, decisões funcionais e acompanhamento. As SDAs permanecem registradas no Notion e também são mantidas como documentos versionados no repositório.
