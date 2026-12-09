# Compasso

Plataforma web de apoio à gestão de aulas particulares de música, com área administrativa para o professor e página pública de divulgação.

**Estado geral:** o MVP está integrado e publicado com Frontend na Vercel, Backend no Render e PostgreSQL no Supabase. A publicação não representa garantia de disponibilidade contínua nem declaração automática de prontidão comercial.

## Fontes de verdade

- **Notion:** requisitos, regras de negócio, escopo do MVP e decisões de produto.
- **Repositório:** código, testes, contrato técnico, arquitetura, especificações e decisões arquiteturais versionadas.
- **Código e testes:** confirmação do comportamento efetivamente implementado. A documentação descreve o estado atual e as decisões vigentes, não o histórico de tarefas ou execução.

Quando houver divergência entre fontes, ela deve ser identificada e resolvida explicitamente; não assumir que uma decisão documentada esteja implementada sem conferir código e testes.

## Começar

| Necessidade | Referência |
|---|---|
| Preparar e executar o Backend | [Setup do Backend](docs/operations/BACKEND-SETUP.md) |
| Desenvolver o Backend | [Desenvolvimento do Backend](docs/operations/BACKEND-DEVELOPMENT.md) |
| Desenvolver o Frontend | [Desenvolvimento do Frontend](docs/operations/FRONTEND-DEVELOPMENT.md) |
| Entender a stack e versões | [Stack tecnológica](docs/operations/TECH-STACK.md) |
| Executar testes e entender CI | [Integração contínua](docs/operations/CI.md) |
| Executar Docker/Compose e consultar hospedagem | [Runbook de operação](docs/operations/DEPLOYMENT.md) |
| Consultar regras para agentes | [AGENTS.md](AGENTS.md) |

## Documentação

### Arquitetura e contrato

- [Arquitetura do Backend](docs/architecture/BACKEND-ARCHITECTURE.md)
- [Convenções do contrato da API](docs/api/API-CONTRACT.md)
- [Contrato HTTP OpenAPI 3.1](docs/api/openapi.yaml)

### Especificações funcionais e técnicas

As SPECs descrevem o comportamento vigente dos módulos e complementam o contrato OpenAPI.

- [Usuário](docs/specs/usuario.md)
- [Professor](docs/specs/professor.md)
- [Aluno](docs/specs/aluno.md)
- [Agenda](docs/specs/agenda.md)
- [Financeiro](docs/specs/financeiro.md)
- [Página pública](docs/specs/pagina-publica.md)

### Decisões arquiteturais

As cópias versionadas das decisões arquiteturais preservam contexto, decisão, alternativas e consequências. Os registros originais permanecem no Notion.

- [SDA-001 — Monólito modular](docs/sdas/SDA-001.md)
- [SDA-002 — Camada application](docs/sdas/SDA-002.md)
- [SDA-003 — Atomicidade entre módulos](docs/sdas/SDA-003.md)
- [SDA-004 — Geração mensal de cobranças](docs/sdas/SDA-004.md)
- [SDA-005 — Envio de e-mails](docs/sdas/SDA-005.md)
- [SDA-006 — Sessões HTTP](docs/sdas/SDA-006.md)
- [SDA-007 — CORS, CSRF e cookies](docs/sdas/SDA-007.md)
- [SDA-008 — Persistência e migrations](docs/sdas/SDA-008.md)
- [SDA-009 — Testes com PostgreSQL](docs/sdas/SDA-009.md)
- [SDA-010 — Implantação hospedada](docs/sdas/SDA-010.md)

### Padrões e segurança

- [Normalização e validação de entradas](docs/standards/INPUT-NORMALIZATION.md)
- [Linguagem da interface](docs/standards/UI-LANGUAGE.md)
- [Padrões visuais do Frontend](docs/standards/FRONTEND-STANDARDS.md)
- [Checklist de segurança](docs/security/SECURITY-CHECKLIST.md)

### Banco de dados

- [Configuração do Supabase Dev](backend/docs/database/DATABASE-SETUP.md)
- [PostgreSQL local opcional](backend/docs/database/LOCAL-DATABASE.md)
- [Regras de integridade](backend/docs/database/INTEGRITY-RULES.md)

## Estrutura principal

```text
.
├── README.md
├── AGENTS.md
├── backend/
│   └── docs/database/
├── frontend/
└── docs/
    ├── architecture/
    ├── api/
    ├── specs/
    ├── sdas/
    ├── operations/
    ├── standards/
    └── security/
```

## Limites conhecidos

A cadeia Flyway versionada no repositório contém migrations V1–V11, incluindo V8.1, mas a aplicação de todas elas no banco remoto não está confirmada. A identidade do projeto Supabase conectado ao Render também não está documentalmente confirmada. A homologação manual não comprova monitoramento contínuo, disponibilidade garantida ou prontidão comercial. Consulte o runbook antes de qualquer operação em ambientes compartilhados.

Não aplicar migrations, alterar credenciais, modificar dados ou realizar mudanças em infraestrutura compartilhada sem revisão e autorização explícita.
