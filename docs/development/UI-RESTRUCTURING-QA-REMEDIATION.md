# UI Restructuring — QA Remediation (rodada de estabilização)

## Estado da rodada

- Data: 2026-12-06 (rodada 1), 2026-12-07 (rodadas 2, 3, 4 e 5)
- Branch: `feature/ui-restructuring`
- SHA de referência da rodada 5: `d51ddeaf9c030e5a255c7ddaaef49312e1686917` (HEAD confirmado; upstream sincronizado)
- SHA final da rodada 5: `3d683bd` (commit local de código/testes/contrato, não publicado); este registro documental é commitado em seguida, também local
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
| QA-05 | **Parcial (automatizável concluído; leitor de tela real pendente)** | **axe-core automatizado:** `@axe-core/playwright@4.14.1` (devDependency autorizada) + `frontend/e2e/a11y.spec.ts` auditando **11 rotas × 2 temas** (claro/escuro) e **5 estados interativos reais** (erros de validação no login, painel de criação da agenda, modais de baixa/cancelamento do financeiro, menu mobile e carregamento/conclusão da verificação de e-mail) com as tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`: **27/27 PASS, zero violações**. Cobertura adicional automatizada: navegação por teclado, foco, trap de foco, Escape, transição mobile↔desktop e ausência de overflow horizontal em 320/390/768/1280/1440 px (`e2e/admin-layout.spec.ts`, `e2e/r1-corrections.spec.ts`); landmarks `<main id="conteudo-principal">` e skip link em `AdminLayout`, `AppLayout`, `AuthLayout`, `PublicLayout`; `prefers-reduced-motion` respeitado; mensagens de estado com `role="status"`/`aria-live`; **proxy de leitor de tela** no próprio `a11y.spec.ts` (por rota/tema: exatamente um `<main id="conteudo-principal">`, exatamente um `h1`, `<main>` não vazio e com conteúdo textual > 20 caracteres). Contraste WCAG calculado para tokens claro/escuro: **todos os pares ≥ 4,5:1** (texto normal) e `border-strong` ≥ 4,9:1. Foco após fechar modais do financeiro e painel da agenda verificado e restaurado ao gatilho. **Pendente:** teste manual com NVDA/VoiceOver reais (exige ambiente com SO/leitor e inspeção humana; automação não substitui). |
| QA-06 | **Concluído** | `frontend/src/features/agenda/AgendaPage.tsx`: calendário passou a usar `DEFAULT_SORT` fixo (`inicioEm,asc`), desacoplado da ordenação da lista. Regressão em `frontend/tests/AgendaPage.qa06.test.tsx` (PASS). |
| QA-07 | **Concluído** | `npm run typecheck` OK; `npm run lint` OK (ESLint + guarda anti-mojibake); `npm run build` OK (warning pré-existente de chunk > 500 kB); `npm run test:run` = **38 arquivos, 351 testes, 0 falhas**. |
| QA-08 | **Concluído** | Suíte backend completa com Testcontainers/PostgreSQL: `cd backend; .\mvnw.cmd -o test` ⇒ **BUILD SUCCESS, Tests run: 540, Failures: 0, Errors: 0, Skipped: 0**. |
| QA-09 | **Parcial (mock concluído; real pendente)** | Playwright mockado (`npm run test:e2e`): **55 testes PASS** = 28 de fluxos A–F (auth, aceite legal, sessão expirada, perfil, alunos, financeiro, página pública, encerramento de conta, 404 e navegação) + 27 de acessibilidade (axe: 22 de rotas/temas + 5 de estados interativos). **Pendente:** `npm run test:e2e:real` exige frontend `dev` + backend + PostgreSQL isolados e credenciais; não executado neste ambiente. |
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

Após o alinhamento: **55/55 testes E2E mockados PASS** (28 de fluxo + 27 de acessibilidade).

## Observações menores (QA-11)

- `formatValor`/`formatFrequencia` em `ModalidadesPage` montam a linha de resumo com separadores ` • `; não há bullet órfão quando o valor é nulo.
- A desativação usa `window.confirm` (confirmação destrutiva), distinta da edição, que é inline (QA-01).
- Regra de período mensal já cobrado é validada no backend e reforçada por teste de concorrência; o frontend não duplica a regra (apenas apresenta o 409).

## Rodada corretiva final (2026-12-07) — segunda revisão independente

**Base da revisão:** `8d45992706a51b4dcd703d666f42d37d6c3579fa`. Sem merge, PR, push ou encerramento de branch.

### Achados, causa raiz e correções

| ID | Achado | Causa raiz | Correção | Testes associados |
|---|---|---|---|---|
| QA-FIX-01 A | Onboarding consultava `GET /aulas` com `inicio=YYYY-MM-DD&fim=YYYY-MM-DD`; o backend recebe `OffsetDateTime`, podendo responder 400 e impedir o reconhecimento de aulas. | Parâmetros montados à mão no frontend, desalinhados do contrato `date-time`. | Novo `GET /aulas/existencia` → `{ "existe": boolean }`; onboarding passou a consumi-lo. `GET /aulas` permanece com `inicio`/`fim` obrigatórios em `date-time`. | `AgendaExistenciaApiTest` e `AppHomePage.test.tsx` |
| QA-FIX-01 B | Consulta limitada à semana corrente: aula passada ou futura fazia o onboarding regredir para "primeira aula pendente". | Janela arbitrária usada como proxy de "já cadastrou aulas". | Verificação sem janela de datas, por existência booleana escopada ao professor. | Aula em semana anterior, aula futura e aula cancelada em `AgendaExistenciaApiTest` |
| QA-FIX-01 C | Falha HTTP de `/aulas` era indistinguível de ausência de aulas na UI. | Estado de erro compartilhava o mesmo valor padrão de contagem. | Estado `error` separado de `existe: false`; descrição e status do passo permanecem explícitos. | `não confunde falha HTTP com ausência de aulas` em `AppHomePage.test.tsx` |
| QA-FIX-02 | SPECs e plano ainda descreviam V1–V7 como modelo atual e PRs 4/6/9 como pendentes, apesar da V8/V9 implementada. | Textos de planejamento não reconciliados após a implementação. | Revisão integral de `financeiro.md`, `agenda.md`, `pagina-publica.md`, `aluno.md` e seção 14.8 do plano contra migrations, DTOs, serviços e OpenAPI; histórico preservado e rotulado como legado. | Suíte backend completa (migrations/constraints) |
| QA-FIX-03 | Cobertura axe limitada a estados iniciais; foco não retornava ao gatilho após fechar modais do Financeiro. | Ausência de restauração de foco nos modais de baixa/cancelamento. | `a11y.spec.ts` ampliado para 5 estados interativos; `FinanceiroPage` restaura o foco ao gatilho ao fechar/concluir. | `a11y.spec.ts` (27 testes) |
| QA-FIX-04 A | `PATCH /aulas/{aulaId}` aceitava `modalidadeId`, contradizendo o contrato de imutabilidade. | Campo legado de `AulaPatchRequest` ainda validado no serviço. | Campo rejeitado com 400 (`VALIDATION_ERROR`); modalidade sempre derivada da aula/contratação. | `AgendaApiTest.modalidadeNaoPodeSerAlteradaPorPatch` |
| QA-FIX-04 B | `AulaCreateRequest` mantinha `modalidadeId` legado, embora o OpenAPI declare `additionalProperties: false`. | Transição V8 inacabada no DTO. | Campo removido; o JSON só aceita o contrato documentado. | `AgendaApiTest` (suíte completa) |

### Justificativa do endpoint `GET /aulas/existencia`

- `GET /aulas` exige `inicio`/`fim` e devolve aulas com dados; usar uma janela ampla (ex.: 1900–2100) seria uma janela arbitrária e carregaria conteúdo desnecessário.
- Não havia endpoint que respondesse "existe alguma aula cadastrada" sem filtro. Um endpoint de contagem exporia um número que o onboarding não usa e que mudaria de significado conforme filtros futuros; um booleano é o mínimo necessário.
- A consulta é escopada pelo professor da sessão (`existsByProfessorId`), não aceita filtros e não retorna dados das aulas. Teste de isolamento comprova que aulas de outro professor não afetam o resultado.
- Considera qualquer status, inclusive cancelada, porque o passo do onboarding indica que o professor já cadastrou aulas; uma aula cancelada não deve fazer o passo regredir.

### Divergência de contrato documentada na rodada 2 (resolvida na rodada 3)

- O schema `Aula` do OpenAPI exigia `planoId` e `modalidadeNome`, mas `AulaResponse` não os retornava. Corrigido na rodada 3 (ver "Rodada final de contrato", QA-FINAL-01), com testes de criação, listagem, detalhe, edição, renomeação/desativação da modalidade e anonimização.

### Arquivos alterados

- Backend: `AgendaController.java`, `AgendaService.java`, `AulaRepository.java`, `AulaCreateRequest.java`, novo `AulaExistenciaResponse.java`; testes `AgendaExistenciaApiTest.java` (novo) e `AgendaApiTest.java`.
- Frontend: `AppHomePage.tsx`, `FinanceiroPage.tsx`, `a11y.spec.ts`, `AppHomePage.test.tsx`.
- Contrato: `docs/api/openapi.yaml` (`/aulas/existencia`, schema `AulaExistencia`) e `docs/api/README.md`.
- Especificações/planos: `docs/specs/financeiro.md`, `agenda.md`, `pagina-publica.md`, `aluno.md`, `docs/development/UI-RESTRUCTURING-PLAN.md` e este relatório.

### Duas passagens de revisão independente

- **Passagem 1 (correção funcional):** revisão do diff de `AppHomePage`/`FinanceiroPage`/`AgendaService`; casos-limite cobertos: falha HTTP ≠ ausência, aula cancelada, aula fora da semana, isolamento entre professores, foco após fechar modal/painel, recarga da página. O teste de foco do modal falhou antes da correção e passou depois, comprovando que o teste detecta o defeito.
- **Passagem 2 (consistência e qualidade):** conferência de OpenAPI (YAML válido, 45 paths, schema novo presente), DTOs (`AulaExistenciaResponse`), SPECs contra V8/V9, migrations e serviços. Achados: `AulaCreateRequest.modalidadeId` legado (corrigido), `AulaPatch.modalidadeId` aceito (corrigido) e `AulaResponse` divergente do schema `Aula` (documentado como pendência). `npm audit` mantém 2 vulnerabilidades dev transitivas pré-existentes, sem relação com as mudanças.

## Rodada final de contrato (2026-12-07) — QA-FINAL-01/02/03

**Base:** `2e07384c6ab979cdcfb5befede32e91bfb72048c`. Branch `feature/ui-restructuring`. Sem push, PR ou merge.

### QA-FINAL-01 — `AulaResponse` alinhado ao schema `Aula`

- **Problema:** o schema `Aula` do OpenAPI exigia `planoId` e `modalidadeNome`, mas `AulaResponse` retornava apenas `id`, `alunoId`, `modalidadeId`, `inicioEm`, `fimEm`, `status` e `observacoes`.
- **Investigação:** a entidade `Aula` armazena `planoId` e `modalidadeId` (ambos `NOT NULL`); o nome da modalidade não é persistido na aula. A origem correta do nome é `modalidade_aula.nome` via `modalidade_id`, com a FK composta do V8 garantindo coerência plano–aluno–professor–modalidade. O Financeiro já adota o mesmo critério para `Cobranca.modalidadeNome`: nome vigente do catálogo, não snapshot histórico, preservado após anonimização.
- **Solução:** `AulaResponse` recebeu `planoId` e `modalidadeNome`; `AulaResponseMapper` resolve todos os nomes de uma página com **uma única consulta** (`findAllById` em lote via `ModalidadeAulaService.nomesPorIds`), sem N+1 e sem consulta para página vazia. Fallback defensivo `"Modalidade"` (mesmo padrão do Financeiro) quando o id não resolve; com a FK do V8 isso não ocorre em dados íntegros.
- **Mapeamentos revisados:** `AgendaController` (listar, detalhe, PATCH, remarcação, status), `AlunoAulasController` (histórico) e `AgendaService.criar` (resultado da criação). Nenhum `AulaResponse::de` isolado restou.
- **Frontend:** `AulaApi.planoId` e `AulaApi.modalidadeNome` passaram a obrigatórios; fixtures de testes tipadas atualizadas.
- **Testes:** `AgendaApiTest.respostasDeAulaIncluemPlanoEModalidadeDerivada` (criação, listagem, detalhe e PATCH); `nomeDaModalidadeAcompanhaCatalogoEPermaneceAposDesativacao` (renomeação reflete no nome, desativação não apaga histórico); asserção em `AlunoAnonimizacaoTransversalIntegrationTest` (após anonimização, `planoId`/`modalidadeId`/`modalidadeNome` permanecem e `observacoes` some).

### QA-FINAL-02 — Contagens reais

- A divergência 540 × 548 tem causa conhecida: 540 era o total da rodada 1; a rodada 2 adicionou 8 testes (7 de `AgendaExistenciaApiTest` + 1 de `AgendaApiTest`), totalizando 548. Esta rodada adicionou 2 testes de contrato → **550**.
- Todos os números da tabela abaixo vêm de execuções desta rodada, não de relatórios anteriores.

### QA-FINAL-03 — Revisão de regressão

- **Passagem A (funcionalidade e contrato):** criação, listagem, detalhe, Merge Patch, imutabilidade de modalidade, vínculo por `planoId`, isolamento por professor, anonimização, serialização e tipos do frontend revisados; cobertos pelos testes citados. OpenAPI validado (YAML, 45 paths; `Aula` e `AulaCreate` conferem campo a campo com os DTOs).
- **Passagem B (regressão e consistência):** nenhuma consulta N+1 introduzida; `modalidadeNome` nunca é nulo; todos os pontos de mapeamento usam o mapper; nenhuma alteração fora da Agenda/frontend de tipos/documentação. Achado residual menor documentado: `fim_em` é anulável no banco e o DTO tem ramo defensivo para nulo, enquanto o OpenAPI o declara obrigatório e não anulável; os dados atuais sempre têm valor (a criação/edição o exige), então não foi alterado nesta rodada.

## Rodada 4 (2026-12-07) — auditoria final de contrato

**Base informada na revisão:** `2e07384c6ab979cdcfb5befede32e91bfb72048c`. **HEAD real no início:** `5301152`, dois commits depois. Investigação: os commits posteriores são exatamente a correção de `AulaResponse` (`57b9c6c`) e seu registro documental (`5301152`); portanto o item já estava resolvido e nenhum código de produção precisou ser alterado nesta rodada. Branch `feature/ui-restructuring`, upstream sincronizado (0/0), 144 commits à frente de `origin/main`, working tree limpa exceto untracked preservados.

### QA-FINAL-01 — `AulaResponse` × OpenAPI (verificado)

- `AulaResponse` tem exatamente 9 componentes (`id`, `alunoId`, `planoId`, `modalidadeId`, `modalidadeNome`, `inicioEm`, `fimEm`, `status`, `observacoes`); o schema `Aula` do OpenAPI lista os mesmos 9, com 8 obrigatórios e `observacoes` opcional e anulável.
- `AulaCreateRequest` (6 componentes) coincide com `AulaCreate`; `AulaApi` (TS) marca `planoId` e `modalidadeNome` como obrigatórios.
- Cobertura adicionada nesta rodada: `AulaResponseMapperTest` (**3 testes**: uma única consulta por página com ids distintos, fallback `"Modalidade"` quando o nome não resolve e página vazia sem ids) e asserções de `planoId`/`modalidadeNome` no histórico de aulas (`AlunoInativacaoIntegrationTest`).
- **Reavaliação obrigatória de `Aula.fimEm`:** permanece **não resolvida estruturalmente**. `fim_em` é anulável no banco (V1), o DTO tem ramo defensivo para nulo e o OpenAPI o declara obrigatório e não anulável. A obrigatoriedade é garantida apenas pelas validações de escrita (criação, edição e remarcação) e pelo truncamento da V8; uma resposta histórica nula só seria possível por escrita direta no banco. Recomendação mínima para decisão futura: nova migration `ALTER TABLE aula ALTER COLUMN fim_em SET NOT NULL` (após análise de impacto) **ou** declarar `fimEm` anulável no OpenAPI. Não alterado nesta rodada por ser mudança estrutural fora do escopo aprovado.
- Divergência adicional registrada (não corrigida): `POST /professor/modalidades` documenta o header `Location` no 201, mas o controller não o envia (o 201 e o corpo estão corretos).

### QA-FINAL-02 — Contagens reais

- Divergência 540 × 548 explicada: 540 era o total da rodada 1; a rodada 2 adicionou 8 testes (7 de `AgendaExistenciaApiTest` + 1 de `AgendaApiTest`) = 548; a rodada 3 adicionou 2 = 550; esta rodada adicionou 3 de `AulaResponseMapperTest` = **553**.
- Todos os números abaixo vêm de execuções desta rodada.

### QA-FINAL-03 — Revisão de regressão

- **Passagem A (funcionalidade e contrato):** criação, listagem, detalhe, Merge Patch, imutabilidade de modalidade, vínculo por `planoId`, isolamento por professor, anonimização, serialização e compatibilidade com o frontend revisados; `AulaResponseMapper` é o único ponto de montagem.
- **Passagem B (regressão e consistência):** nomes resolvidos em lote (sem N+1), `modalidadeNome` nunca nulo, mapeamentos completos nos dois controllers e na criação. Consumidores do frontend confrontados com o contrato: encontrados fora do escopo desta correção `GET /professor/pagina-publica` chamado por `AppHomePage` (rota inexistente no backend) e `PlanoCreateApi`/`PlanoPatchApi` desatualizados em relação ao V8 (`periodicidade` em vez de `frequenciaCobranca`, sem `modalidadeId`/`duracaoMinutos`). Ambos são pré-existentes, não foram alterados aqui e devem ser tratados em tarefa própria.

## Rodada 5 (2026-12-07) — correção das divergências de integração

**Base:** `d51ddeaf9c030e5a255c7ddaaef49312e1686917` (branch `feature/ui-restructuring`, upstream sincronizado, 146 commits à frente de `origin/main`, untracked preservados). A referência histórica de "dois commits locais não publicados" foi superada: ambos já estão na origin.

### INT-01 — endpoint da página pública

- **Situação inicial confirmada:** `AppHomePage.tsx` chamava `GET /professor/pagina-publica`; nenhum controller mapeia essa rota (`ProfessorController` só tem `GET`/`PATCH /professor`).
- **Causa raiz:** chamada criada contra um desenho anterior; o tipo de resposta era uma interface mínima duplicada no próprio arquivo.
- **Decisão:** usar `GET /publico/perfil` (`PerfilPublicoController`), autenticado, que retorna o `PublicProfileResponse` completo. Sem sessão → 401 (redireciona ao login); aceite legal pendente → 403; perfil ausente é invariante de integridade (erro interno). O tipo compartilhado `PublicProfile` passou a ser usado em vez da interface local.
- **Comportamento final:** perfil publicado → "Publicada" e slug; não publicado → "Não publicada"; erro HTTP → mensagem de erro; sem sessão → login e nenhuma chamada a `/publico/perfil`.

### INT-02 — contratos de criação e atualização de planos

- **Situação inicial confirmada:** `PlanoCreateApi`/`PlanoPatchApi` usavam `periodicidade` e não tinham `modalidadeId` nem `duracaoMinutos`; `PlanoApi` misturava campos legados (`periodicidade`, `modalidadeNome`) e omitia `alunoId`; o formulário não pedia modalidade nem duração; a exibição lia `periodicidade`, inexistente na resposta V8.
- **Contrato esperado:** `PlanoResponse` (11 campos) e `PlanoCreateRequest`/`PlanoPatchRequest` do V8; defaults da modalidade são sugestões editáveis antes da confirmação.
- **Decisão:** alinhar tipos, serviços, formulário e exibição ao V8. Modalidade é obrigatória na criação e imutável na edição (o backend não aceita `modalidadeId` no PATCH). Selecionar a modalidade preenche duração e frequência (e valor apenas se vazio). O schema `Plano` do OpenAPI foi corrigido para o DTO real: `allOf` inválido (com `additionalProperties: false` no base) removido e `alunoId` incluído.
- **Payload final:** criação `{ modalidadeId, frequenciaCobranca, valor, duracaoMinutos, inicioEm, diaVencimento, prazoVencimentoDias }`; edição sem `modalidadeId`.
- **Arquivos:** `features/alunos/types/api.ts`, `types/modalidade.ts` (novo), `features/alunos/services/alunosApi.ts`, `AlunoPlanosSection.tsx`, `LessonCreatePanel.tsx`, `ModalidadesPage.tsx` (tipo compartilhado), `docs/api/openapi.yaml` e testes.

### INT-03 — `Aula.fimEm`

- **Investigação:** a V1 cria `fim_em TIMESTAMPTZ` anulável com `CHECK (fim_em IS NULL OR fim_em > inicio_em)`; nenhuma migration posterior altera a coluna; a entidade não declara `nullable = false`; o DTO tem ramo defensivo para nulo; o OpenAPI exige `fimEm` não nulo; o tipo TS exige `string`. Todos os fluxos de escrita (criação, edição e remarcação) validam `fimEm`, a V8 truncou os dados de negócio e nenhum teste persiste nulo.
- **Conclusão:** o domínio exige `fimEm` (toda aula tem início e fim). A alternativa B (contrato anulável) representaria mal o domínio. A alternativa A exige migration estrutural `ALTER TABLE aula ALTER COLUMN fim_em SET NOT NULL` e análise de dados dos ambientes; **não executada sem aprovação**.
- **Ação nesta rodada:** teste de contrato `criacaoSemFimEmRetorna400`; pendência de decisão registrada.

### INT-04 — `Location` na criação de modalidade

- **Situação inicial confirmada:** o OpenAPI documentava `Location` no 201 e o controller não o enviava; não existe operação `GET` de detalhe da modalidade.
- **Decisão:** implementar o header com a URI canônica do item (`/api/v1/professor/modalidades/{id}`), endereçável por `PATCH`/`DELETE`. O teste valida o header e executa o `PATCH` pela URI retornada. A ausência de `GET` de detalhe permanece característica do contrato atual (listagem + operações por id).

### Adendo F-02 (2026-12-07) — composição do schema `Plano`

- **Estado no HEAD `6b7aaa1`:** o schema `Plano` já é independente (solução 1), com as 11 propriedades de `PlanoResponse` (incluindo `alunoId`) e `additionalProperties: false`; o `allOf` inválido foi removido na rodada 5.
- **Alternativa 2 avaliada (`allOf` + `unevaluatedProperties: false`):** não corrige a validação sozinha, porque o `additionalProperties: false` interno de `PlanoCreate` continua rejeitando `id`, `alunoId`, `status` e `encerradoEm` na avaliação daquele subschema. Exigiria remover a restrição de `PlanoCreate` (enfraquecendo o request) ou criar um schema base compartilhado com `unevaluatedProperties` nos dois usos. Sem validador JSON Schema 2020-12 no ambiente, essa reestruturação não pôde ser verificada e não foi adotada.
- **Validação possível no ambiente:** `ajv@6.15` (transitivo, draft-07) aplicado ao schema standalone: resposta real válida; `campoDesconhecido` rejeitado por `additionalProperties`; ausência de `alunoId` rejeitada por `required`. Limitação: não é um validador OpenAPI 3.1/2020-12.
- **Teste de contrato atualizado:** `FinanceiroApiTest.planoMensalRetorna201ComCamposDoContrato` verifica o conjunto exato de campos do `POST /alunos/{alunoId}/planos` e do `GET /planos/{planoId}`, além de `alunoId`, `modalidadeId` e `duracaoMinutos`.
- **DTOs e comportamento do backend:** não alterados. **Tipos TS:** `PlanoApi` tem exatamente os 11 campos do schema.

### Correção F-05 (2026-12-07) — `Aula.fimEm` não nulo

- **Diagnóstico:** `aula.fim_em TIMESTAMPTZ` era anulável desde a V1 (o `CHECK` permitia `NULL`); nenhuma migration posterior alterou a coluna; a entidade não declarava `nullable = false`; `AulaResponse` mapeava nulo; OpenAPI e TypeScript já exigiam string não nula. Todas as rotinas de escrita (criação, edição e remarcação) validam início e fim, e nenhum código de produção insere nulo. **Sem acesso ao banco de desenvolvimento real** (credenciais protegidas): a consulta `SELECT COUNT(*) FROM aula WHERE fim_em IS NULL` não foi executada; em banco de teste (Testcontainers) o schema é recriado pelas migrations e não há nulos.
- **Decisão:** nova migration `V10__enforce_aula_fim_em_not_null.sql` com `ALTER TABLE aula ALTER COLUMN fim_em SET NOT NULL`. Sem bloco `DO` de verificação: o PostgreSQL valida a tabela e aborta a migration inteira de forma atômica, sem alterar dados, com a mensagem `column "fim_em" contains null values`. Nenhum dado foi preenchido, apagado ou transformado.
- **Backend:** `Aula.fimEm` com `@Column(nullable = false)`; `AulaResponse` deixou de tratar `fimEm` nulo (`inicioEm` foi mantido, por estar fora do escopo).
- **OpenAPI e frontend:** nenhuma alteração necessária. O schema `Aula` já tinha `fimEm` obrigatório, `date-time` e sem união com `null`; `AulaApi`/`AgendaLesson` já eram `string` e não há fixture com `fimEm: null`.
- **Fixtures ajustadas (não enfraquecidas):** `CompassoApplicationTests.insertLesson` passou a gravar `fim_em` (início + 1 h) e os três `UPDATE` de remarcação passaram a atualizar `inicio_em` e `fim_em`, refletindo a operação real; antes dependiam do `NULL` permitido.
- **Testes:** `MigrationV10Test` (2 testes: banco vazio → V9 → V10 com `is_nullable` YES→NO; e falha segura com dados nulos), `AulaFimEmIntegrityTest` (3 testes: schema `NO`, `INSERT` direto com `NULL` rejeitado, aula válida persiste e a API retorna `fimEm`), 86 testes Vitest da Agenda verdes, typecheck/lint/build do frontend verdes (nenhum arquivo de frontend alterado).
- **Rollback com dados nulos preexistentes (novo, 2026-12-07):** o teste cria um banco isolado no mesmo container, migra até a V9, insere usuário/professor/aluno/modalidade/plano/aula válidos por SQL respeitando as FKs, anula `fim_em`, confirma que o registro nulo existe e tenta aplicar a V10. Comprova: `FlywayException` com `fim_em` na cadeia de causas; coluna continua anulável; o registro continua existindo com `fim_em` nulo; o histórico do Flyway permanece com a V9 bem-sucedida e sem V10 bem-sucedida (rollback transacional do PostgreSQL). O banco é removido em `finally`, inclusive em caso de falha.
- **Limitação:** não há acesso ao banco de desenvolvimento/produção real para verificar se existem registros nulos; a migration falha de forma segura caso existam.

## Validações executadas nesta rodada

| Verificação | Resultado | Evidência |
|---|---|---|
| Typecheck (frontend) | PASS | `npm run typecheck` (exit 0) |
| Lint + guarda anti-mojibake | PASS | `npm run lint` (exit 0) e `node scripts/check-mojibake.mjs` OK |
| Build (frontend) | PASS com warning pré-existente | `npm run build` (exit 0; chunk > 500 kB) |
| Vitest frontend completo | PASS | 38 arquivos, 351 testes, 0 falhas |
| Playwright mockado (fluxos) | PASS | 28 testes |
| axe-core (11 rotas × 2 temas + 5 estados interativos) | PASS | 27 testes, zero violações (wcag2a/2aa/21a/21aa) |
| Backend completo (Testcontainers/PostgreSQL) | PASS | 559 testes, 0 falhas, 0 erros, 0 ignorados, BUILD SUCCESS |
| Contraste WCAG (tokens claro/escuro) | PASS | todos os pares ≥ 4,5:1 |
| E2E real | PENDENTE | requer stack frontend+backend+PostgreSQL isolado |
| Leitor de tela real (NVDA/VoiceOver) | PENDENTE | requer SO com leitor e inspeção humana; proxy automatizado aprovado |
| Revisão visual manual vs Pen.dev/HTML | PENDENTE | requer inspeção humana |

## Pendências e limitações

1. **QA-05 (manual):** executar roteiro com NVDA (Windows) e/ou VoiceOver (macOS) nas 11 rotas auditadas e nos estados interativos (modais, erros de validação, menu mobile, carregamento), em claro/escuro, validando leitura de landmarks, ordem de foco, anúncio de estados e nomes acessíveis. O proxy automatizado (árvore semântica no Playwright) não substitui essa etapa.
2. **QA-09 (real):** subir stack isolado (frontend `dev`, backend e PostgreSQL) e executar `npm run test:e2e:real`.
3. **QA-10 (visual):** revisão visual humana de todas as áreas em claro/escuro e 320–1440 px contra as referências.
4. **Dependência adicionada:** `@axe-core/playwright@4.14.1` como `devDependency` (justificativa: auditoria de acessibilidade automatizada solicitada em QA-05; não vai ao bundle de produção). `npm audit` segue com 2 vulnerabilidades dev transitivas pré-existentes (`cross-spawn` crítico, `minimatch` baixo), não introduzidas por esta dependência; correção não aplicada sem decisão.
5. **Git:** nenhum commit, push, PR ou merge foi realizado; a publicação exige autorização explícita.

## Arquivos alterados na rodada 1 (não commitados)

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
