# UI Restructuring — QA Remediation (rodada de estabilização)

## Estado da rodada

- Data: 2026-12-06
- Branch: `feature/ui-restructuring`
- SHA de referência (HEAD, sem novo commit nesta rodada): `9eec4dda70d172c33179ba79ff5dfc6441b18c58`
- SHA final: sem novo commit/push/merge/PR nesta rodada; alterações locais não commitadas
- Status geral: **aprovado no escopo automatizável** (typecheck, lint com guarda anti-mojibake, build, Vitest, Playwright mockado com auditoria axe e suíte backend completa verdes). Itens que dependem de ambiente real/humano (E2E real, leitor de tela real e revisão visual manual) permanecem **PENDENTES** com justificativa.

## Escopo e método

- Reconciliação de QA-01 a QA-11 com base no código real, não apenas em documentação.
- Correção de mojibake por **mapa de tokens/palavras curado**, sem substituição global cega, preservando `??` (nullish), `?.`, `?.()`, `?. [`, ternários ` ? : `, regex e query strings (`resumo?mes`, `alunos?page`, `email?token`, `senha?token`).
- Nenhum teste foi removido ou enfraquecido para obter verde. Asserções de E2E desatualizadas foram alinhadas ao comportamento atual **somente após comprovar** que o texto/label esperado não existia nem no HEAD (testes obsoletos, não regressões).

## Reconciliação QA-01..QA-11

| ID | Estado | Correção/evidência |
|---|---|---|
| QA-01 | **Concluído** | `frontend/src/pages/app/ModalidadesPage.tsx` reescrita: edição inline por item (sem `window.prompt`), formulário completo (nome, descrição, valor referência, frequência padrão, duração), validação, loading, bloqueio de duplo envio, cancelamento, preservação de dados em falha e atualização pós-sucesso. PATCH `application/merge-patch+json` com payload completo. Cobertura em `frontend/tests/modalidades-page.test.tsx` (**11 testes PASS**): edição de todos os campos, nome vazio, valor negativo, duração 0, limpar campos→`null`, 409, 5xx, 429, duplo envio, cancelar e criação via POST. |
| QA-02 | **Concluído** | Decisão mantida: `existsMensalCobradaNoPeriodo` **não filtra status**, pois `docs/specs/financeiro.md` exige que cobrança mensal cancelada conte como existente ("independentemente do status"), impedindo recriação/reemissão. Novos testes em `FinanceiroRegrasIntegrationTest`: bloqueio de nova contratação em período mensal já cobrado para CANCELADO/PAGO/PENDENTE e concorrência com 0 sucessos/2 conflitos. Classe: **22 testes PASS**. |
| QA-03 | **Concluído** | 26 arquivos-fonte corrigidos (`frontend/src` + `backend/src/main/java`, 210 linhas) via mapa curado. Criada guarda `frontend/scripts/check-mojibake.mjs` (varre `frontend/src` e `backend/src/main/java`, calibrada sem falsos positivos) integrada ao `npm run lint` e ao script `check:mojibake`. Guarda retorna OK. |
| QA-04 | **Concluído (documental)** | `docs/development/UI-RESTRUCTURING-PLAN.md` reconciliado (status e seção de estabilização) e SPECs `agenda.md`, `financeiro.md`, `pagina-publica.md` com status atualizado para o estado validado na branch. `aluno.md` já estava aderente. |
| QA-05 | **Parcial (automatizável concluído; leitor de tela real pendente)** | **axe-core automatizado:** `@axe-core/playwright@4.14.1` (devDependency autorizada) + `frontend/e2e/a11y.spec.ts` auditando **11 rotas × 2 temas** (claro/escuro) com as tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`: **22/22 PASS, zero violações**. Cobertura adicional automatizada: navegação por teclado, foco, trap de foco, Escape, transição mobile↔desktop e ausência de overflow horizontal em 320/390/768/1280/1440 px (`e2e/admin-layout.spec.ts`, `e2e/r1-corrections.spec.ts`); landmarks `<main id="conteudo-principal">` e skip link em `AdminLayout`, `AppLayout`, `AuthLayout`, `PublicLayout`; `prefers-reduced-motion` respeitado; mensagens de estado com `role="status"`/`aria-live`; **proxy de leitor de tela** no próprio `a11y.spec.ts` (por rota/tema: exatamente um `<main id="conteudo-principal">`, exatamente um `h1`, `<main>` não vazio e com conteúdo textual > 20 caracteres). Contraste WCAG calculado para tokens claro/escuro: **todos os pares ≥ 4,5:1** (texto normal) e `border-strong` ≥ 4,9:1. **Pendente:** teste manual com NVDA/VoiceOver reais (exige ambiente com SO/leitor e inspeção humana; automação não substitui). |
| QA-06 | **Concluído** | `frontend/src/features/agenda/AgendaPage.tsx`: calendário passou a usar `DEFAULT_SORT` fixo (`inicioEm,asc`), desacoplado da ordenação da lista. Regressão em `frontend/tests/AgendaPage.qa06.test.tsx` (PASS). |
| QA-07 | **Concluído** | `npm run typecheck` OK; `npm run lint` OK (ESLint + guarda anti-mojibake); `npm run build` OK (warning pré-existente de chunk > 500 kB); `npm run test:run` = **38 arquivos, 342 testes, 0 falhas**. |
| QA-08 | **Concluído** | Suíte backend completa com Testcontainers/PostgreSQL: `cd backend; .\mvnw.cmd -o test` ⇒ **BUILD SUCCESS, Tests run: 540, Failures: 0, Errors: 0, Skipped: 0**. |
| QA-09 | **Parcial (mock concluído; real pendente)** | Playwright mockado (`npm run test:e2e`): **50 testes PASS** = 28 de fluxos A–F (auth, aceite legal, sessão expirada, perfil, alunos, financeiro, página pública, encerramento de conta, 404 e navegação) + 22 de acessibilidade (axe). **Pendente:** `npm run test:e2e:real` exige frontend `dev` + backend + PostgreSQL isolados e credenciais; não executado neste ambiente. |
| QA-10 | **Parcial (automatizável concluído; manual pendente)** | Cobertura automatizada de responsividade/overflow (5 breakpoints em rotas-chave), contraste de tokens e agora análise axe de estrutura/contraste real renderizada nos dois temas. **Pendente:** revisão visual manual completa contra HTML/Pen.dev em todas as áreas e temas claro/escuro; requer inspeção humana. |
| QA-11 | **Concluído (revisão de código)** | Revisão crítica de `ModalidadesPage`, `AgendaPage`, `AppHomePage` e regra financeira QA-02. Achados corrigidos nesta rodada estão na seção "Achados reais da auditoria axe". Melhoria anterior mantida: nome acessível (`aria-label="Nova modalidade"`) no formulário de criação. |

## Achados reais da auditoria axe (corrigidos)

A auditoria axe + inspeção das páginas revelou três defeitos reais no frontend da branch (todos corrigidos e cobertos):

1. **Crash da página Início por contrato divergente.** `frontend/src/pages/app/AppHomePage.tsx` lia `financeiro.distribuicao.emAtraso`, mas o contrato (`docs/api/openapi.yaml`, `/cobrancas/resumo`) define `distribuicaoVencimento`. Assim que o resumo resolvia, a página quebrava com `Cannot read properties of undefined (reading 'emAtraso')` e caía no `ErrorBoundary` do React Router. Corrigido para `distribuicaoVencimento`; regressão em `frontend/tests/AppHomePage.test.tsx` (verifica o valor renderizado a partir de `distribuicaoVencimento` e ausência de tela de erro).
2. **Escapes Unicode literais na UI.** O mesmo arquivo continha 63 sequências `\uXXXX` dentro de texto/atributos JSX (`title="Início"`, `"Cobranças em atraso"`, `aria-label`, etc.), renderizadas literalmente ao usuário (por exemplo `Publica\u00e7\u00e3o`). Convertidas para os caracteres UTF-8 corretos; a guarda anti-mojibake e os testes de texto agora cobrem o conteúdo.
3. **Região rolável sem acesso por teclado.** A tabela semanal da Agenda (`.table-wrap`, `min-w-[920px]`) ultrapassava a largura da viewport e disparava `scrollable-region-focusable [serious]`. Criado `frontend/src/components/ui/ScrollableRegion.tsx`: aplica `role="region"`, `aria-label` e `tabIndex={0}` **somente quando há conteúdo excedente** (observado por `MutationObserver` + `resize`), e aplicado em `Table`, `WeekView` e nas tabelas de `PrivacyPolicyPage`, sem adicionar paradas de tabulação desnecessárias.

## Testes E2E obsoletos alinhados (não são regressões)

Cinco asserções do Playwright mockado estavam desatualizadas em relação à UX vigente. Foi comprovado que o texto/label esperado **não existia no HEAD** (apenas no teste), caracterizando teste obsoleto — não regressão desta rodada:

- `e2e/alunos.spec.ts`: fluxo pós-cadastro usa "Ir para a ficha" e a tela de sucesso não tem botão "Editar"; sucesso exibido é "O cadastro foi salvo com sucesso.".
- `e2e/financeiro.spec.ts`: `aria-label` das ações é `Baixar/Cancelar cobrança de <aluno>` (não por ID).
- `e2e/frente-a.spec.ts` (prévia): título atual "Prévia da página pública" e texto "não publica nada automaticamente"; fixture de modalidade alinhada ao contrato atual (`valorReferencia`, `formatosPublicos`).
- `e2e/frente-a.spec.ts` (encerramento): a UX exige confirmação explícita final (P46/F12), exibindo "Conta encerrada" + botão "Ir para a tela inicial", em vez de redirecionar automaticamente.

Após o alinhamento: **50/50 testes E2E mockados PASS** (28 de fluxo + 22 de acessibilidade).

## Observações menores (QA-11)

- `formatValor`/`formatFrequencia` em `ModalidadesPage` montam a linha de resumo com separadores ` • `; não há bullet órfão quando o valor é nulo.
- A desativação usa `window.confirm` (confirmação destrutiva), distinta da edição, que é inline (QA-01).
- Regra de período mensal já cobrado é validada no backend e reforçada por teste de concorrência; o frontend não duplica a regra (apenas apresenta o 409).

## Validações executadas nesta rodada

| Verificação | Resultado | Evidência |
|---|---|---|
| Typecheck (frontend) | PASS | `npm run typecheck` (exit 0) |
| Lint + guarda anti-mojibake | PASS | `npm run lint` (exit 0) e `node scripts/check-mojibake.mjs` OK |
| Build (frontend) | PASS com warning pré-existente | `npm run build` (exit 0; chunk > 500 kB) |
| Vitest frontend completo | PASS | 38 arquivos, 342 testes, 0 falhas |
| Playwright mockado (fluxos) | PASS | 28 testes |
| axe-core (11 rotas × 2 temas) | PASS | 22 testes, zero violações (wcag2a/2aa/21a/21aa) |
| Backend completo (Testcontainers/PostgreSQL) | PASS | 540 testes, 0 falhas, 0 erros, BUILD SUCCESS |
| Contraste WCAG (tokens claro/escuro) | PASS | todos os pares ≥ 4,5:1 |
| E2E real | PENDENTE | requer stack frontend+backend+PostgreSQL isolado |
| Leitor de tela real (NVDA/VoiceOver) | PENDENTE | requer SO com leitor e inspeção humana; proxy automatizado aprovado |
| Revisão visual manual vs Pen.dev/HTML | PENDENTE | requer inspeção humana |

## Pendências e limitações

1. **QA-05 (manual):** executar roteiro com NVDA (Windows) e/ou VoiceOver (macOS) nas 11 rotas auditadas, em claro/escuro, validando leitura de landmarks, ordem de foco, anúncio de estados e nomes acessíveis. O proxy automatizado (árvore semântica no Playwright) não substitui essa etapa.
2. **QA-09 (real):** subir stack isolado (frontend `dev`, backend e PostgreSQL) e executar `npm run test:e2e:real`.
3. **QA-10 (visual):** revisão visual humana de todas as áreas em claro/escuro e 320–1440 px contra as referências.
4. **Dependência adicionada:** `@axe-core/playwright@4.14.1` como `devDependency` (justificativa: auditoria de acessibilidade automatizada solicitada em QA-05; não vai ao bundle de produção). `npm audit` segue com 2 vulnerabilidades dev transitivas pré-existentes (`cross-spawn` crítico, `minimatch` baixo), não introduzidas por esta dependência; correção não aplicada sem decisão.
5. **Git:** nenhum commit, push, PR ou merge foi realizado; a publicação exige autorização explícita.

## Arquivos alterados nesta rodada (não commitados)

- `frontend/src/pages/app/ModalidadesPage.tsx` (QA-01, QA-03, QA-11)
- `frontend/src/features/agenda/AgendaPage.tsx` (QA-06)
- `frontend/src/pages/app/AppHomePage.tsx` (QA-03, QA-11; correção de `distribuicaoVencimento` e de escapes Unicode)
- `frontend/src/components/ui/ScrollableRegion.tsx`, `frontend/src/components/ui/Table.tsx`, `frontend/src/components/ui/index.ts`, `frontend/src/features/agenda/components/WeekView.tsx`, `frontend/src/pages/legal/PrivacyPolicyPage.tsx` (QA-05, acessibilidade de região rolável)
- `frontend/src/features/agenda/components/*`, `frontend/src/features/alunos/**`, `frontend/src/pages/account/AccountPage.tsx`, `frontend/src/pages/public-page/publicPageDraft.ts` (QA-03)
- `backend/src/main/java/**` (26 arquivos de mensagens/DTOs/comentários; QA-03)
- `backend/src/test/java/br/com/compasso/financeiro/FinanceiroRegrasIntegrationTest.java` (QA-02)
- `frontend/tests/modalidades-page.test.tsx`, `frontend/tests/AgendaPage.qa06.test.tsx`, `frontend/tests/AppHomePage.test.tsx` (QA-01/QA-06/QA-11)
- `frontend/e2e/a11y.spec.ts`, `frontend/package.json`, `frontend/package-lock.json` (QA-05, axe)
- `frontend/scripts/check-mojibake.mjs`, `frontend/package.json` (QA-03)
- `frontend/e2e/alunos.spec.ts`, `frontend/e2e/financeiro.spec.ts`, `frontend/e2e/frente-a.spec.ts` (alinhamento de testes obsoletos; QA-09)
- `docs/development/UI-RESTRUCTURING-PLAN.md`, `docs/specs/agenda.md`, `docs/specs/financeiro.md`, `docs/specs/pagina-publica.md` (QA-04)
- `docs/development/UI-RESTRUCTURING-QA-REMEDIATION.md` (este registro)

## Itens não rastreados preservados

- `.playwright-mcp/`
- `Elementos da implementação.zip`
- `docs/homologacao/`
- `frontend/e2e-real/`
- `frontend/playwright.real.config.ts`
- `screenshots/`
- `.idea/`
