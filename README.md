# Compasso

Plataforma web de apoio à gestão de aulas particulares de música, com área administrativa para o professor e página pública de divulgação.

> **Status:** em desenvolvimento. O Backend do MVP está implementado; Docker Backend, publicação de imagem no GHCR e Compose inicial (Backend + Supabase externo) estão integrados e validados localmente. A preparação do Backend para hospedagem foi integrada pela PR #64. A integração funcional do Frontend segue em andamento pela Frente B; a preparação full-stack de infraestrutura está planejada até a Fase 5, sem deploy hospedado nesta etapa.

## Fontes de verdade

- **Notion:** problema, comunidade, MVP, requisitos, regras de negócio, decisões de produto, UX e acompanhamento acadêmico.
- **Este repositório:** código-fonte, contrato OpenAPI, arquitetura técnica, SPECs de módulos, testes, instruções de desenvolvimento e automações.
- **Regra de sincronização:** uma decisão de produto aprovada no Notion orienta a implementação; alterações de contrato, arquitetura ou comportamento técnico devem ser refletidas neste repositório na mesma PR. Não trate itens especificados no OpenAPI/SPEC como implementados sem evidência no código e nos testes.

## Estrutura

```text
.
├── .github/                 # Workflows e modelos de contribuição
├── .ai/                     # Contexto e regras para assistentes de IA
├── docs/                    # Documentação técnica do software
├── frontend/                # Aplicação React + TypeScript
├── backend/                 # API Spring Boot
└── infrastructure/          # Área reservada para configurações de infraestrutura
```

## Começando

Consulte o [guia de Setup Local](docs/SETUP.md) para preparar o ambiente e executar o backend pelo terminal, inclusive em Windows sem acesso de administrador. O [README do backend](backend/README.md) contém instruções específicas da API e do banco. Para o frontend, consulte [frontend/README.md](frontend/README.md).

Outras referências:

- [Contribuição](CONTRIBUTING.md)
- [Segurança](SECURITY.md)
- [Contexto para IAs](AGENTS.md)
- [Stack tecnológica](docs/development/TECH-STACK.md)
- [Status de implementação](docs/development/IMPLEMENTATION-STATUS.md)
- [Preparação de CI/CD](docs/development/CI-SETUP.md)
- [Ordem de desenvolvimento do backend](docs/development/DEVELOPMENT-ORDER.md)
- [Plano de infraestrutura — Fases 1–5](docs/development/DEPLOYMENT-DOCKER-CD.md)
- [Auditoria crítica do plano de infraestrutura](docs/development/INFRASTRUCTURE-PLAN-AUDIT.md)
- [Contrato HTTP OpenAPI 3.1](docs/api/openapi.yaml)
- [SPECs dos módulos](docs/specs/)

## Estado da implementação

### Backend

A API utiliza Java 21, Spring Boot 4.1.2, Spring Data JPA/Hibernate, PostgreSQL 17 e Flyway, organizada como monólito modular. O estado detalhado e datado está em [docs/development/IMPLEMENTATION-STATUS.md](docs/development/IMPLEMENTATION-STATUS.md).

**Implementado na `main` (evidência em código, testes e PRs integradas):**

- **Usuário/autenticação:** cadastro, verificação de e-mail, login/logout, sessão stateful (`JSESSIONID`), `/auth/me`, recuperação de senha, reenvio e aceite legal. Segurança com Spring Security, CSRF por cookie/header, CORS restrito por origem explícita, controle de reautenticação sensível e invalidação de sessões em fluxos críticos.
- **Professor:** consulta e atualização do perfil (`GET/PATCH /professor`).
- **Aluno:** cadastro, consulta/filtros, edição, reativação, inativação com prévia e efeitos transversais, histórico de aulas, exportação CSV e anonimização.
- **Agenda:** criação/recorrência, consulta, edição, remarcação, cancelamento, status, prévias e integração transacional com Financeiro.
- **Financeiro:** planos, cobranças, geração mensal, geração/ajuste por aula, baixa, cancelamento, encerramento e exportação CSV.
- **Página pública:** perfil público, modalidades, publicação, consulta pública por slug, indicadores privados e registro público de eventos de analytics.
- **Conta do titular (RF44):** exportação de dados e encerramento de conta, com coordenação transacional e invalidação de sessões conforme implementação.
- **Contrato HTTP:** OpenAPI 3.1 versionado em `docs/api/openapi.yaml`, com lint na CI; erros no formato Problem Details (RFC 9457).

**Pendências reais (não tratadas como concluídas):**

- Integração/validação operacional real de entrega de e-mail em ambiente hospedado com domínio/remetente verificados e credenciais configuradas.
- Configuração final de hospedagem: HTTPS/proxy, origens públicas, política final de cookies e CORS por ambiente.
- Regressão E2E abrangente e demais pendências de auditoria documentadas em `docs/testing/`.
- Fechamento funcional ponta a ponta com o Frontend após a implementação das jornadas e integração real.

### Frontend

A aplicação utiliza React 19, TypeScript, Vite e Tailwind CSS, com TypeScript strict, cliente HTTP centralizado, testes e CI. As Frentes A e C estão integradas no escopo de implementação frontend; a Frente B (Alunos e Financeiro) está em andamento. A integração real global com o Backend e a regressão E2E integrada permanecem em etapa posterior. Consulte [frontend/DEVELOPMENT-PLAN.md](frontend/DEVELOPMENT-PLAN.md).

### Infraestrutura

- **Docker Backend:** Dockerfile multi-stage e `.dockerignore`, PR #50; build e execução local validados.
- **GHCR / Backend CD:** PR #52 (evoluído na Fase 4); publicação da imagem `ghcr.io/isaquecarlos28/compasso-backend` por tag rastreável `sha-<commit>` e digest `sha256:<digest>` imutável do artefato (sem tag mutável `:main`), condicionada ao Backend CI verde para o mesmo SHA.
- **Docker Compose inicial:** PR #54; Backend + Supabase externo, sem Frontend, PostgreSQL local ou migrations automáticas; validação local registrada.
- **Preparação Backend para Render:** PR #64; cookies configuráveis para HTTPS, forwarded headers e graceful shutdown. Não representa criação de serviço nem deploy.
- **Próximas fases de infraestrutura:** Docker Frontend, Compose full-stack, consolidação de CI/CD e preparação de configurações Render/Vercel/Supabase. O plano atual termina na Fase 5 e **não autoriza deploy hospedado**.

### Banco de dados e contrato

- PostgreSQL 17 é a versão de referência; os testes de integração e validações automatizadas usam PostgreSQL 17.11 via Testcontainers.
- Flyway contém migrations versionadas **V1 a V7** no repositório. A última auditoria direta registrada do Supabase Dev (24/11/2026) confirmou V1–V7 aplicadas, com checksums coincidentes com os arquivos SQL da `main`. Essa é uma evidência histórica: não deduza estado atual do banco compartilhado apenas pela presença das migrations no Git e não execute migrations em banco compartilhado sem autorização explícita.
- O contrato HTTP do MVP está especificado em [OpenAPI 3.1](docs/api/openapi.yaml). A presença de rota no contrato deve ser conferida contra código e testes antes de ser tratada como comportamento validado.

## Integração recente

- PRs #42–#47: fechamento funcional/transversal, OpenAPI, testes estruturais de migrations e endurecimento de segurança do Backend.
- PR #50: Dockerização do Backend 3.2.
- PR #52: publicação automática da imagem Backend no GHCR.
- PR #54: Compose inicial Backend + Supabase externo.
- PR #64: preparação do Backend para futura hospedagem no Render.
- PRs #59–#60 e #62: entregas frontend de Agenda/Analytics e Frente A.
- PR #63: planejamento operacional da Frente B.

Consulte [docs/development/IMPLEMENTATION-STATUS.md](docs/development/IMPLEMENTATION-STATUS.md) para o detalhamento por área e validações.

## Próximas entregas técnicas

1. Prosseguir com a Frente B (Alunos e Financeiro), mantendo integração real com Backend para etapa posterior conforme o plano do Frontend.
2. Revisar/validar no GitHub Actions os workflows da Fase 4 na branch `docs/infrastructure-preparation-phases-1-5` (Infra CI, Backend CI, gate de Backend CD) e comprovar configurações externas pendentes (proteção de branch/tags GHCR) antes de encerrar a Fase 4.
3. Concluir correções e regressão funcional/E2E, segurança e acessibilidade do sistema integrado.
4. Planejar separadamente a Fase 5 (preparação Render/Vercel/Supabase) e futura implantação hospedada, com aprovação explícita, smoke tests e rollback documentados. Sem deploy nesta rodada.

**Estado de infraestrutura (branch `docs/infrastructure-preparation-phases-1-5`, não integrada à `main`):** Docker Frontend, Compose full-stack, CI/CD com validação de infra e publicação Backend por `sha-<commit>` + digest implementados e validados localmente; validação real no GitHub Actions pendente. Na `main`, permanecem válidas as entregas já integradas (Backend Docker, GHCR, Compose backend-only, preparação Render PR #64).

Não publicar percentual global de conclusão sem definir uma métrica de cobertura funcional.

## Planejamento

A sequência e as dependências de implementação ficam em [docs/development/DEVELOPMENT-ORDER.md](docs/development/DEVELOPMENT-ORDER.md). O andamento detalhado de produto e acadêmico permanece no Notion. A estratégia de infraestrutura está em [docs/development/DEPLOYMENT-DOCKER-CD.md](docs/development/DEPLOYMENT-DOCKER-CD.md).
