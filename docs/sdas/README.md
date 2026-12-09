# Decisões de arquitetura de software

Esta pasta contém cópias versionadas das dez decisões de arquitetura registradas originalmente no Notion. Cada SDA preserva contexto, decisão, alternativas consideradas e consequências.

## Fonte e manutenção

- O Notion mantém os registros originais e seu contexto de discussão.
- O repositório mantém cópias rastreáveis junto ao código.
- Ao aprovar ou revisar uma SDA, atualizar o registro original e a cópia versionada.
- Não alterar uma decisão aprovada apenas para fazê-la coincidir com a implementação.
- Distinguir em cada documento a decisão aprovada do comportamento efetivamente implementado.
- Se as fontes divergirem, comparar os registros e reconciliar com o responsável pelo projeto; não escolher silenciosamente uma versão.

## Decisões

| ID | Tema |
| --- | --- |
| [SDA-001](SDA-001.md) | Monólito modular e limites entre módulos |
| [SDA-002](SDA-002.md) | Camada application para casos de uso transversais |
| [SDA-003](SDA-003.md) | Atomicidade de casos de uso entre módulos |
| [SDA-004](SDA-004.md) | Agendamento e recuperação da geração mensal de cobranças |
| [SDA-005](SDA-005.md) | Abstração e ciclo de envio de e-mails |
| [SDA-006](SDA-006.md) | Sessões HTTP em memória no MVP |
| [SDA-007](SDA-007.md) | Política de CORS, CSRF e cookies |
| [SDA-008](SDA-008.md) | Persistência, migrations e credenciais do banco |
| [SDA-009](SDA-009.md) | Testes de integração com PostgreSQL via Testcontainers |
| [SDA-010](SDA-010.md) | Implantação hospedada e apresentação do PI |

D-012 a D-016 são decisões funcionais e permanecem em seus registros próprios no Notion e nas SPECs aplicáveis; não devem ser classificadas como SDAs.
