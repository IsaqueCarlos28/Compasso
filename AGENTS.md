# Instruções para agentes de desenvolvimento

## Antes de agir
1. Leia `.ai/PROJECT_CONTEXT.md`, `.ai/DEVELOPMENT_RULES.md` e `docs/development/TECH-STACK.md`.
2. Consulte a documentação oficial do Notion para requisitos, MVP, UX e decisões funcionais relevantes.
3. Verifique se existe decisão aprovada ainda não aplicada à documentação. Não trate conteúdo desatualizado como vigente.
4. Se não tiver acesso ao Notion ou faltar contexto, declare a limitação e pergunte. Não invente.

## Autoridade e rastreabilidade
- O Notion é a fonte de verdade para requisitos, regras de negócio, escopo, UX e decisões funcionais.
- O GitHub é a fonte de verdade para o código, testes e decisões técnicas implementadas.
- A stack aprovada está em `docs/development/TECH-STACK.md`. Não substitua versões ou tecnologias por iniciativa própria.
- Não crie, renumere ou altere IDs de RF, RL, US, telas ou outros artefatos.
- Não transforme sugestões em decisões aprovadas.
- Ao implementar requisito, referencie os IDs e a decisão aplicável no PR.

## Desenvolvimento
- Faça mudanças pequenas, coesas e testáveis.
- Não altere arquivos fora do escopo solicitado.
- Não adicione dependências sem justificar necessidade, manutenção, licença e impacto.
- Não introduza arquitetura, padrões ou abstrações sem necessidade demonstrável.
- Preserve acessibilidade, privacidade e segurança desde o desenho.
- Nunca use dados pessoais reais de alunos, responsáveis ou professores em testes, exemplos ou fixtures.

## Ferramentas de build do Backend
- **Sempre prefira o Maven Wrapper versionado no repositório** em vez de chamar `mvn` globalmente.
- Na pasta `backend`, use `./mvnw` em Linux/macOS/Git Bash e `./mvnw.cmd`? Não: no Windows PowerShell o comando correto é ` .\mvnw.cmd` sem o espaço inicial? Use ` .\mvnw.cmd` (remova o espaço inicial ao copiar).
- Não presuma que Maven esteja instalado globalmente.
- O Maven Wrapper não instala nem substitui o JDK: o Backend exige JDK 21 disponível e corretamente configurado para a IDE/terminal.
- Testes de integração usam Testcontainers e exigem Docker acessível ao processo que executa o Maven. Não ignore testes silenciosamente; se Docker não estiver disponível, informe a limitação e diferencie compilação/build de validação completa.

## Segurança
- Nunca solicite, exponha ou grave tokens, senhas, chaves, cookies ou arquivos `.env`.
- Não desative testes, validações ou controles de segurança para fazer uma alteração passar.
- Trate entradas externas como não confiáveis.
- Não execute migrações destrutivas nem altere dados persistentes sem autorização explícita.

## Entrega
- Execute os testes e verificações disponíveis.
- Informe exatamente o que foi executado e o resultado.
- Liste limitações, riscos e pendências.
- Não afirme que algo foi testado se não foi executado.
