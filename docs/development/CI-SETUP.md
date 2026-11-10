# Plano de CI/CD

## Estado
Bootstrap. Os workflows de aplicação ainda não foram ativados para evitar assumir versões/comandos antes da definição da stack.

## Workflows planejados
- `frontend-ci.yml`: instalação reproduzível, lint, testes e build.
- `backend-ci.yml`: compilação, testes unitários e de integração.
- `dependency-review.yml`: revisar dependências introduzidas por PR.
- `security.yml`: verificações de segurança compatíveis com o plano e a visibilidade do repositório.
- Deploy: somente após definir ambientes, aprovação e estratégia de rollback.

## Requisitos de implementação
- Disparar em `pull_request` para `main` e `push` em `main`, com filtros de paths quando fizer sentido.
- Permissões mínimas por workflow (`permissions` explícitas).
- Fixar Actions de terceiros em SHA completo quando viável.
- Não imprimir segredos nem payloads sensíveis.
- Usar versões suportadas e cache seguro.
- Não usar `pull_request_target` para executar código não confiável.
- Não conceder `write-all`.
- PostgreSQL de CI deve ser efêmero e conter somente dados fictícios.
- Falha de teste, lint ou build deve falhar o job.

## GitHub Free / repositório privado
A proteção técnica de `main` pode não estar disponível no plano atual. Até eventual mudança de plano, o processo depende de revisão humana, CI verde e disciplina de não fazer push direto.
