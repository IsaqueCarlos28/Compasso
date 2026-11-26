# Compasso

Plataforma web de apoio à gestão de aulas particulares de música, com área administrativa para o professor e página pública de divulgação.

> **Status:** em desenvolvimento. A especificação do MVP está consolidada; o Backend possui os módulos do MVP implementados e a imagem Docker 3.2 integrada. A próxima entrega técnica é CD; o Frontend possui fundação técnica, mas as jornadas funcionais ainda estão pendentes.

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
├── frontend/                # Aplicação React + TypeScript (fundação inicial)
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
- [Preparação de CI](docs/development/CI-SETUP.md)
- [Ordem de desenvolvimento do backend](docs/development/DEVELOPMENT-ORDER.md)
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

- Integração/validação operacional real de entrega de e-mail em ambiente hospedado com domínio/remetente verificados (o adaptador Resend e o modo `noop` existem; entrega real depende de configuração e credenciais do ambiente).
- Configuração final de hospedagem: HTTPS/proxy, domínios reais, política final de cookies (`Secure`/`SameSite`/`Domain`) e CORS por ambiente.
- **CD e deploy:** ainda pendentes. A imagem Docker do Backend 3.2 já foi integrada; Compose e automação de entrega serão avaliados na etapa de CD.
- Fechamento funcional ponta a ponta com o Frontend quando as jornadas forem implementadas.

### Frontend

A fundação React 19, TypeScript, Vite e Tailwind CSS está no repositório, com TypeScript strict, ferramentas de qualidade, testes e CI. O cliente HTTP centralizado está preparado para sessão por cookies, CSRF e erros Problem Details.

**As telas e jornadas funcionais do produto ainda não estão implementadas.** A existência do cliente HTTP e da configuração de testes não equivale a uma interface MVP concluída. Consulte [frontend/README.md](frontend/README.md).

### Banco de dados e contrato

- PostgreSQL 17 é a versão de referência; os testes de integração e validações automatizadas usam PostgreSQL 17.11 via Testcontainers.
- Flyway contém migrations versionadas **V1 a V7** no repositório. A última auditoria direta registrada do Supabase Dev (24/11/2026) confirmou V1–V7 aplicadas, com checksums coincidentes com os arquivos SQL da `main`. Essa é uma evidência histórica: não deduza estado atual do banco compartilhado apenas pela presença das migrations no Git e não execute migrations em banco compartilhado sem autorização explícita.
- O contrato HTTP do MVP está especificado em [OpenAPI 3.1](docs/api/openapi.yaml). A presença de rota no contrato deve ser conferida contra código e testes antes de ser tratada como comportamento validado.

## Integração recente

- PRs #42–#44: fechamento funcional/transversal do Backend (Agenda/Financeiro/RF44, atomicidade/rollback, revisão funcional transversal).
- PR #45: consolidação do contrato OpenAPI.
- PR #46: testes estruturais das migrations.
- PR #47: endurecimento de segurança/sessões/reautenticação sensível e validações CORS.
- PR #50: Dockerização do Backend 3.2 (Dockerfile multi-stage e `.dockerignore`); imagem e execução local do container validadas.
- PR #51 (em revisão): registro da auditoria E2E de 25/11/2026 e pendências funcionais identificadas.

Consulte [docs/development/IMPLEMENTATION-STATUS.md](docs/development/IMPLEMENTATION-STATUS.md) para o detalhamento por área e validações.

## Próximas entregas técnicas

1. **CD:** automatizar build, versionamento e disponibilização de artefatos do Backend, mantendo publicação protegida por aprovação explícita.
2. **Auditoria E2E:** corrigir os achados registrados em [E2E-AUDIT-2026-11-25.md](docs/testing/E2E-AUDIT-2026-11-25.md) e executar regressão abrangente.
3. Desenvolver as jornadas funcionais do Frontend e integrar com a API.
4. Executar testes ponta a ponta, regressão, segurança e acessibilidade do sistema integrado.
5. Configurar hospedagem (HTTPS, domínios, cookies, CORS, secrets e e-mail) e realizar deploy somente com autorização explícita, smoke tests e rollback documentados.

Não publicar percentual global de conclusão sem definir uma métrica de cobertura funcional.

## Planejamento

A sequência e as dependências de implementação ficam em [docs/development/DEVELOPMENT-ORDER.md](docs/development/DEVELOPMENT-ORDER.md). O andamento detalhado de produto e acadêmico permanece no Notion. A estratégia de conteinerização e entrega está em [docs/development/DEPLOYMENT-DOCKER-CD.md](docs/development/DEPLOYMENT-DOCKER-CD.md).