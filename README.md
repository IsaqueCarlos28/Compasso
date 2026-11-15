# Compasso

Plataforma de apoio à gestão de aulas particulares de música.

> **Status:** bootstrap técnico em andamento. A documentação oficial de requisitos, MVP e decisões funcionais permanece no Notion.

## Fonte de verdade

- **Notion:** requisitos, regras de negócio, MVP, decisões funcionais, UX e andamento do projeto.
- **Este repositório:** código-fonte, arquitetura técnica implementada, testes, instruções de desenvolvimento e automações.

Não duplique requisitos no README. Quando uma decisão do Notion afetar o código, registre a referência correspondente no PR e atualize a documentação técnica necessária.

## Estrutura

```text
.
├── .github/                 # Workflows e modelos de contribuição
├── .ai/                     # Contexto e regras para assistentes de IA
├── docs/                    # Documentação técnica do software
├── frontend/                # Aplicação web (a inicializar)
├── backend/                 # API Spring Boot
└── infrastructure/          # Configurações de infraestrutura (a inicializar)
```

## Começando

Consulte o [guia de Setup Local](docs/SETUP.md) para preparar o ambiente e executar o backend pelo terminal, inclusive em Windows sem acesso de administrador. O [README do backend](backend/README.md) contém detalhes específicos da API.

Outras referências:
- [Contribuição](CONTRIBUTING.md)
- [Segurança](SECURITY.md)
- [Contexto para IAs](AGENTS.md)
- [Stack tecnológica](docs/development/TECH-STACK.md)
- [Preparação de CI](docs/development/CI-SETUP.md)

## Estado atual

O backend possui apenas a estrutura inicial, configuração de execução, endpoint de health check e teste de contexto. Regras de negócio, persistência do domínio, migrações e autenticação ainda serão implementadas em etapas próprias.
