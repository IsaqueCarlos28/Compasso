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
| 10 | Docker / conteinerização | Imagem Docker do Backend 3.2 (Dockerfile multi-stage e `.dockerignore`) — concluída; Compose e automação de migrations em contêiner ficam como complementos pendentes, se necessários | Serviços e configuração estáveis |
| 11 | CD / entrega contínua | Pipeline para empacotar, versionar e disponibilizar artefatos; produção protegida por aprovação manual | Docker, CI e configuração de ambientes |
| 12 | Apresentação e entrega | Configurar ambiente final, executar deploy de produção, validar health checks, smoke tests e rollback | MVP validado, CD preparada e autorização para publicar |

## Priorização imediata após auditoria E2E (25/11/2026)

A auditoria E2E foi executada em container local após o build/teste do Docker Backend. O relatório completo está em [E2E-AUDIT-2026-11-25.md](../testing/E2E-AUDIT-2026-11-25.md).

A sequência de execução acordada para as próximas atividades é:

1. **Docker Backend 3.2 — concluído:** PR #50 integrada à `main`; imagem e container local validados.
2. **Documentar auditoria e pendências — em conclusão nesta PR:** preservar cobertura, achados e lacunas sem iniciar correções funcionais nesta etapa.
3. **CD — próxima implementação:** automatizar build/empacotamento/versionamento e disponibilização de artefatos, com publicação de produção protegida por aprovação explícita.
4. **Retomar correções da auditoria:** iniciar pelo defeito de encerramento de planos com `inicioEm` futuro; seguir com CSRF público, tratamento de integridade, segurança e lacunas de cobertura.
5. **Regressão E2E abrangente:** repetir os fluxos após as correções, incluindo os cenários antes pendentes.

Essa priorização posterga deliberadamente a correção dos achados até depois da implementação/validação do CD. Ela não significa que os achados estejam aceitos, resolvidos ou dispensados. A conta usada na auditoria foi encerrada; preparar nova conta de teste antes da próxima execução autenticada. Não usar dados de outros titulares.

## Observações de dependência e paralelismo

- A fundação pode ser iniciada sem os módulos de negócio.
- Cadastro cria conta e perfil inicial em uma operação coordenada; o módulo `usuario` não deve depender de `professor`. A coordenação pertence a `application`.
- Financeiro pode ser desenvolvido antes da agenda porque a agenda depende do financeiro, não o contrário.
- Agenda depende dos Services públicos de financeiro para gerar/ajustar/cancelar cobranças por aula.
- `application` não precisa ser construído como uma camada completa antecipadamente. Criar os casos de uso quando houver operação transversal real.
- Página pública pode avançar em paralelo com financeiro/agenda após professor e decisões do perfil estarem estáveis, respeitando as dependências.
- Exportações e encerramento de conta exigem integração dos módulos e devem ser validados como fluxos ponta a ponta.
- A sequência imediata acima é uma priorização pós-auditoria: Docker 3.2 já está concluído; CD será preparado antes de retomar as correções E2E. O deploy de produção continua condicionado à validação funcional e autorização explícita.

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

- **Docker:** imagem do Backend 3.2 já concluída e integrada pela PR #50. Compose e orquestração adicional permanecem complementos a decidir/implementar; não incluir `.env`, tokens, senhas ou credenciais nas imagens.
- **CD:** automatizar build/empacotamento, versionamento e disponibilização dos artefatos. O estágio de produção deve exigir aprovação/acionamento manual e ficar desabilitado até a janela de publicação autorizada.
- **Deploy final:** executar somente após validação funcional, testes, revisão de segurança, configuração de secrets/variáveis e confirmação do ambiente. Incluir health checks, smoke tests e procedimento de rollback.
- O provedor de hospedagem e a topologia final ainda não estão definidos; não presumir fornecedor nem acoplar a pipeline a um serviço antes dessa decisão.

## Fora da sequência do MVP

JWT/refresh, Redis, múltiplas instâncias, filas, Outbox, Quartz, pagamentos online, estorno, MFA, upload de mídia, login de aluno, notificações automáticas, auditoria abrangente e outras evoluções futuras não devem ser inseridas nesta ordem.
