# Plano de CI/CD

## Estado

- **Backend:** workflow implementado em `.github/workflows/backend-ci.yml`.
- **Front-end:** workflow ainda pendente da confirmação da versão comum do Node.js, gerenciador de pacotes e scripts de validação.

## Backend — `backend-ci.yml`

O workflow do Backend:

- Executa em Pull Requests para `main` e em pushes para `main`, quando há alterações em `backend/**`, `docs/api/**` ou no próprio workflow.
- Configura Java 21 (Temurin).
- Usa o Maven Wrapper versionado no repositório.
- Executa `./mvnw --batch-mode --no-transfer-progress verify`.
- Executa testes de integração com PostgreSQL 17.11 efêmero via Testcontainers, reproduzindo a versão do Supabase Dev. PostgreSQL 16 não está na matriz atual; não declarar essa compatibilidade como verificada pela CI.
- Não acessa o Supabase compartilhado e não depende de credenciais externas.
- Declara permissões mínimas de leitura do conteúdo do repositório.
- Usa concorrência por referência para cancelar execuções antigas da mesma branch.

A CI deve falhar se compilação, migrations ou testes falharem. Não adicionar passos que apenas simulem sucesso.

## Front-end — workflow planejado

- Configurar a versão de Node.js aprovada e fixada pelo projeto.
- Instalar dependências de forma reproduzível usando o lockfile (`npm ci`, se npm for confirmado).
- Executar lint, quando configurado.
- Executar testes automatizados.
- Executar build de produção.
- Fixar Vite em **8.0.0**; não usar `latest` nem atualizar automaticamente.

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

1. Confirmar a versão de Node.js instalada nos computadores da faculdade e adotá-la como versão comum, respeitando o mínimo do Vite 8.
2. Confirmar o gerenciador de pacotes JavaScript e criar o lockfile.
3. Criar o workflow de CI do Front-end após os comandos reais de lint, teste e build estarem disponíveis.

## GitHub Free / repositório privado

A proteção técnica de `main` pode não estar disponível no plano atual. Até eventual mudança de plano, o processo depende de revisão humana, CI verde e disciplina de não fazer push direto.
