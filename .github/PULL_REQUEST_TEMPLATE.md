## Objetivo

<!-- Explique o problema ou necessidade atendida e o resultado esperado. -->

## Escopo

<!-- Liste o que entra neste PR e, se necessário, o que fica explicitamente fora. -->

## Referências

- Requisitos / RFs / RNs no Notion:
- Decisões relacionadas:
- SPECs / documentação técnica:
- Issues relacionadas:

## Alterações

<!-- Resuma as mudanças por área ou módulo. -->

-

## Validação

Marque apenas o que foi realmente executado. Para itens não aplicáveis, indique o motivo na seção de observações.

- [ ] Build / compilação
- [ ] Testes unitários relevantes
- [ ] Testes de integração relevantes
- [ ] Suíte automatizada completa
- [ ] Lint / validação do contrato OpenAPI (quando aplicável)
- [ ] Teste de regressão demonstrado antes da correção (quando aplicável)
- [ ] Fluxo manual / smoke test (quando aplicável)
- [ ] CI aplicável concluída com sucesso
- [ ] Não há workflow/check aplicável a este PR (justificado nas observações)

### Evidências e observações de validação

<!-- Informe comandos, resultados, limitações de ambiente e itens não aplicáveis. Não declare como executado algo que não foi. -->

-

## Banco de dados e migrations

Escolha uma das duas primeiras opções:

- [ ] Não há alteração de schema ou migration
- [ ] Há migration nova, revisada e compatível com o histórico
- [ ] Migration validada em PostgreSQL descartável / Testcontainers (quando aplicável)
- [ ] Migration aplicada em ambiente compartilhado, com autorização explícita registrada (quando aplicável)

<!-- Explique a estratégia aplicada e o que não foi executado. -->

## Segurança e impacto

Escolha uma das duas primeiras opções:

- [ ] Não altera autenticação, autorização, sessão, CORS, CSRF ou tratamento de dados sensíveis
- [ ] Altera segurança ou tratamento de dados sensíveis; impactos e testes estão descritos abaixo
- [ ] Não foram incluídos segredos ou dados pessoais reais
- [ ] Riscos e impactos estão descritos abaixo

## Documentação

- [ ] Documentação técnica atualizada, quando necessária
- [ ] Contrato OpenAPI atualizado, quando houve mudança aprovada de API
- [ ] SPEC / referência de requisitos atualizada ou pendência registrada

## Pendências, riscos e decisões necessárias

<!-- Liste responsável/contexto quando conhecido. Se não houver, escreva "Nenhuma conhecida". Diferencie pendência aceita de bloqueio para merge. -->

-

## Checklist de encerramento

- [ ] O diff foi revisado contra o escopo aprovado
- [ ] Comentários de revisão foram respondidos ou resolvidos
- [ ] Pendências e limitações foram registradas
- [ ] Não há decisão importante implícita aguardando aprovação
