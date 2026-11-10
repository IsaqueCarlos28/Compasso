# Plano de CI/CD

## Estado
Stack principal definida. Os workflows de aplicação ainda não foram ativados porque os projetos ainda não possuem arquivos de build, scripts de validação e versões completas fixadas.

Consulte [Stack tecnológica](TECH-STACK.md) para as decisões vigentes.

## Workflows planejados

### Front-end — `frontend-ci.yml`
- Configurar a versão de Node.js aprovada e fixada pelo projeto.
- Instalar dependências de forma reproduzível usando o lockfile (`npm ci`, se npm for confirmado).
- Executar lint, quando configurado.
- Executar testes automatizados.
- Executar build de produção.
- Fixar Vite em **8.0.0**; não usar `latest` nem atualizar automaticamente.

### Back-end — `backend-ci.yml`
- Configurar Java 21.
- Compilar o projeto Spring Boot usando o wrapper do build escolhido.
- Executar testes unitários.
- Executar testes de integração com PostgreSQL efêmero.

### Segurança e dependências
- Ativar verificações disponíveis no plano GitHub atual.
- Manter Dependabot para GitHub Actions e adicionar ecossistemas de aplicação quando os manifestos existirem.
- Não adicionar revisão mensal manual de dependências; priorizar alertas automatizados e correções necessárias para a entrega.

## Gatilhos e segurança
- Disparar em `pull_request` para `main` e `push` em `main`, com filtros de paths quando fizer sentido.
- Declarar permissões mínimas por workflow (`permissions` explícitas).
- Fixar Actions de terceiros em SHA completo quando viável.
- Não imprimir segredos nem payloads sensíveis.
- Não usar `pull_request_target` para executar código não confiável.
- Não conceder `write-all`.
- PostgreSQL de CI deve ser efêmero e conter somente dados fictícios.
- Falha de teste, lint ou build deve falhar o job.

## Pendências para implementar os workflows
1. Confirmar a versão de Node.js instalada nos computadores da faculdade e adotá-la como versão comum, respeitando o mínimo do Vite 8.
2. Confirmar o gerenciador de pacotes JavaScript e criar o lockfile.
3. Definir a versão exata do Spring Boot compatível com Java 21.
4. Criar os projetos e confirmar os comandos reais de lint, teste e build.

## GitHub Free / repositório privado
A proteção técnica de `main` pode não estar disponível no plano atual. Até eventual mudança de plano, o processo depende de revisão humana, CI verde e disciplina de não fazer push direto.
