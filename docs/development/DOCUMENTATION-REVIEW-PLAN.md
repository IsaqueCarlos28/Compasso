# Plano de revisão documental do Backend

**Status:** Planejamento  
**Data:** 28/11/2026  
**Branch:** `docs/backend-documentation-review`  
**Base inicial:** `923711eaa09875ca921b73dde6713667a8994412`

## 1. Objetivo

Revisar e organizar a documentação do Backend do Compasso para que ela represente o estado real da implementação, seja simples de navegar e continue útil para manutenção e evolução do projeto.

O trabalho é documental. Não faz parte deste escopo alterar código-fonte, migrations, banco de dados, configurações de execução, workflows ou comportamento da aplicação.

A revisão será conduzida em conjunto no repositório e no Notion. O conteúdo existente será inspecionado antes de ser movido, reescrito, substituído ou removido.

## 2. Princípios

- Documentar o estado comprovado no código, nos testes, no OpenAPI e nas evidências de execução; não transformar planos antigos em afirmações sobre o estado atual.
- Distinguir requisitos e regras de negócio, decisões arquiteturais, detalhes técnicos e procedimentos operacionais.
- Evitar documentos duplicados, categorias e pastas criadas apenas por simetria, e relatórios de status que envelhecem rapidamente.
- Preservar decisões, justificativas e contexto histórico que ainda sejam úteis.
- Não apagar conteúdo único antes de identificar seu destino e confirmar que foi preservado.
- Manter documentos compartilhados do projeto em seus locais atuais quando fizer sentido; não mover conteúdo geral para dentro de `backend/`.
- Não alterar decisões arquiteturais durante uma revisão documental. Se uma decisão parecer desatualizada ou contrariada pela implementação, registrar a divergência e encaminhá-la para avaliação.
- Não executar deploy, migrations, operações em bancos ou outras ações operacionais como parte desta revisão.

## 3. Organização documental pretendida

A estrutura abaixo é uma direção de organização, não uma exigência para criar todas as pastas ou arquivos. Só criar diretórios quando houver conteúdo real para eles.

```text
Compasso/
├── README.md
├── AGENTS.md
├── backend/
│   ├── README.md
│   └── docs/
│       ├── BACKEND-ARCHITECTURE.md
│       ├── INTEGRITY-RULES.md
│       └── RUNBOOK.md
└── docs/
    ├── api/
    │   ├── README.md
    │   └── openapi.yaml
    ├── specs/
    │   ├── README.md
    │   ├── usuario.md
    │   ├── professor.md
    │   ├── aluno.md
    │   ├── agenda.md
    │   ├── financeiro.md
    │   ├── pagina-publica.md
    │   └── shared.md
    ├── sdas/
    │   ├── README.md
    │   └── SDA-*.md
    ├── development/
    ├── testing/
    └── security/
```

### 3.1 Specs e Tech Specs por módulo

Será utilizada uma única categoria de especificações em `docs/specs/`. Cada documento de módulo deverá organizar, sem misturar, duas perspectivas:

1. **Especificação funcional:** propósito, responsabilidades, atores quando aplicável, fluxos, regras de negócio, validações, restrições e relações com outros módulos.
2. **Especificação técnica:** componentes/camadas relevantes, serviços e integrações, persistência, transações, segurança e particularidades importantes da implementação.

Não criar seções artificiais. O nível de detalhe técnico deve refletir o que existe e é relevante em cada módulo. A documentação técnica transversal, que não pertence a um módulo específico, permanece em `backend/docs/`.

### 3.2 Documentação específica do Backend

- `backend/README.md`: entrada rápida para entender, configurar e executar o Backend; visão geral, stack, pré-requisitos, configuração essencial, comandos e links.
- `BACKEND-ARCHITECTURE.md`: arquitetura geral e organização interna do Backend.
- `INTEGRITY-RULES.md`: invariantes técnicos, constraints, transações, locks e demais regras de integridade.
- `RUNBOOK.md`: procedimentos operacionais necessários para configurar, executar, diagnosticar e manter o Backend. Avaliar a consolidação dos documentos atuais de setup do banco e banco local neste documento, preservando distinções entre Supabase Dev e PostgreSQL local opcional.

O README do Backend deve ser conciso e apontar para os documentos detalhados, sem duplicar instruções extensas de Docker, CI/CD ou infraestrutura Full Stack.

### 3.3 SDAs no repositório e no Notion

As SDAs continuarão mantidas no Notion e também passarão a existir no repositório, em `docs/sdas/`, com seus identificadores, títulos, contexto, decisão, justificativa, consequências e status.

A revisão deverá:
- localizar e conferir as dez SDAs existentes no Notion;
- preservar o conteúdo e a identificação de cada decisão;
- comparar cada decisão com a implementação atual e registrar o estado de aplicação com evidências;
- identificar decisões parcialmente aplicadas, pendentes, superadas ou que precisam de reavaliação;
- estabelecer uma forma explícita de manter as cópias do repositório e do Notion sincronizadas, evitando divergência silenciosa.

A revisão não deverá alterar o conteúdo aprovado de uma SDA apenas para fazê-lo coincidir com o código. Divergências entre decisão e implementação precisam ser tratadas como divergências, não apagadas editorialmente.

### 3.4 Documentação compartilhada e artefatos independentes

- `docs/api/openapi.yaml` permanece como contrato formal da API.
- `docs/api/README.md` mantém convenções e orientações gerais da API.
- `docs/testing/` e `docs/security/` permanecem como documentação compartilhada, sem duplicação nos documentos dos módulos.
- `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, stack, CI e definição de pronto permanecem documentos gerais do projeto; revisar apenas o que for pertinente ao estado atual.
- Documentação de Docker/CD/deploy que abrange o sistema completo permanece em `docs/development/`, não deve ser duplicada no runbook do Backend.

## 4. Inventário inicial e encaminhamento a verificar

Os encaminhamentos abaixo são hipóteses de trabalho baseadas na inspeção inicial. Cada arquivo deverá ser lido integralmente e comparado com referências atuais antes da decisão final.

| Documento/área atual | Encaminhamento pretendido |
|---|---|
| `backend/README.md` | Enxugar e transformar na porta de entrada do Backend. |
| `docs/architecture/BACKEND-ARCHITECTURE.md` | Atualizar e consolidar em `backend/docs/BACKEND-ARCHITECTURE.md`, se a localização atual continuar adequada para conteúdo exclusivo do Backend. |
| `backend/docs/database/INTEGRITY-RULES.md` | Preservar e atualizar; avaliar nova localização em `backend/docs/`. |
| `backend/docs/database/DATABASE-SETUP.md` e `LOCAL-DATABASE.md` | Avaliar consolidação no runbook, sem perder diferenças entre ambientes. |
| `backend/docs/database/schema-reference.sql` | Não excluir sem comparação completa com migrations V1–V7 e verificação de referências/uso. Confirmar se continua necessário e se sua versão está correta. |
| `docs/specs/*.md` | Revisar por módulo e integrar a especificação funcional e técnica em cada documento. |
| SDA-001 a SDA-010 no Notion | Reproduzir no repositório e auditar estado de aplicação com evidências. |
| `docs/development/IMPLEMENTATION-STATUS.md` | Migrar informações ainda úteis para documentos permanentes e/ou acompanhamento no Notion; excluir depois da conferência. |
| `docs/development/DEVELOPMENT-ORDER.md` | Conferir pendências remanescentes, transferi-las para o local de acompanhamento apropriado no Notion e excluir depois da conferência. |
| `docs/development/INFRASTRUCTURE-PLAN-AUDIT.md` | Migrar achados abertos e informação única para documentação operacional atual e/ou Notion; excluir depois da conferência. |
| `docs/development/DEPLOYMENT-DOCKER-CD.md` | Manter como documentação compartilhada de infraestrutura; atualizar o que estiver desatualizado sem duplicar no Backend. |
| `docs/testing/E2E-AUDIT-*.md` | Preservar como evidência histórica enquanto forem úteis para rastreabilidade; não tratá-los como status atual. |
| `docs/architecture/README.md` | Avaliar incorporação de orientações úteis ao documento de arquitetura e remoção do índice se ficar redundante. |
| `docs/security/SECURITY-CHECKLIST.md` | Manter como checklist compartilhado e conferir se os procedimentos e pressupostos ainda são válidos. |

A lista não autoriza exclusões automáticas. O destino de cada informação deve ser identificado antes de remover ou renomear qualquer arquivo.

## 5. Revisão do Notion

Revisar as páginas existentes relacionadas ao Backend sem reorganizar o workspace de forma ampla:

- plano de preparação e desenvolvimento do Backend;
- estado atual e andamento;
- lista de pendências;
- decisões e registros SDA-001 a SDA-010;
- log e registros de decisões relacionados que possam conter pendências ou contexto ainda válido.

A revisão deverá:
1. confrontar tarefas e estados com PRs, commits, código, testes e documentação atuais;
2. marcar entregas comprovadamente concluídas e encerrar a trilha de preparação do Backend quando as condições estiverem satisfeitas;
3. preservar registros históricos, distinguindo-os claramente do estado vigente;
4. reavaliar pendências antigas sem excluí-las por suposição;
5. manter pendências futuras reais, incluindo validações operacionais que ainda não tenham evidência;
6. refletir no Notion a estrutura documental adotada no repositório e os links correspondentes.

Não alterar ou apagar decisões aprovadas sem processo explícito de revisão da decisão.

## 6. Etapas de execução

### Etapa 1 — Baseline e inventário completo

- Confirmar a branch/base e o estado do repositório.
- Listar os documentos atuais e suas referências cruzadas.
- Ler os documentos candidatos a manutenção, consolidação, migração ou exclusão.
- Identificar links quebrados, conteúdo duplicado e informações sem fonte atual.
- Consultar as páginas relevantes do Notion e registrar conflitos com o repositório.

**Saída:** inventário revisado com destino proposto por arquivo e lista de divergências, sem exclusões.

### Etapa 2 — Conferência técnica e funcional

- Conferir os módulos e fluxos com o código atual.
- Conferir persistência e integridade com migrations V1–V7, entidades, repositories, constraints e testes.
- Conferir endpoints, DTOs, validações e respostas com o OpenAPI vigente.
- Conferir segurança, sessão, e-mail, scheduler, exportação e encerramento de conta com implementação e testes.
- Separar comportamento implementado, comportamento especificado, decisão aprovada e validação operacional ainda pendente.

**Saída:** matriz de evidências e correções necessárias, sem declarar como concluído o que não foi verificado.

### Etapa 3 — Atualização e consolidação dos documentos permanentes

- Atualizar README raiz e README do Backend apenas onde necessário.
- Atualizar arquitetura e regras de integridade.
- Criar/consolidar o runbook operacional.
- Consolidar Specs funcionais e técnicas por módulo.
- Atualizar documentação de API e referências cruzadas sem substituir o OpenAPI.
- Preservar documentação compartilhada e de infraestrutura nos locais adequados.

**Saída:** documentação permanente coerente e navegável.

### Etapa 4 — SDAs e alinhamento com Notion

- Copiar as dez SDAs para `docs/sdas/` preservando conteúdo e identidade.
- Comparar cada decisão com a implementação e registrar evidências/estado.
- Definir e aplicar o mecanismo de sincronização entre repositório e Notion.
- Atualizar plano, andamento, pendências e links no Notion sem eliminar histórico.

**Saída:** decisões disponíveis nos dois locais e acompanhamento alinhado ao estado real.

### Etapa 5 — Remoção controlada de redundâncias

Somente depois das etapas anteriores:
- retirar `IMPLEMENTATION-STATUS.md` após migrar informações ainda úteis;
- retirar `DEVELOPMENT-ORDER.md` após reconciliar todas as pendências futuras;
- retirar `INFRASTRUCTURE-PLAN-AUDIT.md` após transferir achados e confirmar que não resta informação única necessária;
- remover índices ou documentos redundantes apenas quando seu conteúdo estiver preservado e os links atualizados.

**Saída:** conjunto documental menor, sem perda de conhecimento necessário.

### Etapa 6 — Validação final

- Conferir links internos, caminhos, nomes e referências cruzadas.
- Conferir que todos os módulos e SDAs esperados estão representados.
- Verificar que nenhum documento removido era a única fonte de uma regra, decisão ou pendência.
- Fazer revisão ortográfica e de consistência de termos, versões, datas e status.
- Executar apenas verificações documentais apropriadas; não executar testes de aplicação como se o código tivesse sido alterado.
- Revisar o diff completo e registrar arquivos criados, alterados, movidos e removidos.

**Saída:** documentação pronta para revisão em PR, com resumo das mudanças e pontos que continuarem pendentes.

## 7. Critérios de conclusão

- A documentação descreve o estado atual do Backend e diferencia claramente o que está implementado do que está pendente de validação.
- Cada módulo possui uma especificação funcional e técnica organizada em um único documento.
- As SDAs 001–010 estão disponíveis no repositório e no Notion, com conteúdo e status coerentes.
- O README do Backend é uma entrada concisa, sem duplicar runbooks extensos.
- Arquitetura, integridade e operação possuem locais claros e sem sobreposição desnecessária.
- OpenAPI permanece preservado como contrato formal.
- Documentos compartilhados continuam acessíveis e não foram indevidamente movidos para dentro de `backend/`.
- Os três documentos candidatos à remoção só são excluídos após migração e conferência de seu conteúdo útil.
- Links e referências cruzadas estão atualizados.
- Nenhuma alteração de implementação, banco ou infraestrutura foi introduzida.

## 8. Limites e aprovações

- Esta branch não autoriza merge automático nem alterações na `main`.
- Não executar reset, clean, rebase, merge ou exclusão de worktrees.
- Não apagar arquivos, páginas ou decisões antes da revisão do conteúdo e confirmação de destino.
- Não modificar código, migrations, workflows, secrets, ambientes ou bancos.
- Se a auditoria revelar que uma decisão arquitetural precisa mudar, registrar o conflito e discutir separadamente antes de editar a SDA.
- Ao final, revisar o diff e os checks da PR antes de qualquer decisão de merge.
