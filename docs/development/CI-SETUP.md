# Plano de CI/CD

## Estado

- **Backend:** workflow implementado em `.github/workflows/backend-ci.yml`.
- **Frontend:** fundação de comandos e workflow será ativada após o lockfile npm ser gerado e validado na instalação inicial.

## Backend — `backend-ci.yml`

O workflow do Backend:
- Executa em Pull Requests para `main` e em pushes para `main`, quando há alterações em `backend/**`, `docs/api/**` ou no próprio workflow.
- Configura Java 21 (Temurin).
- Usa o Maven Wrapper versionado no repositório.
- Executa `./mvnw --batch-mode --no-transfer-progress verify`.
- Executa testes de integração com PostgreSQL 17.11 efêmero via Testcontainers.
- Não acessa o Supabase compartilhado e não depende de credenciais externas.
- Declara permissões mínimas de leitura do conteúdo do repositório.

A CI deve falhar se compilação, migrations ou testes falharem. Não adicionar passos que apenas simulem sucesso.

## Frontend — configuração definida

O frontend utiliza:
- Node.js 22 LTS, mínimo 22.12.0.
- npm e `package-lock.json`.
- `npm ci` para instalação reproduzível.
- `npm run typecheck` para verificação TypeScript.
- `npm run lint` para ESLint.
- `npm run test:run` para testes Vitest.
- `npm run build` para build de produção.

O workflow deve executar em Pull Requests para `main` e pushes para `main`, com filtro de caminhos para `frontend/**`, documentação relacionada e o próprio workflow.

**Não ativar um job com `npm ci` enquanto o `package-lock.json` ainda não estiver versionado.** O lockfile precisa ser gerado com `npm install` e commitado junto da fundação antes de tornar a CI obrigatória.

## Segurança e dependências

- Ativar verificações disponíveis no plano GitHub atual.
- Manter Dependabot para GitHub Actions e adicionar ecossistemas de aplicação quando os manifestos existirem.
- Fixar Actions de terceiros em SHA completo quando viável.
- Declarar permissões mínimas por workflow (`permissions` explícitas).
- Não imprimir segredos nem payloads sensíveis.
- Não usar `pull_request_target` para executar código não confiável.
- Não conceder `write-all`.
- PostgreSQL de CI deve ser efêmero e conter somente dados fictícios.

## Pendências para completar CI/CD

1. Confirmar a versão instalada de Node.js nos computadores da faculdade (não bloqueante; mínimo 22.12.0).
2. Gerar e versionar `frontend/package-lock.json` após a instalação inicial com npm.
3. Ativar e validar o workflow de CI do Frontend com os comandos reais.

## GitHub Free / repositório privado

A proteção técnica de `main` pode não estar disponível no plano atual. Até eventual mudança de plano, o processo depende de revisão humana, CI verde e disciplina de não fazer push direto.
