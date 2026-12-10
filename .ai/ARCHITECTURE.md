# Arquitetura — instruções para agentes

Antes de implementar ou alterar o backend, leia `docs/architecture/BACKEND-ARCHITECTURE.md`.

Regras essenciais:
- O backend é um monólito modular; não introduza microserviços.
- Respeite os limites entre `usuario`, `professor`, `aluno`, `agenda`, `financeiro`, `pagina_publica` e `shared`.
- Casos de uso transversais podem ser coordenados por `application`; não presumir que toda integração entre módulos passa por essa camada. A integração Agenda↔Financeiro de aulas é atualmente coordenada por `AgendaService` e deve ser lida como divergência a avaliar em relação às SDAs.
- Casos de uso que alteram vários módulos de forma indivisível devem compartilhar uma transação.
- E-mail é enviado após commit por meio do contrato `EmailSender`.
- Geração mensal usa `@Scheduled` diário em `America/Sao_Paulo`, com recuperação de períodos não processados.
- Sessões HTTP em memória e uma instância apenas no MVP.
- Flyway controla schema; Hibernate usa `validate`; migrations aplicadas nunca são editadas.
- Testes de persistência usam Testcontainers com PostgreSQL 17, não H2.
- Não ampliar o MVP, adicionar infraestrutura ou tratar propostas de IA como decisões aprovadas.

Consulte também `docs/api/API-CONTRACT.md`, `docs/api/openapi.yaml` e a SPEC do módulo afetado. Para requisitos e decisões, use o Notion: D-012 (MVP), D-013 (verificação de e-mail), D-014 (sessão HTTP) e SDA-001 a SDA-010. Consulte também as cópias versionadas em `docs/sdas/`. [D-014 — sessão HTTP no MVP](https://www.notion.so/419f51667c7c817ba5fdd242ffef34a8) complementa a SDA-006. A tabela física `SESSAO` permanece no schema por compatibilidade, mas não é usada pela aplicação no MVP. Se houver conflito entre documentação, interrompa a alteração e peça esclarecimento.
