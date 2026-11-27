# Plano de desenvolvimento — Frontend Compasso

> **Status:** Frente A e Frente C concluídas e integradas no escopo Frontend; Frente B (B1–B5) implementada na branch `feature/frontend-frente-b` e em revisão final de QA. **A Frente B ainda não foi integrada à `main`; Gate 1 não está aprovado.**  
> **Data de atualização:** 27/11/2026.  
> **Estado integrado à `main`:** Frente A concluída pela PR #62 (merge `e10df8d59c18e8dc8b655da10c89bfcb2f944cf7`); Frente C concluída pelas PRs #36-#40, #59 e #60. Frente B permanece apenas na branch `feature/frontend-frente-b` (PR #68 OPEN). B1–B5 implementadas; P28 integrada ao contrato `GET /api/v1/cobrancas/resumo?mes=YYYY-MM` (sem agregação frontend). Typecheck/lint/build/E2E (22/22) PASS. Suíte completa: run 1 198/199 EXIT 1 (guards flakiness), run 2 194/199 EXIT 1 (alunos-b2/b3/profile-account), falhas não relacionadas a P28. Gate 1 NÃO aprovado; Gate 2 não iniciado. Plano detalhado: `../docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md`.

## 14. Frente A — conclusão funcional do Frontend (escopo revisado em 26/11/2026)

> **Diretriz vigente:** a Frente A deve atingir o mesmo nível de conclusão adotado para a Frente C: implementação do Frontend concluída, validada localmente e integrada. A execução contra o Backend real **não é critério de aceite desta frente** e fica separada para uma etapa futura de estabilização integrada. Esta seção prevalece sobre qualquer trecho anterior deste plano que condicione a conclusão da Frente A à integração real com Backend.

### 14.1 Objetivo e limites

Concluir a experiência de acesso, estrutura global, professor e página pública prevista no MVP, sem reimplementar o que já está integrado e sem ampliar o produto.

Incluído nesta fase:

- Revisar UX01, UX02, A08, A09, A10, A11, decisões D-012 e o contrato OpenAPI/SPEC aplicável.
- Auditar o que já existe na `main` e classificar cada requisito como implementado, parcial, ausente, bloqueado por decisão ou dependente de Backend.
- Completar as jornadas da Frente A e preparar a estrutura global para a composição da experiência inicial prevista em UX01/UX02; a conclusão dos dados e da composição G01/P21 ocorre transversalmente com as Frentes B e C, sem criar dashboard independente.
- Revisar navegação global, menu da conta e logout; sessão e guards com estados simulados; cadastro, verificação, login, recuperação e redefinição; aceite legal; perfil do professor; editor, prévia, publicação simulada e página pública por slug; exportação de dados da conta.
- Corrigir estados de carregamento, vazio, sucesso, erro, sessão inválida/expirada simulada e feedback de operações.
- Cobrir fluxos com testes unitários/de componentes e E2E local usando mocks/fixtures fiéis aos contratos.
- Validar responsividade, semântica, teclado, foco, mensagens acessíveis e requisitos aplicáveis de A11y.
- Executar typecheck, lint, testes, build e E2E local; documentar warnings e limitações preexistentes.
- Atualizar documentação, abrir PR e aguardar CI verde no SHA exato e revisão antes de qualquer merge.

Fora desta fase (estabilização integrada futura):

- Executar ou testar o Frontend contra o Backend real, local ou hospedado.
- Autenticar com contas reais, validar cookies/CSRF reais ou testar sessão no ambiente Backend.
- Envio real de e-mails de verificação/recuperação.
- Persistência real de perfil e página pública, publicação efetiva e consulta pública real.
- Validar respostas/erros reais da API e executar E2E integrado com Backend.
- Validar deploy, domínios, CORS, HTTPS e configuração de hospedagem.

Os serviços e adaptadores do Frontend devem continuar respeitando OpenAPI/SPEC. Mocks não podem inventar contratos nem fazer parecer que a integração real foi validada. A ausência de Backend real nesta fase não autoriza remover serviços, ignorar contratos ou declarar integração operacional.

### 14.2 Entregas operacionais

| Entrega | Escopo | Critério de saída |
| --- | --- | --- |
| A1 — Auditoria e conclusão das jornadas | Revisar requisitos e implementação atual; corrigir somente lacunas comprovadas; completar jornadas e estados locais | Matriz requisito→tela/fluxo→implementação→teste atualizada; nenhum requisito ativo da Frente A sem classificação; lacunas implementáveis resolvidas ou dependências justificadas |
| A2 — Testes e correções locais | Testes unitários/componentes e E2E com mocks; regressão de rotas, guards, sessão simulada, perfil, editor/prévia/publicação simulada e página pública | Fluxos críticos cobertos; cenários de sucesso, loading, vazio e erro; testes sem chamadas ao Backend real |
| A3 — QA e encerramento | Responsividade, acessibilidade, regressão global, typecheck, lint, testes, build, E2E e documentação | Evidências reproduzíveis; CI verde no SHA da PR; ressalvas explícitas; PR pronta para revisão |

### 14.3 Regras específicas

1. **Não reabrir o shell já integrado sem evidência:** a fundação e a integração da Frente A pela PR #56 permanecem concluídas. Corrigir apenas defeitos ou lacunas demonstráveis.
2. **Página inicial:** `AppHomePage` foi entregue pela Frente A como estrutura preparatória da experiência inicial, não como dashboard independente nem como substituição final da P21. A Frente B completa os dados financeiros da prévia G01/P21 em coordenação com a Frente C e o responsável pelo shell. Não reabrir a Frente A apenas pelo nome do componente.
3. **Encerramento de conta:** não implementar fluxo artificial nem simular sucesso de uma operação que depende de regra/endpoint ainda não disponível. Manter a dependência claramente identificada para estabilização/entrega futura, conforme decisões normativas vigentes.
4. **Mocks:** usar fixtures e interceptação de rede/test doubles locais. Garantir que os testes falhem se tentarem acessar hosts reais do Backend; não iniciar Docker/Backend nem executar chamadas reais nesta fase.
5. **Escopo de propriedade:** Frente A controla shell, rotas, layouts globais, autenticação, perfil e página pública. Não editar `frontend/src/features/agenda/**`, conteúdo interno da Agenda ou domínios da Frente B, salvo correção transversal indispensável e previamente justificada.
6. **Preservação:** não fazer reset destrutivo, não descartar alterações locais, não recriar a worktree existente e não incorporar branches/arquivos de protótipo sem revisão.
7. **Conclusão:** registrar a Frente A como concluída no escopo Frontend somente após A1–A3 e CI. A integração real com Backend fica como pendência posterior, sem rebaixar a conclusão frontend.

### 14.4 Estado e rastreabilidade

- Base auditada para a conclusão da Frente A: `main`, após integração da PR #62, merge `e10df8d59c18e8dc8b655da10c89bfcb2f944cf7` (PR #60/C6 já estava integrada na ancestralidade).
- A fundação/shell da Frente A continua integrada pela PR #56, merge `79fc957146b2cae927702d1bffb24d9ac0505736`.
- A auditoria A1, a correção de lacunas comprovadas (A2) e a validação local (A3) foram executadas nesta rodada na worktree autorizada `C:\Users\jcmusic\AppData\Local\Temp\opencode\compasso-frente-a-qa`, branch `feature/frontend-frente-a`. A conclusão frontend registrada aqui **não inclui integração real com Backend**.
- A worktree originalmente solicitada (`C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-frontend-integracao`) estava ausente; o usuário autorizou explicitamente o uso de `compasso-frente-a-qa`.

### 14.5 Evidências da rodada (26/11/2026)

- **A1 — auditoria:** rotas, guards, sessão, layouts, auth, aceite legal, perfil, página pública, exportação e `AppHomePage` auditados contra `DEVELOPMENT-PLAN.md` §14, `docs/api/openapi.yaml`, `docs/api/README.md`, `docs/specs/usuario.md`, `docs/specs/professor.md` e `docs/specs/pagina-publica.md`. Lacunas comprovadas tratadas: `AppHomePage` deixou de ser placeholder e passou a página inicial simples de atalhos (sem dashboard/métricas), alinhada ao MVP; `ProfilePage` passou a limpar sessão e delegar redirecionamento ao guard em `401` (sessão inválida/expirada simulada). O CTA de WhatsApp da página pública já registrava `CLIQUE_WHATSAPP` via `onClick` com falha silenciosa; comportamento confirmado.
- **A2 — testes/correções locais:** adicionados `frontend/tests/frente-a-flows.test.tsx` (logout e aceite legal) e `frontend/e2e/frente-a.spec.ts` (login/logout, cadastro, verificação/reenvio, recuperação/redefinição, aceite legal, sessão expirada simulada, perfil, editor/prévia/publicação simulada, página pública/CTA/visita, exportação, guarda de rota). Todos os testes usam mocks/fixtures/interceptação local; sem chamadas reais ao Backend.
- **A3 — QA local:** `npm run typecheck` OK; `npm run lint` OK com 1 warning preexistente em `src/features/agenda/components/LessonCreatePanel.tsx:229` (`react-hooks/exhaustive-deps`, não introduzido pela Frente A); `npm run test:run` **117 passed, 2 failed** em `tests/AgendaPage.c4.test.tsx` (timeout/instabilidade em testes de Agenda/Frente C, não alterados por esta rodada); `npm run build` OK; `npm run test:e2e` **18 passed, 0 failed**. Revisão de responsividade/acessibilidade: smoke E2E cobriu breakpoints 320/390/768/1280/1440 sem overflow horizontal nas rotas amostradas; AdminLayout já possui skip link, foco visível, roving tabindex, trap/fechamento por Escape e restauração de foco; páginas da Frente A usam labels, `role="status"`, `aria-invalid`/`aria-describedby` nos campos e estrutura semântica básica. **Não declarar conformidade WCAG completa**: revisão manual de contraste/leitor de tela não foi executada nesta rodada.
- **Ressalvas/dependências:** encerramento de conta permanece bloqueado por Fase 2.7/decisão normativa (sem fluxo artificial). Integração real com Backend, envio real de e-mail, persistência real e E2E integrado permanecem pendentes para estabilização futura. Acesso ao Notion MCP não estava disponível durante a auditoria A1; posteriormente, a equipe esclareceu que `AppHomePage` é estrutura preparatória para a composição inicial G01/P21, a ser finalizada transversalmente na Frente B, e não um dashboard separado.

### 14.6 Interpretação da página inicial e composição G01/P21

UX01/UX02 definem P21 (Agenda) como a experiência inicial do professor, composta pelo calendário e uma prévia de indicadores. Conforme esclarecimento da equipe em 26/11/2026, a `AppHomePage` entregue pela Frente A deve ser entendida como estrutura preparatória para essa composição, não como dashboard independente nem como substituição de P21. A Frente B completa os dados financeiros resumidos (total recebido no mês e cobranças em atraso), coordenando a composição com a Frente C, responsável pela Agenda e pelos indicadores de Analytics, e com o responsável pelo shell. A Agenda completa permanece em `/agenda`; a integração deve compor a experiência P21 sem duplicar a Agenda ou criar uma home paralela. Não reabrir a Frente A por essa interpretação; registrar a integração transversal como parte do trabalho B5.


## 15. Frente B — Alunos e Financeiro (planejamento documental de 26/11/2026)

> **Estado atualizado em 27/11/2026:** escopo e implementação B1–B5 presentes na branch `feature/frontend-frente-b`; correções de isolamento A→B e compatibilidade `mountedRef` com `React.StrictMode` aplicadas e validadas localmente sobre base `e69181b6a8988e9aa25d96bd3b8cbd6220da3c04`. A implementação ainda não está integrada à `main`, Gate 1 não foi aprovado e Gate 2 permanece futuro. O detalhamento, as evidências e os bloqueios estão em [FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md](../docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md).

### 15.1 Diagnóstico confirmado na main após PR #62

- O shell e as páginas da Frente A estão integrados; a Agenda está isolada em `frontend/src/features/agenda/**`.
- `frontend/src/features/**` contém somente o módulo `agenda`; não há módulos de domínio para Alunos ou Financeiro.
- `frontend/src/services/api/**` contém serviços de conta, autenticação, legal, professor e página pública; não há serviços específicos de Alunos/Financeiro.
- O roteador e o layout administrativo ainda não expõem rotas/itens de navegação para Alunos e Financeiro.
- As SPECs de Backend e o OpenAPI descrevem operações para Alunos, Planos e Cobranças; a existência no contrato não substitui validação de integração real.
- O Backend documenta os domínios de Aluno e Financeiro como implementados; a Frente B é uma lacuna de interface/consumo no Frontend, não uma autorização para reimplementar regras de negócio no cliente.

### 15.2 Escopo de implementação

A Frente B cobre as telas ativas UX01 P11–P19, P28–P30, P32, P49 e P50, o componente G10 e os dados financeiros necessários à composição de G01/P21. Não implementar itens classificados como evolução, M3, removidos ou fora do MVP. O plano detalhado deve ser seguido antes de iniciar código.

### 15.3 Fatias previstas

1. **B1 — Núcleo de alunos:** lista/busca, cadastro, ficha, edição e estados básicos (P11–P13/P16).
2. **B2 — Contexto do aluno e planos:** histórico, cobranças do aluno e plano (P14/P15/P49).
3. **B3 — Ciclo de vida e privacidade:** inativação/reativação, exportação CSV e anonimização manual com prévias e confirmação (P17–P19).
4. **B4 — Financeiro:** visão mensal, cobranças pendentes/em atraso, baixa integral, cancelamento e exportação mensal (P28–P30/P32/P50).
5. **Integração transversal:** rotas e navegação com o responsável pelo shell; composição dos indicadores financeiros da Agenda com a Frente C; QA global da Frente B.

### 15.4 Pendências de contrato e alinhamento antes da implementação

- **B-DEC-01 - Decis?o confirmada (hist?rico + estado atual):** P28 exige total recebido pela data efetiva de recebimento e situa??o das cobran?as pelo m?s de vencimento. O contrato agregado `GET /api/v1/cobrancas/resumo?mes=YYYY-MM` j? est? dispon?vel no OpenAPI/main e ? consumido pelo frontend. O ?ndice composto permanece n?o criado e condicionado a evid?ncia de desempenho (`EXPLAIN`), n?o sendo pr?-requisito autom?tico para a integra??o frontend. Gate 2/valida??o real permanecem pendentes.
- **B-DEC-02 — Decisão confirmada:** P32 deve usar confirmação N3, com senha, conforme o contrato atual do OpenAPI (`POST /cobrancas/exportacao`). O OpenAPI está correto; o escopo/documentação de UX do Frontend deve ser alinhado para N3. Não remover a exigência de senha.
- G01/P21 inclui total recebido no mês e cobranças em atraso na prévia da Agenda. A Frente B fornece os dados do domínio Financeiro; a composição visual ocorre em B5, em coordenação com C e o responsável pelo shell. Esses indicadores continuam pertencendo ao Financeiro, não ao escopo de Analytics/C5.
- A `AppHomePage` é a estrutura preparatória entregue pela Frente A para a composição da experiência inicial; não é um dashboard independente nem divergência que reabra A. B5 completa a prévia financeira e coordena com C a composição G01/P21, preservando a Agenda como experiência inicial prevista no UX01.

### 15.5 Critério de conclusão da Frente B

- Todas as telas e fluxos ativos de Alunos/Financeiro mapeados e implementados, com dependências justificadas.
- Contratos respeitados, sem regra de negócio duplicada e sem endpoints inventados.
- Testes unitários/componentes por fatia e uma regressão E2E local abrangente da Frente B com mocks/fixtures.
- Responsividade a partir de 320 px, teclado, foco, semântica, mensagens acessíveis e evidências de contraste.
- Typecheck, lint, testes, build e E2E local documentados; CI verde no SHA da PR.
- Integração real com Backend explicitamente fora do Gate 1 e reservada ao Gate 2 de estabilização.

### 15.6 Estado da implementação e revisão de QA (27/11/2026)

- **SHAs publicados:** rodada anterior `0b89056fead86b1f1d22a1d6926baab1890ada81`; rodada corretiva `cdafa07d4397830c4adfd60a8a50f7eb5f316994`; investigação residual `03c4f1f75d7d4d89ae64ef578773d855041e1588`; sincronização documental revisada publicada em `e39c45232e33b90b2eef42afb2a22e76d4028368` (`origin/feature/frontend-frente-b`). O SHA de novas atualizações documentais deve ser consultado no histórico Git/HEAD da branch, não armazenado no conteúdo do próprio commit.
- **Implementa??o:** B1-B5 e P28 presentes na branch. P28 integrada ao contrato agregado `GET /api/v1/cobrancas/resumo?mes=YYYY-MM`. P28-01/P28-02 corrigidos (atualiza??o de resumo ap?s baixa/cancelamento bem-sucedido; preserva??o de dados em erro de atualiza??o).
- **Correções anteriores:** A→B (`46fe73a`, `b748c52`, `e69181b`), StrictMode/mountedRef (`5b818a2`), reforço de testes (`0b89056`), rodada corretiva (`cdafa07`).
- **Rodada corretiva publicada (`cdafa07`, baseline `0b89056`):** correção documental; `guards.test.tsx`/`App.test.tsx` com `cleanup()` e mock `/auth/me` fresco por chamada; `AgendaPage.test.tsx` primeiro teste com timeout direcionado 15000ms (sem alterar asserções).
- **Validação local (rodada `cdafa07`):** typecheck PASS; lint PASS (2 warnings preexistentes `LessonCreatePanel.tsx`, `ProfilePage.tsx`); `tests/alunos.test.tsx` 22 PASS; `tests/AgendaPage.test.tsx` 11 PASS; `tests/guards.test.tsx` 5 PASS; ambos juntos 16 PASS; repetições isoladas guards 3x5/5 e AgendaPage 3x11/11; `test:run` completa 25 arquivos/181 passed/1 failed (`guards.test.tsx` pending-acceptance renderizou `/app` Visão geral; rerun isolado 5/5 PASS); build PASS; E2E 22 PASS.
- **Correções pós-auditoria (local, sem push):** F-004 foco/retorno no encerramento de plano (`129d61a`); F-001 hardening Vitest/timeout Agenda (`a7e18c3`); F-002 consolidação PageResponse/cobrança/getApiErrorMessage com reexports (`e4103d2`); F-003 `useCobrancas` com `isLoading/isRefreshing` (`ed5a75c`); F-005 validação UUID filtro aluno (`dc650c9`); F-006 remoção jargão P28 na UI (`af97f4f`).
- **Rodada residual (27/11/2026):** captura íntegra com exit code. 5 execuções completas: 184/184 PASS, EXIT 0 em todas. F-004 revisado (sem defeito concreto); F-003 com cobertura focada `useCobrancas` (`f3f1730`).
- **F-001:** causa raiz não reproduzida; falha intermitente anterior permanece registrada. Não mascarar com retries/sleeps/skips/timeout global.
- **Gate 1 (frontend com mocks/fixtures):** NÃO aprovado nesta rodada corretiva até validação completa e revisão. CI remota anterior teve aprovação no SHA `0295cb2`; esta rodada corretiva exige nova validação/CI no novo SHA.
- **Gate 2 (integração real Backend):** NÃO iniciado/pendente. Sessão, CSRF, CORS, HTTPS e isolamento por professor ainda precisam de validação integrada.
- **P28:** implementada no frontend, integrada ao contrato agregado, testada com mocks/fixtures fiéis ao OpenAPI. P28-01/P28-02 corrigidos nesta rodada. Sem validação contra Backend real.
