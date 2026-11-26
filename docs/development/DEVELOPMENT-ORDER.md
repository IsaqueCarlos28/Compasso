# Ordem de desenvolvimento do Backend — Compasso

**Status:** ordem de desenvolvimento aprovada para o MVP, com priorização de execução atualizada após a auditoria E2E de 25/11/2026.  
**Base:** arquitetura aprovada em 14/11/2026, D-012, D-013, D-014, RF01–RF61 e SPECs desta pasta.

**Acompanhamento de implementação:** a ordem abaixo representa dependências e sequência recomendada, não o progresso executado. Para o estado real por módulo, migrations, PRs e CI, consulte [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md).

## Princípios

- Implementar o menor fluxo vertical funcional sem antecipar evoluções futuras.
- Respeitar dependências entre módulos; comunicação por Services públicos.
- Casos de uso transversais ficam em `application`.
- Contrato OpenAPI e SPECs são atualizados na mesma PR quando houver mudança aprovada.
- Testes de persistência usam PostgreSQL por Testcontainers; não H2.
- Não confundir decisão documentada com funcionalidade implementada.

## Sequência recomendada

| Ordem | Etapa | Entrega principal | Dependências |
| --- | --- | --- | --- |
| 1 | Fundação e compartilhados | Configuração comum, Problem Details, validação, correlação, segurança base, sessão e infraestrutura de testes | Nenhuma |
| 2 | Usuário | Cadastro, verificação de e-mail, login/logout, recuperação, `/auth/me` e aceite legal | Fundação; coordenação inicial com professor |
| 3 | Professor | Consulta e edição do perfil cadastral do professor | Usuário |
| 4 | Aluno | Cadastro, consulta, busca, edição, histórico, inativação/reativação e operações legais de dados | Usuário e professor; application para inativação |
| 5 | Financeiro — núcleo | Planos, cobranças, estados, baixa, cancelamento, atraso e testes de integridade | Aluno e professor |
| 6 | Agenda | Aulas, recorrência, edição, remarcação, cancelamento e status | Aluno, professor e financeiro |
| 7 | Casos transversais / application | Consolidação de cadastro, inativação, recorrência e operações atômicas entre módulos | Conforme fluxos necessários nas etapas anteriores |
| 8 | Página pública | Perfil, modalidades, prévia/publicação, página pública e analytics | Professor |
| 9 | Integração e fechamento funcional | Exportações, encerramento de conta, revisão de critérios legais, testes integrados e regressão | Todos os módulos |
| 10 | Docker / conteinerização | Imagem Docker do Backend 3.2 concluída; Compose incremental do Backend + Supabase externo validado localmente. Adicionar Frontend ao Compose quando houver Dockerfile/imagem; PostgreSQL local é opcional. | Serviços e configuração estáveis |
| 11 | CD / entrega contínua | Publicação da imagem Backend no GHCR concluída; deploy hospedado permanece pendente, condicionado à regressão funcional, revisão de segurança e autorização humana explícita | Docker, CI e configuração de ambientes |
| 12 | Apresentação e entrega | Configurar ambiente final, executar deploy de produção, validar health checks, smoke tests e rollback | MVP validado, correções/regressão aprovadas, CD preparada e autorização explícita para publicar |

## Priorização imediata após auditoria E2E (25/11/2026)

A auditoria E2E foi executada em container local após o build/teste do Docker Backend. O relatório completo está em [E2E-AUDIT-2026-11-25.md](../testing/E2E-AUDIT-2026-11-25.md).

A sequência de execução acordada para as próximas atividades é:

1. **Docker Backend 3.2 — concluído:** PR #50 integrada à `main`; imagem e container local validados.
2. **CD de publicação GHCR — concluída:** PR #52 integrada e primeira publicação/pull/execução local confirmados.
3. **Compose incremental — concluído:** `compose.yaml` validado localmente pelo responsável do projeto com Backend + Supabase externo; não inclui Frontend, PostgreSQL local ou migrations automáticas.
4. **Correções da auditoria — PR #55 e follow-up 26/11/2026:** AUD-01/AUD-03 corrigidos na PR #55 (465 testes). Follow-up 26/11/2026 identificou AUD-E2E26-01 (415 em PATCH com `application/json`) e AUD-E2E26-02 (BOM CSV aluno; investigado, sem alteração por estar alinhado à SPEC). AUD-E2E26-01 tratado na PR dedicada `fix/audit-patch-media-type-csv`; após integração, executar regressão E2E abrangente antes do deploy hospedado.
5. **Frontend no Compose — etapa futura:** adicionar o serviço quando sua imagem/Dockerfile e as variáveis de integração estiverem definidos.
6. **Deploy hospedado — pendente:** definir provedor/topologia, secrets, smoke tests e rollback. O deploy depende da regressão funcional, revisão de segurança e autorização humana explícita; produção exige aprovação explícita.

Essa priorização não significa que os achados estejam aceitos, resolvidos ou dispensados. A conta usada na auditoria foi encerrada; preparar nova conta de teste antes da próxima execução autenticada. Não usar dados de outros titulares.

## Observações de dependência e paralelismo

- A fundação pode ser iniciada sem os módulos de negócio.
- Cadastro cria conta e perfil inicial em uma operação coordenada; o módulo `usuario` não deve depender de `professor`. A coordenação pertence a `application`.
- Financeiro pode ser desenvolvido antes da agenda porque a agenda depende do financeiro, não o contrário.
- Agenda depende dos Services públicos de financeiro para gerar/ajustar/cancelar cobranças por aula.
- `application` não precisa ser construído como uma camada completa antecipadamente. Criar os casos de uso quando houver operação transversal real.
- Página pública pode avançar em paralelo com financeiro/agenda após professor e decisões do perfil estarem estáveis, respeitando as dependências.
- Exportações e encerramento de conta exigem integração dos módulos e devem ser validados como fluxos ponta a ponta.
- A sequência imediata acima é uma priorização pós-auditoria: Docker, publicação GHCR e validação local do Compose já estão concluídos; a regressão E2E abrangente e as demais pendências de segurança/cobertura devem ser concluídas antes do deploy hospedado. AUD-01/AUD-03 foram tratados na PR #55; AUD-E2E26-01/AUD-E2E26-02 foram tratados/investigados no follow-up 26/11/2026. O deploy de produção continua condicionado à regressão funcional, revisão de segurança e autorização humana explícita.

## Critério de conclusão de cada etapa

- Regras e RFs citados atendidos.
- Endpoints e schemas coerentes com `docs/api/openapi.yaml`.
- Testes unitários e de integração relevantes passando.
- Isolamento por professor coberto por testes.
- Transações e constraints verificadas no PostgreSQL.
- Sem dependência cíclica ou acesso a Repository de outro módulo.
- Documentação da SPEC atualizada com pendências explícitas.

## Estratégia de deploy e entrega

O deploy de produção fica deliberadamente adiado para a preparação da apresentação e entrega do PI. Isso não impede desenvolver Docker, testar a aplicação conteinerizada, preparar ambientes e implementar CD durante o desenvolvimento.

- **Docker:** imagem do Backend 3.2 concluída e publicada no GHCR pela PR #52. O Compose inicial executa o Backend com Supabase externo e foi validado localmente pelo responsável do projeto; não incluir `.env`, tokens, senhas ou credenciais nas imagens.
- **Compose:** configuração incremental. Validar primeiro Backend + banco externo; adicionar Frontend quando estiver conteinerizado. PostgreSQL local é opcional e deve ser incluído apenas se necessário, com volume persistente e healthcheck.
- **CD:** build e publicação GHCR estão automatizados. O deploy hospedado permanece separado; produção deve exigir aprovação/acionamento manual e ficar desabilitada até a janela de publicação autorizada.
- **Deploy final:** executar somente após validação funcional, testes, revisão de segurança, configuração de secrets/variáveis e confirmação do ambiente. Incluir health checks, smoke tests e procedimento de rollback.
- O provedor de hospedagem e a topologia final ainda não estão definidos; não presumir fornecedor nem acoplar a pipeline a um serviço antes dessa decisão.

## Fora da sequência do MVP

JWT/refresh, Redis, múltiplas instâncias, filas, Outbox, Quartz, pagamentos online, estorno, MFA, upload de mídia, login de aluno, notificações automáticas, auditoria abrangente e outras evoluções futuras não devem ser inseridas nesta ordem.
