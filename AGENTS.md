# Instruções para agentes de desenvolvimento

## Antes de agir
1. Leia `.ai/PROJECT_CONTEXT.md`, `.ai/DEVELOPMENT_RULES.md` e `docs/development/TECH-STACK.md`.
2. Para qualquer trabalho no backend, leia `.ai/ARCHITECTURE.md` e `docs/architecture/BACKEND-ARCHITECTURE.md`.
3. Consulte o Notion para requisitos, MVP, UX e decisões funcionais relevantes.
4. Se houver conflito ou faltar contexto, declare a limitação e pergunte. Não invente.

## Autoridade e rastreabilidade
- O Notion é a fonte de verdade para requisitos, regras de negócio, escopo, UX e decisões funcionais.
- O GitHub é a fonte de verdade para código, testes e referência técnica de implementação.
- Não transforme sugestões em decisões aprovadas.
- Ao implementar requisito, referencie os IDs e a decisão aplicável no PR.

## Desenvolvimento
- Faça mudanças pequenas, coesas e testáveis.
- Não altere arquivos fora do escopo solicitado.
- Não adicione dependências sem justificar necessidade, manutenção, licença e impacto.
- Não introduza arquitetura, padrões ou abstrações sem necessidade demonstrável.
- Nunca use dados pessoais reais em testes, exemplos ou fixtures.

## Ferramentas de build do Backend
- Sempre prefira o Maven Wrapper versionado no repositório.
- Execute comandos a partir de `backend`: `./mvnw` em Linux/macOS/Git Bash e `.\mvnw.cmd` no Windows PowerShell.
- O Backend exige JDK 21 disponível e configurado na IDE/terminal.
- Testes Testcontainers exigem Docker acessível ao Maven. Se indisponível, informe a limitação e diferencie build de validação completa.

## Segurança
- Nunca solicite, exponha ou grave tokens, senhas, chaves, cookies ou arquivos `.env`.
- Não desative testes, validações ou controles de segurança para fazer uma alteração passar.
- Não execute migrações destrutivas nem altere dados persistentes sem autorização explícita.

## Entrega
- Execute verificações disponíveis e informe exatamente o que foi executado.
- Liste limitações, riscos e pendências.
- Não afirme que algo foi testado se não foi executado.
