# Plano temporário de integração Gate 2

> **ARQUIVO HISTÓRICO — NÃO É PLANO VIGENTE.** A execução G2.0–G2.7 foi encerrada e consolidada em [GATE-2-INTEGRATION-RECORD.md](GATE-2-INTEGRATION-RECORD.md). Este documento foi preservado para rastreabilidade da convergência; suas tarefas, estados e referências Git são históricos e não devem orientar trabalho novo. Para o estado consolidado, consulte o registro definitivo.

> Documento de trabalho da convergência entre `feature/ui-restructuring` e `main`.
> O arquivo não existia em nenhuma das branches no início desta tarefa; foi criado aqui para registrar o inventário comparativo exigido antes do merge.

## 1. Estado Git registrado antes do trabalho

| Item | Valor |
| --- | --- |
| Worktree principal | `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap` |
| Branch do worktree principal | `feature/ui-restructuring` |
| HEAD do worktree principal | `07544c6` |
| `origin/feature/ui-restructuring` | `07544c6` (em sincronia) |
| `origin/main` após `git fetch` | `7fed3b0` |
| Merge base | `331d502` |
| Divergência | 16 commits exclusivos da `main`; 154 commits exclusivos da reestruturação |
| Alterações locais | Nenhuma alteração rastreada; somente arquivos não rastreados preexistentes (`.playwright-mcp/`, `Elementos da implementação.zip`, `docs/homologacao/`, `frontend/e2e-real/`, `frontend/playwright.real.config.ts`, `screenshots/`) |
| Worktree desta tarefa | `C:\Users\jcmusic\AppData\Local\Temp\opencode\compasso-convergence` |
| Branch desta tarefa | `convergence/ui-restructuring-main` |

Os arquivos não rastreados do worktree principal não foram copiados, movidos ou alterados.

## 2. Commits exclusivos da `main` (16)

Trabalho concentrado na página pública e no editor:

- PR #90 (`pagina-publica-by-lise`): foto de perfil (depois removida), tema local, VLibras, botão voltar ao topo, composição visual completa, favicon/ícones, ajustes de valores.
- Remoção da foto de perfil e do endpoint de upload.
- Correções do deserializer/testes e ajustes de seletores E2E.
- Melhorias do editor de link público, foco/scroll ao adicionar modalidade (PR #93).
- Um commit de `.gitignore` para arquivos de ambiente locais.

A `main` não altera Agenda, Alunos ou Financeiro no período comparado; essas melhorias são exclusivas da reestruturação.

## 3. Matriz de convergência

| Funcionalidade/componente | main | reestruturação | Decisão de convergência | Risco |
| --- | --- | --- | --- | --- |
| Composição visual da página pública | Completa: hero, avatar por iniciais, navegação por âncoras, seções Conteúdos/Modalidades/Valores/Contato, CTA, rodapé legal | Simples: `Card`, blocos lineares, contatos em texto | Combinar: recuperar a composição da `main` sobre o contrato atual | Médio: CSS e componentes antigos dependem de campos renomeados |
| Identidade visual e CSS da página pública | Tema local `.public-page` com paleta própria clara/escura | Tema global `ThemeProvider` com tokens semânticos | Preservar o visual, mas mapear o CSS para o tema global; manter apenas acentos exclusivos da página pública | Médio: duplicação de tokens e regras globais |
| Cabeçalho público | `PublicHeader` com marca, âncoras e alternância de tema local | Não existe; `PublicLayout` genérico | Recuperar `PublicHeader`, usando o tema global | Baixo |
| Navegação por âncoras | Sim, com scroll suave e `prefers-reduced-motion` | Não | Recuperar | Baixo |
| VLibras | `VLibrasWidget` idempotente, tolerante a falha | Não | Recuperar e manter apenas na página pública | Baixo: dependência externa opcional |
| Voltar ao topo | Sim, aparece após 300 px, scroll suave | Não | Recuperar respeitando `prefers-reduced-motion` | Baixo |
| Helpers de formatação | Moeda, CNPJ, duração, Instagram, telefone, agrupamento por formato | Alguns helpers locais duplicados no editor/prévia | Centralizar em `public-page-utils` adaptado ao novo contrato | Baixo |
| Tema na primeira visita | Preferência do sistema quando não há valor salvo | `index.html` já considera `prefers-color-scheme`, mas o fallback do `ThemeProvider` é `claro` | Preservar o comportamento global e alinhar o fallback do provider à preferência do sistema | Baixo |
| Tema isolado da página pública | `usePublicTheme` + `data-theme` local | Tema global | Descartar o tema isolado; manter a chave de persistência global | Baixo |
| Rota `/p/:slug` | Fora do `PublicLayout` (full-bleed) | Dentro do `PublicLayout` (com cabeçalho do app) | Adotar a rota fora do layout, como na `main` | Baixo |
| Contrato público de modalidades | `formato` único + `valor` + `valorAtualizadoEm` | `formatosPublicos[]` + `valorReferencia` + `duracaoMinutos` + `publicada` | Preservar o contrato da reestruturação; adaptar os componentes visuais | Médio |
| Agrupamento Particular/Grupo | Enum antigo `INDIVIDUAL/GRUPO/PERSONALIZADO` | `PARTICULAR/GRUPO` | Reimplementar o agrupamento para `PARTICULAR/GRUPO` | Médio |
| Cards de modalidades | Cards com ícone e card de valores | Sem composição dedicada | Combinar: componente visual único com dados novos | Médio |
| Valores e indisponibilidade de preço | `valor` nulo → “Sob consulta” | `valorReferencia` nulo → “Consulte o valor” | Unificar rótulo e regra `mostrarValores` no renderer | Baixo |
| Contatos e CTA WhatsApp | Canais clicáveis, CTA no hero e seção final | Links simples e CTA único | Recuperar composição e manter URLs seguras | Baixo |
| Rodapé e documentos legais | Rodapé completo com CNPJ e links | Rodapé simples com avisos | Combinar: rodapé visual + avisos de privacidade/analytics vigentes | Baixo |
| Avatar | Iniciais, sem upload | Sem avatar | Recuperar avatar por iniciais; não reintroduzir `fotoUrl` | Baixo |
| Editor da página pública | Formulário único, prévia inline, publicação imediata, copiar/abrir link, estado “sujo”, foco na nova modalidade | Editor em seções, validação, rascunho local, prévia em rota separada, publicação confirmada, cópias independentes | Combinar: manter o fluxo da reestruturação e recuperar copiar/abrir link, estado “sujo” e foco na nova modalidade | Médio |
| Prévia | Inline, dentro do editor | Rota `/app/pagina-publica/previa` com rascunho local | Preservar a rota da reestruturação, mas renderizar com o mesmo componente da página publicada | Médio |
| Renderer compartilhado | Não existe (editor e página têm composições próprias) | Não existe (prévia e página têm composições próprias) | Criar `PublicPageRenderer` com duas origens de dados | Médio |
| Catálogo interno de modalidades | `ModalidadeAula` acumula formato/publicação | Serviço interno independente | Preservar a reestruturação | Alto se regredir |
| Cópias públicas independentes | Modalidades públicas lidas do catálogo | `perfil_publico_modalidade` + formatos | Preservar a reestruturação; não criar FK com o catálogo | Alto |
| Publicação transacional | Publica perfil e modalidades do catálogo | Publica perfil, cópias, formatos e canais em transação | Preservar a reestruturação | Alto |
| Foto de perfil / `fotoUrl` | Removida do contrato no PR #90, mas a coluna histórica e a migration V8 existem | Nunca existiu no modelo novo | Não reintroduzir no código; preservar a migration histórica | Médio (migrations) |
| Migration V8 | `V8__add_profile_photo_url.sql` | `V8__reset_discardable_data_and_model_service_contracts.sql` | Colisão de versão: manter a V8 histórica da `main` e re-versionar a transformação estrutural; estratégia exige validação | Alto |
| Migrations V9/V10 | Não existem | Valor de referência do catálogo e `fim_em NOT NULL` | Preservar, analisando a ordem em relação à transformação estrutural | Alto |
| OpenAPI | Respostas genéricas de upload e ajustes da foto | Contrato novo de modalidades públicas | Preservar o contrato da reestruturação; incorporar somente o que ainda for usado | Médio |
| SPEC da página pública | Texto antigo + remoção da foto | Modelo de cópias independentes | Preservar a SPEC da reestruturação e registrar a decisão de remoção da foto | Baixo |
| Testes de página pública (frontend) | Cobertura visual/tema/VLibras/voltar ao topo | Cobertura do fluxo de rascunho/prévia | Combinar: manter os testes do fluxo novo e recuperar os testes visuais adaptados | Médio |
| Testes de API pública (backend) | Ajustes pontuais da foto | Cobertura de cópias independentes e publicação | Preservar os da reestruturação; absorver apenas correções que ainda façam sentido | Baixo |
| Acessibilidade | Skip link, foco, alvos de 44 px, tema claro/escuro, `prefers-reduced-motion` | Skip link, foco visível, testes E2E de a11y | Combinar e validar no renderer convergido | Médio |
| Agenda/Alunos/Financeiro | Sem alterações no período | Contratos e UI ampliados | Preservar integralmente a reestruturação | Alto se conflitar |

## 4. Conflitos previstos no dry-run (`git merge-tree`)

Conflitos de conteúdo:

- `backend/src/test/java/br/com/compasso/pagina_publica/PerfilPublicoApiTest.java`
- `backend/src/test/java/br/com/compasso/pagina_publica/PerfilPublicoPublicacaoApiTest.java`
- `docs/specs/pagina-publica.md`
- `frontend/src/pages/public-page/PublicEditorPage.tsx`
- `frontend/src/pages/public-page/PublicPageBySlug.tsx`
- `frontend/tests/public-page.test.tsx`

Colisão silenciosa (não reportada como conflito porque os nomes de arquivo diferem):

- `backend/src/main/resources/db/migration/V8__add_profile_photo_url.sql`
- `backend/src/main/resources/db/migration/V8__reset_discardable_data_and_model_service_contracts.sql`

O merge não pode ser aceito com as duas V8 presentes: o Flyway rejeita versões duplicadas.

## 5. Estratégia de resolução

1. Fazer merge normal de `origin/main` na branch de convergência, sem rebase.
2. Em conflitos de backend/testes/SPEC, preservar o modelo e o contrato da reestruturação e absorver somente melhorias que ainda se apliquem.
3. Em conflitos de frontend, preservar o fluxo de rascunho/prévia da reestruturação e portar os componentes visuais da `main` para o contrato novo.
4. Unificar a apresentação da página publicada e da prévia em um renderer compartilhado.
5. Resolver a colisão de migrations somente após registrar a análise de histórico; nenhuma migration será editada, apagada ou renumerada sem essa análise.
6. Validar backend, frontend e migrations em PostgreSQL 17.11 isolado.

## 6. Riscos e condições de parada

- **Migrations:** se o histórico de aplicação da V8 estrutural não puder ser determinado, a alteração fica bloqueada até aprovação. Evidência inicial: `DATABASE-SETUP.md` afirma que a V8 estrutural não foi aplicada ao Supabase compartilhado.
- **CSS:** regras antigas podem forçar tema diferente do global; a adaptação deve ser manual, não um copiar/colar.
- **Contrato:** componentes visuais antigos usam `formato`/`valor`; qualquer adaptação precisa ser feita no renderer, não reintroduzindo os campos no backend.
- **Regressão silenciosa:** arquivos da `main` que entram sem conflito (ex.: `PublicPageContent.tsx`, `VLibrasWidget.tsx`) precisam ser revisados semanticamente, não aceitos apenas por existirem.

## 7. Resultado da convergência

### 7.1 Integração Git

- Branch de convergência: `convergence/ui-restructuring-main`.
- Base: `origin/feature/ui-restructuring` em `07544c6`.
- Merge normal de `origin/main` (`7fed3b0`), sem rebase, no commit de merge `6b90090`.
- Conflitos de conteúdo resolvidos preservando o modelo da reestruturação: testes de API pública, SPEC da página pública, editor, página por slug e testes de frontend.
- A V8 histórica da `main` foi mantida; a transformação estrutural da reestruturação passou a `V8.1`.

### 7.2 Migrations

Sequência final: `V1 … V7, V8 (foto histórica), V8.1 (reset estrutural), V9 (valor de referência), V10 (fim_em NOT NULL)`.

Justificativa para V8.1 em vez de V11:

- A V8 histórica da `main` pode já estar aplicada em ambientes que seguiram a `main`; apagá-la ou renumera-la quebraria `flyway_schema_history`.
- A `MigrationV10Test` migra até a versão 9, insere uma aula usando `plano_id`/`modalidade_id` do schema estrutural e então aplica a V10 esperando falha segura por `fim_em` nulo. Com a transformação estrutural na V11, esse teste obrigatório deixaria de exercitar o cenário correto.
- A V9 (valor de referência no catálogo) é compatível antes ou depois da transformação, mas a V10 depende do truncamento e do novo schema introduzidos pela V8.1.
- Não houve `repair`, `baseline`, `clean`, edição de migration aplicada ou operação destrutiva em banco.

Evidência de histórico:

- `DATABASE-SETUP.md` registra auditoria histórica do Supabase Dev (24/11/2026) apenas com V1–V7 aplicadas.
- O mesmo documento afirma que a V8 estrutural não foi aplicada ao Supabase compartilhado.
- Não há evidência versionada de aplicação da V8 estrutural, V9 ou V10 em ambiente compartilhado.
- Ambientes que eventualmente tenham aplicado a V8 estrutural da branch antiga exigem intervenção manual documentada; não há reparo automático.

### 7.3 Página pública e prévia

- `PublicPageRenderer` é a única composição visual; `PublicPageBySlug` e `PublicPreviewPage` apenas normalizam a origem dos dados.
- O visual do PR #90 foi recuperado (`PublicHeader`, navegação por âncoras, hero, avatar por iniciais, cards de conteúdo, agrupamento de modalidades, valores, CTA, canais, rodapé, VLibras e voltar ao topo) e adaptado ao contrato `formatosPublicos`/`valorReferencia`/`duracaoMinutos`.
- A prévia usa o mesmo renderer, não grava no backend e só publica após confirmação explícita.
- O tema é o global (`ThemeProvider`); a preferência do sistema é usada quando não existe escolha salva. O tema isolado da página pública foi removido.
- A rota `/p/:slug` ficou fora do `PublicLayout`, como na `main`, preservando a composição full-bleed.
- O editor manteve seções, validação, rascunho local, recuperação, descarte e prévia em rota própria; recuperou da `main` o link copiável, a abertura da página publicada, o estado “sujo” e o foco/scroll na nova modalidade.

### 7.4 Backend e contratos

- `ModalidadeAula` permanece como catálogo interno de serviço, sem formato de divulgação.
- A divulgação usa exclusivamente `perfil_publico_modalidade`/`perfil_publico_modalidade_formato`, sem FK para o catálogo interno.
- A publicação continua transacional e substitui as cópias públicas; não altera o catálogo interno.
- `foto_url` não foi reintroduzida no código, DTOs ou OpenAPI. A coluna permanece apenas como histórico da V8.
- OpenAPI: respostas genéricas de upload (`PayloadTooLarge`, `ServiceUnavailable`) foram removidas por não serem referenciadas por nenhum endpoint após a remoção do upload.

### 7.5 Validação executada

| Verificação | Resultado |
| --- | --- |
| Frontend typecheck (`tsc -b`) | PASS |
| Frontend lint (`eslint` + mojibake) | PASS |
| Frontend build (`tsc -b && vite build`) | PASS |
| Frontend Vitest completo | 38 arquivos, 362 testes, 0 falhas |
| Playwright E2E (mocks locais, inclui axe por página/tema) | 55 testes, 0 falhas |
| Backend `test-compile` | PASS |
| Backend testes de migração + página pública | 89 testes, 0 falhas |
| Backend suíte completa | 559 testes, 0 falhas |
| PostgreSQL/Testcontainers | PostgreSQL 17.11, 11 migrations validadas |
| V10 rollback | PASS (schema, dados e histórico preservados) |
| Axe WCAG 2A/AA (página pública) | 0 violações (VLibras externo excluído) |
| Responsividade 320/390/768/1280 px, claro e escuro | Sem overflow horizontal |
| `prefers-reduced-motion` no voltar ao topo | `behavior: auto` |

### 7.6 Pendências e limites

- A V8.1 ainda não foi aplicada em banco compartilhado; qualquer aplicação exige autorização operacional.
- Ambientes que já tenham aplicado a V8 estrutural antiga exigem análise manual de `flyway_schema_history`.
- A validação visual automatizada cobre estrutura, tema, responsividade, foco e acessibilidade; a comparação estética lado a lado com capturas da `main` permanece uma revisão humana.
- O VLibras depende de serviço externo e foi validado apenas quanto à montagem tolerante a falha; não substitui testes com leitores de tela.
