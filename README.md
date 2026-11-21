# Compasso

Plataforma web de apoio à gestão de aulas particulares de música, com área administrativa para o professor e página pública de divulgação.

> **Status:** em desenvolvimento. A especificação do MVP está consolidada e a implementação técnica está em andamento.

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
- [Preparação de CI](docs/development/CI-SETUP.md)
- [Ordem de desenvolvimento do backend](docs/development/DEVELOPMENT-ORDER.md)
- [Contrato HTTP OpenAPI 3.1](docs/api/openapi.yaml)
- [SPECs dos módulos](docs/specs/)

## Estado da implementação

### Backend

A API utiliza Java 21, Spring Boot 4.1.2, Spring Data JPA/Hibernate, PostgreSQL 17 e Flyway, organizada como monólito modular.

Implementado na `main`:
- Fundação compartilhada, autenticação stateful, confirmação de e-mail, recuperação de senha e aceite legal.
- Consulta do perfil do professor.
- Núcleo cadastral de alunos, reativação, exportação CSV e anonimização.
- Núcleo financeiro: planos, cobranças, geração mensal, serviço público de geração por aula, baixa/cancelamento e exportação CSV.

Ainda não implementado ou incompleto:
- Agenda e integração Agenda-Financeiro nos fluxos cobertos: implementadas e integradas pelo PR #22.
- Casos transversais de Aluno: inativação e seus efeitos sobre aulas, Agenda e Financeiro; regras/efeitos da reativação nesses fluxos; e histórico de aulas.
- Edição do perfil do professor.
- Página pública e analytics.
- Exportação/encerramento da conta do titular e integração com provedor real de e-mail.

Consulte [backend/README.md](backend/README.md) para a lista detalhada de operações implementadas e pendências.

### Frontend

A fundação React 19, TypeScript, Vite e Tailwind CSS está no repositório, com TypeScript strict, ferramentas de qualidade, testes e CI. O cliente HTTP centralizado está preparado para sessão por cookies, CSRF e erros Problem Details.

**As telas e jornadas funcionais do produto ainda não estão implementadas.** A existência do cliente HTTP e da configuração de testes não equivale a uma interface MVP concluída. Consulte [frontend/README.md](frontend/README.md).

### Banco de dados e contrato

- PostgreSQL 17 é a versão de referência; os testes de integração usam PostgreSQL 17.11 via Testcontainers.
- Flyway contém migrations V1 a V5. A auditoria direta do Supabase Dev em 16/11/2026 confirmou V1–V4 aplicadas, com checksums coincidentes com os arquivos da `main`. A V5 está versionada e validada em PostgreSQL 17.11/Testcontainers, mas não foi aplicada no banco compartilhado e permanece bloqueada até autorização explícita. A pré-validação da V5 encontrou zero duplicidades. Não deduza o estado do banco compartilhado apenas pela presença das migrations no Git.
- O contrato HTTP do MVP está especificado em [OpenAPI 3.1](docs/api/openapi.yaml), mas parte dos endpoints ainda não possui implementação.

## Integração recente

- PR #8: fundação, autenticação e professor inicial.
- PR #9: fundação React + TypeScript.
- PRs #11 e #12: núcleo cadastral e operações de dados de alunos.
- PR #17: núcleo financeiro e sexta rodada de correções, integrado à `main`.
- PR #22: módulo Agenda e integração com Financeiro nos fluxos cobertos, integrado à `main` em 21/11/2026.

A base funcional de referência inclui o merge da PR #22 (`39bd410eef6ef167420db39b5ad0cbc7e5b33bb4`, 21/11/2026), que integrou Agenda e os fluxos cobertos de Agenda/Financeiro. A PR #17 registrou 157/157 testes backend aprovados localmente em PostgreSQL 17.11/Testcontainers. Os checks da PR #18 (segurança, testes do backend e validação OpenAPI) foram concluídos com sucesso. Não há status checks associados diretamente ao commit de merge `5eb2c0b` na consulta atual; portanto, não atribua a ele uma nova execução de CI sem evidência.

## Próximas entregas técnicas

1. Completar operações transversais de Aluno dependentes da Agenda e do Financeiro.
2. Finalizar operações pendentes do backend e integrar provedor real de e-mail.
3. Desenvolver as jornadas funcionais do frontend.
4. Implementar página pública e analytics.
5. Fechar a integração funcional e executar testes ponta a ponta, regressão, segurança e acessibilidade.
6. Desenvolver Docker e preparar CD com aprovação manual para produção; essa preparação pode ocorrer em paralelo às etapas funcionais, sem antecipar o deploy.
7. Executar o deploy de produção somente na preparação para a apresentação e entrega do PI.

Não publicar percentual global de conclusão sem definir uma métrica de cobertura funcional. A Agenda está implementada na `main`; página pública e telas funcionais ainda são entregas pendentes.

## Planejamento

A sequência e as dependências de implementação ficam em [docs/development/DEVELOPMENT-ORDER.md](docs/development/DEVELOPMENT-ORDER.md). O andamento detalhado de produto e acadêmico permanece no Notion. A estratégia de conteinerização e entrega está em [docs/development/DEVELOPMENT-ORDER.md](docs/development/DEVELOPMENT-ORDER.md) e [docs/development/DEPLOYMENT-DOCKER-CD.md](docs/development/DEPLOYMENT-DOCKER-CD.md).