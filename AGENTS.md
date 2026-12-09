# Instruções para agentes de desenvolvimento

Este arquivo é a entrada principal para qualquer agente de IA que trabalhe neste repositório. Mantenha aqui as regras transversais; instruções específicas de ferramentas devem apontar para cá, evitando duplicação.

## Antes de agir

1. Leia `.ai/PROJECT_CONTEXT.md`, `.ai/DEVELOPMENT_RULES.md`, `.ai/DECISION_POLICY.md` e `docs/operations/TECH-STACK.md`.
2. Identifique o tipo de tarefa e consulte os documentos obrigatórios da matriz abaixo.
3. Consulte o Notion para requisitos, escopo do MVP, regras de negócio, UX e decisões funcionais vigentes.
4. Confira o estado atual da branch, do código e das alterações existentes antes de editar.
5. Se uma fonte estiver indisponível, truncada ou em conflito, informe a limitação e não assuma uma regra.

## Matriz de leitura por tarefa

| Tipo de trabalho | Leitura obrigatória |
| --- | --- |
| Qualquer tarefa | Este arquivo, `.ai/PROJECT_CONTEXT.md`, `.ai/DEVELOPMENT_RULES.md`, `.ai/DECISION_POLICY.md`, `docs/operations/TECH-STACK.md` |
| Backend / arquitetura | `.ai/ARCHITECTURE.md` e `docs/architecture/BACKEND-ARCHITECTURE.md` |
| Endpoint, DTO, status HTTP, autenticação ou contrato | `docs/api/API-CONTRACT.md` e `docs/api/openapi.yaml` |
| Regra ou funcionalidade de módulo | `README.md (índice de documentação) e SPEC específica em `docs/specs/`` e SPEC específica em `docs/specs/`; confira RFs/RNs e decisões citadas no Notion |
| Decisões arquiteturais | registros SDA no Notion e cópias versionadas em `docs/sdas/`, além de `docs/architecture/BACKEND-ARCHITECTURE.md` |
| Setup, execução ou variáveis de ambiente | `docs/operations/BACKEND-SETUP.md` e `docs/operations/BACKEND-DEVELOPMENT.md`; para banco, também `backend/docs/database/DATABASE-SETUP.md` |
| Migrations, schema ou persistência | `backend/docs/database/DATABASE-SETUP.md`, `backend/docs/database/INTEGRITY-RULES.md`, migrations vigentes e arquitetura |
| Frontend | `frontend/AGENTS.md`, `docs/operations/FRONTEND-DEVELOPMENT.md` e contrato OpenAPI quando houver integração HTTP |
| CI ou GitHub Actions | `docs/operations/CI.md`, `.github/workflows/README.md` e workflow relacionado |
| Segurança | `docs/security/SECURITY-CHECKLIST.md`, arquitetura, SPEC de usuário e decisões relacionadas |

Não leia indiscriminadamente todos os documentos em toda tarefa; siga a matriz e amplie a leitura quando as dependências exigirem.

## Autoridade e decisões

- O Notion é a fonte original para requisitos, regras de negócio, escopo, UX e decisões funcionais.
- O GitHub é a fonte de verdade para código, testes, contrato OpenAPI versionado e documentação técnica.
- O contrato HTTP oficial está em `docs/api/openapi.yaml`; as SPECs descrevem comportamento e critérios de aceite.
- Decisões relevantes incluem D-012 a D-016 e SDA-001 a SDA-010. Consulte os registros originais no Notion e as cópias versionadas em `docs/sdas/`; não trate decisões substituídas como vigentes.
- Não transforme sugestões em decisões aprovadas. Não confunda decisão arquitetural aprovada com funcionalidade implementada.
- Ao implementar requisito, referencie os IDs e a decisão aplicável no PR.

## Desenvolvimento e segurança

- Faça mudanças pequenas, coesas e testáveis; não altere arquivos fora do escopo.
- Não adicione dependências, padrões ou abstrações sem necessidade demonstrável.
- Nunca use dados pessoais reais em testes, exemplos ou fixtures.
- Nunca solicite, exponha ou grave tokens, senhas, chaves, cookies ou arquivos `.env` em texto puro.
- `backend/.env.enc` é intencionalmente versionado; a senha do age deve ser distribuída separadamente somente a integrantes autorizados.
- Não desative testes, validações ou controles de segurança para fazer uma alteração passar.
- Não execute migrações destrutivas nem altere dados persistentes sem autorização explícita.

## Segurança operacional do Git e dos ambientes

- Não faça merge, deploy, release, push direto em `main`, force-push ou alteração de ambiente compartilhado sem autorização explícita.
- Não execute `reset`, `clean`, `stash`, `rebase`, checkout destrutivo ou exclusão de branch/worktree sem autorização explícita.
- Preserve arquivos não rastreados e alterações locais que não pertençam à tarefa.
- Antes de atualizar uma branch remota, confirme o SHA esperado e use operações fast-forward; não sobrescreva trabalho concorrente.
- A autorização para implementar ou abrir/atualizar um PR não implica autorização para fazer merge, publicar ou alterar banco compartilhado.

## Ferramentas de build do Backend

- Prefira o Maven Wrapper versionado no repositório.
- Execute comandos a partir de `backend`: `./mvnw` em Linux/macOS/Git Bash e `.\mvnw.cmd` no Windows PowerShell.
- O Backend exige JDK 21 disponível e configurado na IDE/terminal.
- Testes Testcontainers exigem Docker acessível ao Maven. Se indisponível, informe a limitação e diferencie build de validação completa.

## Entrega

- Execute as verificações aplicáveis e informe exatamente o que foi executado.
- Liste limitações, riscos e pendências.
- Não afirme que algo foi testado sem evidência de execução.
