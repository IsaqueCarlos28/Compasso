# Workflows de CI

Os workflows de compilação/testes de frontend e backend ainda não foram ativados porque a stack, versões e comandos oficiais precisam ser confirmados na documentação técnica.

Próximas etapas:
1. Definir runtime e versões suportadas.
2. Definir comandos reproduzíveis de instalação, lint, testes e build.
3. Criar `frontend-ci.yml` e `backend-ci.yml` com cache e limites de permissões.
4. Adicionar testes de integração com PostgreSQL em serviço isolado.
5. Tornar os checks obrigatórios operacionalmente antes de merge enquanto o branch protection não estiver disponível.

Não adicione um workflow que sempre passe sem executar validações reais.
