# Compasso

Plataforma web de apoio à gestão de aulas particulares de música, com área administrativa para o professor e página pública de divulgação.

**Estado geral:** o MVP está integrado à `main` e publicado com Frontend na Vercel, Backend no Render e PostgreSQL no Supabase. A integração real Frontend–Backend e a homologação complementar do ambiente publicado estão registradas em documentação versionada. Isso representa o estado observado nas validações documentadas, não uma garantia de disponibilidade contínua nem uma declaração automática de prontidão comercial.

## Fontes de verdade

- **Notion:** problema, comunidade, escopo do MVP, requisitos, regras de negócio, decisões de produto e acompanhamento acadêmico.
- **Repositório:** código, testes, contrato OpenAPI, arquitetura técnica, SPECs, SDAs versionadas e procedimentos de desenvolvimento/operação.
- **Código e testes:** evidência do comportamento implementado. SPEC, OpenAPI ou plano isoladamente não comprovam implementação ou validação.
- **Registros de QA/homologação:** documentam o que foi executado, em qual data/ambiente e com quais limitações.

Quando houver divergência entre fontes, registrar e resolver explicitamente; não alterar silenciosamente uma regra aprovada nem tratar documentação antiga como estado atual.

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

A integração Frontend–Backend está presente e a homologação manual do ambiente publicado está registrada. Isso não comprova monitoramento contínuo, execução observada de todos os schedulers ou prontidão comercial. Relatórios E2E datados em `docs/testing/` são evidências históricas e devem ser lidos considerando seus SHAs/datas.

## Frontend

O projeto utiliza React, TypeScript, Vite e Tailwind CSS, integrado à API real por cliente HTTP centralizado. A sessão usa cookies e CSRF conforme o contrato do Backend. Consulte o [README do Frontend](frontend/README.md) para execução e configuração.

## Infraestrutura

- Docker Backend, Docker Frontend, Compose backend-only e full-stack, Infra CI e Backend CD/GHCR foram integrados à `main` pela PR #65.
- A preparação técnica inicial do Backend para hospedagem foi integrada pela PR #64; a topologia publicada posteriormente está descrita abaixo e no runbook.
- A imagem Backend é publicada no GHCR por tag rastreável `sha-<commit>` e digest.
- **Hospedagem documentada:** Frontend na Vercel, Backend no Render e PostgreSQL no Supabase. A homologação manual está registrada no runbook; isso não equivale a monitoramento contínuo nem a uma garantia de disponibilidade.

Consulte o [runbook de Docker, Compose e hospedagem](docs/development/DEPLOYMENT-DOCKER-CD.md) para estado e procedimentos operacionais. O [setup de CI](docs/development/CI-SETUP.md) descreve os workflows, gates e evidências.

## Banco de dados

Flyway é a fonte versionada do schema; a cadeia na `main` contém migrations V1–V11, incluindo V8.1. Testes de persistência usam PostgreSQL 17.11 via Testcontainers. A última auditoria direta registrada do Supabase Dev ocorreu em 24/11/2026 e observou V1–V7; trata-se de evidência histórica, não de uma nova verificação do banco remoto. Não presumir que todas as migrations existentes na `main` estejam aplicadas no Supabase.

- [Configuração do Supabase Dev](backend/docs/database/DATABASE-SETUP.md)
- [PostgreSQL local opcional](backend/docs/database/LOCAL-DATABASE.md)
- [Regras de integridade](backend/docs/database/INTEGRITY-RULES.md)

Não aplicar migrations no banco compartilhado sem revisão e autorização explícita.

## Mapa da documentação

| Assunto | Documento |
|---|---|
| Setup local | [docs/SETUP.md](docs/SETUP.md) |
| Stack e versões | [TECH-STACK.md](docs/development/TECH-STACK.md) |
| Arquitetura Backend | [BACKEND-ARCHITECTURE.md](docs/architecture/BACKEND-ARCHITECTURE.md) |
| Requisitos e comportamento | [SPECs](docs/specs/README.md) |
| Decisões arquiteturais | [SDAs](docs/sdas/README.md) |
| Contrato HTTP | [OpenAPI](docs/api/openapi.yaml) |
| CI | [CI-SETUP.md](docs/development/CI-SETUP.md) |
| Deploy e operação | [DEPLOYMENT-DOCKER-CD.md](docs/development/DEPLOYMENT-DOCKER-CD.md) |
| Integração Gate 2 | [GATE-2-INTEGRATION-RECORD.md](docs/development/GATE-2-INTEGRATION-RECORD.md) |
| Evidências de testes | [docs/testing/](docs/testing/) |

## Documentação de referência

- [Stack tecnológica](docs/development/TECH-STACK.md)
- [Arquitetura do Backend](docs/architecture/BACKEND-ARCHITECTURE.md)
- [Decisões arquiteturais (SDAs)](docs/sdas/README.md)
- [Especificações dos módulos](docs/specs/README.md)
- [Contrato OpenAPI](docs/api/openapi.yaml)
- [Segurança](docs/security/SECURITY-CHECKLIST.md)
- [Runbook de infraestrutura](docs/development/DEPLOYMENT-DOCKER-CD.md)

O Notion mantém requisitos, decisões funcionais e acompanhamento. As SDAs permanecem registradas no Notion e também são mantidas como documentos versionados no repositório.
