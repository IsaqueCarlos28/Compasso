# Software Design Architecture Decisions

Esta pasta contém cópias versionadas das dez SDAs registradas no Notion. O Notion permanece como registro original e espaço de acompanhamento; o repositório mantém uma cópia rastreável junto ao código.

## Regra de sincronização

- Ao aprovar uma nova SDA ou revisar uma existente, atualizar o registro original no Notion e a cópia correspondente nesta pasta na mesma atividade/PR.
- Preservar ID, título, data, contexto, decisão, alternativas, consequências e histórico de revisão.
- Não alterar uma decisão aprovada apenas para fazê-la coincidir com a implementação.
- Registrar separadamente o estado de aplicação e as divergências observadas no código.
- Se as cópias divergirem, não escolher silenciosamente: comparar os históricos e reconciliar com o responsável pelo projeto.

## Estado de aplicação — leitura rápida

Os status detalhados permanecem em cada registro. Em 09/12/2026, as principais pendências de reconciliação identificadas nas cópias versionadas são: limites/dependências entre módulos e uso de `application` (SDA-001 a SDA-003); observação de execução real do agendador diário e alinhamento do scheduler com a decisão original (SDA-004); validação de envio SMTP Gmail, distinta da homologação Resend (SDA-005). SDA-006, SDA-008 e SDA-009 estão aplicadas no código/configuração e na CI conforme suas evidências datadas. SDA-007 está aplicada à topologia hospedada homologada, sujeita a revalidação se a topologia mudar. SDA-010 teve sua implantação inicial aplicada e homologada em 01/12/2026.

Esta síntese não substitui as decisões originais nem transforma divergências técnicas em exceções aprovadas. Quando o status de uma SDA depender de evidência operacional, conferir a data e o ambiente indicados no próprio registro.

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

D-012 a D-016 são decisões funcionais e permanecem nos seus registros próprios no Notion e nas SPECs aplicáveis; não devem ser classificadas como SDAs.
