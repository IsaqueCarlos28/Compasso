# Plano de desenvolvimento — Frontend Compasso

> **Status:** Frentes A, B e C integradas à `main` no escopo de implementação do Frontend (Frente A: PR #62; Frente B: PR #68; Frente C: PRs #36–#40, #59 e #60). A revisão final de funcionamento e UX permanece em andamento. A integração funcional real com o Backend e a homologação do Gate 2 foram concluídas na branch da PR #81 (ver `docs/development/GATE-2-INTEGRATION-RECORD.md`, Estado consolidado final de 30/11/2026); a PR #81 permanece aberta para integração na `main`. A conclusão do Gate 2 não implica automaticamente aprovação do Gate 1; no caso da Frente B, o Gate 1 foi aprovado explicitamente pelo usuário em 27/11/2026 e a PR #68 foi integrada à `main`.
> **Data de atualização:** 28/11/2026 (após integração da PR #68).
> **Validação funcional da implementação da Frente B (rodada corretiva, SHA `96af1cd625d72b70e9cfc12e61c2ae120c428b08`):** Vitest 204/204 PASS; Playwright E2E 22/22 PASS; typecheck PASS; lint PASS (2 warnings preexistentes); build PASS; Frontend CI PASS; Infra CI PASS. A PR #68 foi integrada à `main`; os resultados desta linha permanecem vinculados ao SHA funcional indicado, não ao merge commit.
> **Gates — estado vigente:** Gate 1 da Frente B **aprovado explicitamente pelo usuário em 27/11/2026**, após QA final, e integrado pela PR #68 (merge `30362aeb65a0cd288f5314e8910a7318f4e3d253`). Gate 2 (G2.0–G2.7) concluído na branch da PR #81, ainda aberta e sem merge na `main`. F-001 permanece registrada como ressalva inconclusiva, não como bloqueio vigente do Gate 1 aprovado. A complementação manual de acessibilidade permanece uma atividade independente.
> **Base técnica:** branch `feature/frontend-integracao-contribuicao-externa`, PR #31, commit de referência `7e68171d6f3ff25bc9e3d758be117af1d513697a`.
> **Escopo:** trilha coletiva de implementação funcional do Frontend, organizada em três frentes de trabalho.
> **Equipe:** Isaque Carlos, Caue Rodrigues e Lise Hevellin Fliess Chaves.

> Este documento organiza dependências e paralelismo. Não substitui requisitos, regras de negócio, decisões aprovadas, inventário de telas, sitemap, SPECs ou contrato OpenAPI. Em conflito, prevalecem as fontes de verdade definidas na Seção 1.
## 1. Objetivo e fontes de verdade

Decompor a implementação do Frontend em entregas pequenas, testáveis e distribuíveis entre três participantes, permitindo trabalho paralelo sem criar conflitos frequentes nos mesmos arquivos ou antecipar dependências.

A implementação deve refletir o MVP vigente e os fluxos definidos pela equipe. Em caso de divergência, prevalecem as fontes normativas:

1. **Notion — produto e UX:** D-012 e decisões posteriores aplicáveis; A08 (RF01–RF61); RN01 (RN01–RN37); A09 (requisitos legais); A10 (segurança); A11 (acessibilidade); UX01 (inventário de telas); UX02 (sitemap e 13 fluxos); jornadas funcionais do Frontend.
2. **Repositório — contrato e implementação:** `docs/api/openapi.yaml`, `docs/api/README.md`, `docs/specs/*.md`, `.ai/PROJECT_CONTEXT.md`, `.ai/DEVELOPMENT_RULES.md`, `docs/development/TECH-STACK.md` e instruções `AGENTS.md`.
3. **Estado real:** código integrado à `main`, PRs e CI no SHA exato. SPEC/OpenAPI descrevem o comportamento contratado, não provam que um endpoint está implementado.

Links principais:

- [Inventário de telas UX01](https://app.notion.com/p/405f51667c7c81acba73de2862e8eef6)
- [Sitemap e fluxos UX02](https://app.notion.com/p/405f51667c7c818a9915f4ae49201453)
- [Jornadas funcionais do Frontend](https://app.notion.com/p/41bf51667c7c81428c13debd13d19873)
- [D-012 — MVP e regras de negócio](https://app.notion.com/p/413f51667c7c81749648e97e8b343bf4)
- [A11 — Acessibilidade digital](https://app.notion.com/p/405f51667c7c816fb388d3ade9a5c23f)
- [Contrato OpenAPI](../docs/api/openapi.yaml)
- [SPECs técnicas](../docs/specs/)

## 2. Estado inicial confirmado

### 2.1 Fundação do Frontend

A PR #31 integra a fundação visual e o shell administrativo. Após a aprovação do CI informada pela equipe, a PR ainda precisa ser integrada à `main` antes de ser considerada base comum de desenvolvimento.

Na branch da PR #31, a fundação inclui:

- React 19.3.1, TypeScript 5.9 com `strict: true`, Vite 8.3.8.
- Tailwind CSS 4.3.3, tokens visuais e temas claro/escuro.
- Componentes compartilhados iniciais: Button, Input, Card, Badge, Notice, Table e ThemeToggle.
- AdminLayout, navegação lateral, drawer mobile, skip link e comportamentos de acessibilidade/teclado validados.
- Cliente HTTP centralizado em `src/services/api`, com sessão por cookies, CSRF e Problem Details.
- Vitest, React Testing Library, Playwright, ESLint e Prettier.
- CI de Frontend configurada.

**Ainda não existe uma aplicação funcional do MVP.** O `App.tsx` da base anterior à PR #31 é um placeholder. A fundação visual/demonstração não equivale às páginas e jornadas reais.

### 2.2 Estrutura existente

Na branch da PR #31, a estrutura observada inclui:

- `src/App.tsx`
- `src/main.tsx`
- `src/components/layout/`
- `src/components/ui/`
- `src/services/api/`
- `src/theme/`
- `src/types/api.ts`
- `tests/`
- `e2e/`

Ainda não há roteamento funcional, páginas de domínio, serviços específicos por módulo ou Context Providers de domínio.

### 2.3 Estado do Backend relevante ao Frontend

Estado conferido nos registros de PRs e no plano operacional da Fase 2, atualizado em 23/11/2026:

| Área                  | Estado para planejamento do Frontend                                                                                                                                                                                                                                         | Consequência                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autenticação e sessão | Endpoints de cadastro, verificação, login/logout, sessão e recuperação estão no contrato e possuem implementação anterior. PR #29 integrou o adaptador Resend, mas configuração de secrets/hospedagem e validações externas ainda aparecem como pendências no plano Backend. | A UI pode ser desenvolvida; validar entrega real de e-mail no ambiente escolhido antes de considerar o fluxo operacional fechado.                  |
| Professor             | `GET /professor` e `PATCH /professor` implementados (PR #28).                                                                                                                                                                                                                | Pode integrar leitura e edição cadastral.                                                                                                          |
| Alunos                | CRUD, busca, histórico, inativação/reativação, exportação e anonimização implementados nas entregas anteriores.                                                                                                                                                              | Pode integrar o módulo de alunos; conferir SPEC e contrato para cada operação.                                                                     |
| Agenda                | Criação, recorrência, consulta, edição, remarcação, cancelamento e status implementados (PR #22), com integração financeira; inativação transversal consolidada na PR #24.                                                                                                   | Pode desenvolver e integrar a agenda.                                                                                                              |
| Financeiro            | Planos, cobranças, baixa, cancelamento e exportação mensal implementados.                                                                                                                                                                                                    | Pode desenvolver e integrar o financeiro.                                                                                                          |
| Página pública        | Perfil administrativo, publicação e consulta pública implementados pela PR #30.                                                                                                                                                                                              | Pode desenvolver editor, prévia local, publicação e página pública.                                                                                |
| Analytics             | Analytics anônimo implementado pela PR #33.                                                                                                                                                                                                                                  | Pode desenvolver painel de indicadores e prévia na Agenda.                                                                                         |
| Exportação da conta   | `POST /account/exportacao` implementado pela PR #32.                                                                                                                                                                                                                         | Pode desenvolver o download/feedback de exportação.                                                                                                |
| Encerramento da conta | Fase 2.7 do Backend permanece pendente de revisão das regras de retenção e implementação de `POST /account/encerramento`.                                                                                                                                                    | A interface pode ser especificada e construída com estados isolados, mas integração real depende do endpoint e das decisões normativas concluídas. |

**Atenção à atualidade documental:** o antigo `docs/development/IMPLEMENTATION-STATUS.md` era uma fotografia datada e foi substituído pelas referências atuais: README raiz/Backend, SPECs por módulo, arquitetura, OpenAPI, CI-SETUP e plano de infraestrutura. Para qualquer dependência de Backend, conferir código, testes, PRs e decisões vigentes; este plano de Frontend não é fonte de status do Backend.

### 2.4 Contrato e cliente HTTP

O OpenAPI atual contém rotas para:

- `/auth/*`, `/account/exportacao`, `/account/encerramento`, `/legal/acceptances`;
- `/professor`;
- `/alunos/*`, `/aulas/*`;
- `/planos/*`, `/cobrancas/*`;
- `/publico/*`.

O cliente HTTP existente:

- usa `/api/v1` por padrão;
- envia `credentials: 'include'`;
- adiciona `X-XSRF-TOKEN` quando o cookie `XSRF-TOKEN` estiver disponível;
- interpreta `application/problem+json`;
- oferece `apiRequest` e `apiDownload`.

Não criar outro cliente HTTP, não espalhar `fetch` pelas páginas e não implementar JWT/Bearer. Antes de integrar cada fluxo, conferir o schema, método, status, corpo, parâmetros, respostas 204/4xx e segurança no OpenAPI e na SPEC correspondente.

## 3. Princípios de execução

1. **Três frentes, um único produto:** cada participante assume uma frente principal, mas as integrações são coordenadas.
2. **Dependências explícitas:** tarefas podem começar em paralelo quando dependem apenas de contrato/UX estáveis; integração E2E aguarda os módulos e endpoints necessários.
3. **Uma pessoa responsável por cada área/arquivo de domínio:** evitar que duas frentes alterem simultaneamente o mesmo componente, rota ou serviço.
4. **Contratos antes de mocks definitivos:** mocks podem desbloquear layout e estados, mas devem reproduzir os schemas reais e ser removidos/substituídos na integração.
5. **Vertical slices:** cada entrega deve percorrer interface, estado, serviço HTTP, erros, acessibilidade e testes de uma jornada completa.
6. **Sem regra de negócio duplicada:** o Frontend valida para UX, mas o Backend é a autoridade para regras, autorização, cálculos e transições.
7. **Sem camadas artificiais:** não criar Context Providers até existir estado realmente compartilhado; não introduzir React Router antes da etapa de roteamento; não adicionar Redux, Zustand, Axios ou TanStack Query sem justificativa.
8. **Sem ampliar MVP:** implementar somente itens ativos do UX01/A08. Itens marcados como evolução, removidos ou fora do MVP não viram telas ou caminhos navegáveis.
9. **Acessibilidade transversal:** teclado, foco visível, semântica, mensagens acessíveis, contraste, responsividade desde 320 px e testes são parte da entrega, não uma etapa cosmética final.
10. **Integração controlada:** PR pequena, CI verde no SHA exato e revisão antes de merge. Não fazer merge automaticamente.

## 4. Organização em três frentes

Os nomes abaixo identificam os três participantes e a frente principal sugerida para cada um. A atribuição pode ser ajustada pela equipe; o que não deve mudar sem coordenação é a propriedade dos módulos e os limites de arquivos compartilhados. Conforme a prioridade individual já definida, Isaque mantém sua trilha de conclusão do Backend antes de assumir implementação funcional do Frontend. Isso não impede Caue e Lise de iniciar e avançar suas frentes em paralelo.

### Frente A — Caue: acesso, estrutura global, professor e página pública

**Responsabilidade principal:** fluxos de identidade e estrutura de navegação, perfil do professor e experiência pública.

Escopo:

- Roteamento e composição do App com AdminLayout.
- Guardas de rotas privadas, sessão e tratamento de sessão expirada.
- Cadastro, verificação de e-mail, login, logout e recuperação de senha.
- Aceite de Termos e Política no primeiro acesso.
- Perfil cadastral do professor (consulta/edição).
- Editor da página pública, prévia local e aprovação/publicação.
- Página pública do professor por slug, CTA WhatsApp, Termos e Política públicos.
- Responsividade, estados vazios/erro/carregamento e testes desses fluxos.

Telas UX01:

- P01–P08, P10;
- P33–P36, P40–P41;
- V01–V04;
- componentes globais de navegação e sessão que forem compartilhados.

Dependências:

- PR #31 integrada para usar o shell e componentes compartilhados.
- Contrato de autenticação, professor e página pública conferido.
- O endpoint de publicação e consulta pública depende do Backend PR #30; verificar o estado integrado na base.
- Configuração real de e-mail/URL pública depende do ambiente Backend e não deve ser simulada como entrega operacional.

Limites de propriedade:

- A Frente A mantém a composição de rotas e o layout global.
- Não deve implementar as telas de alunos, agenda ou financeiro.
- Não deve criar Providers globais preventivamente; criar somente quando sessão/identidade realmente precisarem ser compartilhadas.

### Frente B — Lise: alunos, planos e operações financeiras

**Responsabilidade principal:** gestão de alunos e ciclo financeiro administrativo.

Escopo:

- Lista, busca e estados vazios de alunos.
- Cadastro, ficha e edição de aluno.
- Histórico de aulas na ficha.
- Cobranças e pagamentos vinculados ao aluno.
- Configuração, consulta e encerramento de plano de pagamento.
- Inativação/reativação com prévia e confirmação.
- Exportação e anonimização de dados do aluno, com confirmação de senha.
- Visão geral financeira mensal.
- Lista de cobranças pendentes/em atraso, baixa, cancelamento e exportação mensal CSV.

Telas UX01:

- P11–P19, P49;
- P28–P32, P50;
- G10 (selo de situação da cobrança), em coordenação com a biblioteca UI.

Dependências:

- PR #31 integrada para componentes e padrões visuais.
- Contrato/SPEC de aluno e financeiro.
- Agenda backend já implementada; histórico de aulas e relações precisam ser conferidos no contrato.
- Operações transversais de inativação/anonimização exigem cuidado com os efeitos já implementados em Agenda e Financeiro.
- Não tratar exportação mensal RF42 como equivalente à exportação da conta RF44.

Limites de propriedade:

- A Frente B é dona das páginas/serviços de aluno e financeiro.
- Não deve alterar AdminLayout, roteamento global ou o cliente HTTP central sem coordenação.
- Pode propor componentes reutilizáveis, mas a inclusão na biblioteca compartilhada deve ser revisada em conjunto.

### Frente C — Isaque: Agenda e indicadores

**Responsabilidade principal:** conteúdo e implementação interna da Agenda, operações de aula e indicadores de Analytics apresentados no contexto da Agenda.

**Entregas concluídas e integradas:**

- **C1 — Estrutura e visualização:** PR #36.
- **C2 — Consulta e detalhes:** PR #37; correções de formatação pela PR #38.
- **C3 — Criação e recorrência:** PR #39.
- **C4 — Operações sobre aulas:** PR #40.
- **C5 — Analytics:** PR #59; integração de `GET /api/v1/publico/indicadores`, restrita a visitas, cliques no CTA de WhatsApp e taxa de conversão.
- **C6 — QA integrado:** PR #60; regressão local, correções de foco/Escape e registro das ressalvas de acessibilidade e integração real com Backend.

**Pendências posteriores à Frente C (estabilização do produto):**

- Executar integração autenticada real da Agenda com Backend quando o ambiente estiver disponível, incluindo persistência e efeitos transacionais Agenda↔Financeiro.
- Criar/executar E2E funcional da Agenda contra Backend real.
- Completar a validação manual de acessibilidade (zoom 200%/400%, leitor de tela, contraste e percurso completo por teclado).
- Não reabrir C1–C6 como escopo de implementação; tratar essas verificações como estabilização integrada.

**Telas UX01:**

- P21–P27 (Agenda);
- P42 (Indicadores da página pública);
- parte do G01 referente ao conteúdo inicial da Agenda. A prévia de G01 é composta por indicadores de domínios diferentes: visitas/cliques pertencem a Analytics; total recebido e cobranças em atraso pertencem ao Financeiro. Essa composição visual não transfere os indicadores financeiros para a C5.

**Dependências e contrato de Analytics:**

- Shell e rota canônica `/agenda` integrados pela PR #56; a Agenda é renderizada pelo contrato público `features/agenda/index.ts`.
- C1–C4 integradas pelas PRs #36–#40.
- Consultar `GET /api/v1/publico/indicadores` autenticado. O contrato retorna `totalVisitas`, `totalCliques` e `taxaConversao`.
- Eventos de origem são somente visita à página pública e clique no CTA de WhatsApp, registrados anonimamente conforme RF26–RF27.
- Sem filtro temporal no MVP (RF30 é M3); sem identificação de visitantes, cookies, IP ou rastreamento individual.
- Taxa de conversão é derivada dos dois totais, não uma terceira categoria de evento. Se não houver visitas, exibir taxa zero conforme contrato.
- Não duplicar cálculo ou regras do Backend; conferir OpenAPI e SPEC antes de integrar.

**Exclusões explícitas da C5:**

- Não implementar receita/total recebido, cobranças pendentes ou em atraso, indicadores financeiros, agregações financeiras ou novos endpoints/serviços de integração com Financeiro.
- Esses dados continuam pertencendo ao domínio Financeiro (RF23–RF25). A eventual prévia financeira de G01 é uma necessidade separada do resumo de Analytics e não é critério de conclusão da C5.

**Limites de propriedade:**

- A Frente C é dona do conteúdo e dos serviços internos de Agenda/Analytics.
- Não implementar telas de gestão financeira nem ficha de aluno; consumir somente contratos necessários à Agenda.
- Não editar `App.tsx`, `main.tsx`, layouts globais, roteamento ou navegação da Frente A, salvo coordenação explícita.
- Não alterar o layout global ou a navegação principal sem coordenação.

## 5. Sequência de desenvolvimento e paralelismo

As frentes de Frontend implementam interfaces, fluxos e integrações específicas previstas em seus escopos. A implementação dos endpoints e das regras de negócio permanece sob responsabilidade do Backend. Quando contratos e endpoints estiverem disponíveis, o consumo de endpoints reais pode ocorrer em paralelo ao desenvolvimento das frentes; integrações com API não devem ser tratadas como etapa posterior obrigatória ao encerramento de todas as frentes, nem C1–C5 devem ser descritas como meras etapas de preparação visual.

> **Atualização de estado:** as etapas 0–5 abaixo registram a estratégia original de execução e não representam o estado atual das frentes. A Frente A e a Frente C já foram concluídas e integradas; a Frente B é a próxima implementação. Para seu escopo, ordem de entrega e QA, prevalece a seção 15 e o documento `FRONTEND-FRENTE-B-PLAN.md`. A integração contra Backend real foi separada da conclusão de cada frente e permanece como estabilização futura.

### Etapa 0 — Base comum e contrato de trabalho (sequencial)

**Pré-condição para as três frentes:** integrar a PR #31 à `main`, atualizar as branches de trabalho a partir da nova base e confirmar CI verde no commit integrado.

Atividades compartilhadas:

- Conferir `frontend/AGENTS.md`, `README.md`, OpenAPI, SPECs e UX01/UX02.
- Definir convenções de rotas, organização das páginas, serviços por domínio, nomes de tipos e estratégia de testes.
- Criar uma estrutura mínima de roteamento somente quando o mapa de rotas for confirmado.
- Definir layout autenticado e layout público sem duplicar navegação.
- Acordar contratos de props dos componentes compartilhados e regra de propriedade dos arquivos.
- Criar uma estratégia de mocks/test fixtures baseada nos schemas OpenAPI.
- Não criar Context Providers globais por antecipação.

**Critério de saída:** três branches podem trabalhar sem disputar os mesmos arquivos; convenções e pontos de integração estão registrados; build/testes da base passam.

### Etapa 1 — Primeiras jornadas verticais (três frentes em paralelo)

| Frente A — Acesso e perfil                                                                                                          | Frente B — Alunos e financeiro                                                               | Frente C — Agenda e indicadores                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Roteamento básico, sessão, cadastro, verificação, login/logout, recuperação e aceite legal; consulta/edição cadastral do professor. | Lista/busca, cadastro, ficha e edição de aluno; primeira fatia de planos/cobranças do aluno. | Agenda diária/semanal, consulta de aulas, detalhe e criação de aula; prévia de recorrência conforme contrato. |
| Resultado: professor consegue autenticar e chegar ao shell privado; perfil cadastral é consultável/editável.                        | Resultado: professor consegue manter alunos e consultar seu contexto financeiro básico.      | Resultado: professor consegue consultar a agenda e criar aulas conforme o contrato.                           |

**Dependências e ordem interna:**

- A autenticação e a proteção das rotas são a base para as áreas privadas; as demais frentes podem adiantar telas com mocks contratuais, mas a integração real depende da sessão.
- A ficha de aluno deve definir o ponto de entrada para histórico e cobranças sem duplicar telas.
- Agenda pode desenvolver consulta/layout enquanto a ficha de aluno evolui; a integração de criação exige aluno selecionável e contrato financeiro disponível.
- A etapa não está concluída apenas por telas renderizadas: cada fatia precisa de integração HTTP e testes.

### Etapa 2 — Operações completas e fluxos transversais (três frentes em paralelo)

| Frente A — Página pública                                                                                                             | Frente B — Privacidade e financeiro completo                                                                                                          | Frente C — Agenda completa e indicadores                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editor do perfil público, modalidades, contatos, valores opcionais, prévia local, publicação, página pública por slug e CTA WhatsApp. | Histórico de aulas na ficha, inativação/reativação, exportação/anonimização de aluno; visão financeira mensal, pendências, baixa, cancelamento e CSV. | C4: edição/remarcação/reposição, cancelamento e status dada/falta. C5: somente indicadores de Analytics (visitas, cliques WhatsApp e taxa de conversão), sem dados financeiros. |
| Resultado: conteúdo publicado é refletido na página pública; rejeitar/sair da prévia não altera o conteúdo publicado.                 | Resultado: operações de aluno/financeiro respeitam os efeitos transversais do Backend e estados históricos.                                           | Resultado: ciclo de aula e indicadores funcionam sem duplicar regras financeiras ou de analytics.                                                                               |

**Dependências:**

- A página pública depende da consulta e publicação autenticadas, da consulta pública por slug e dos schemas atualizados da PR #30.
- A exibição de valores segue D-012/RN32 e a D-015: a configuração controla a exposição pública; o editor autenticado deve preservar e recuperar os preços persistidos mesmo quando a exibição pública estiver desligada. Não apagar preços ao desativar a exibição.
- Analytics depende de `GET /api/v1/publico/indicadores`. A C5 consome somente total de visitas, total de cliques no CTA de WhatsApp e taxa de conversão; não criar tracking individual, cookies ou coleta de IP. RF30 (filtro por período) é M3.
- Total recebido e cobranças em atraso pertencem ao Financeiro (RF23–RF25), não ao escopo da C5 Analytics. A prévia composta prevista em G01 é uma preocupação de composição da Agenda e não transforma os indicadores financeiros em Analytics.
- Financeiro deve distinguir RF42 (CSV mensal de recebimentos) de RF44 (exportação de dados da conta).
- Inativação e anonimização não podem ser tratadas como exclusão simples no cliente; respeitar prévias, confirmações e efeitos coordenados do Backend.
- Agenda não calcula nem persiste cobranças por conta própria; utiliza os resultados do Backend.

### Etapa 3 — Conta, configurações e fechamento de jornadas (paralelo condicionado)

Atividades que podem avançar em paralelo:

- **Frente A:** documentos públicos/legais, estados de sessão expirada, menu da conta e logout integrado.
- **Frente B:** configurações da conta, tema, exportação da conta (RF44), apresentação do CSV e estados de erro/download.
- **Frente C — C5:** consumir `GET /api/v1/publico/indicadores` e apresentar exclusivamente os três indicadores de Analytics (visitas, cliques no CTA de WhatsApp e taxa de conversão), com estados de carregamento, erro/falha de comunicação e ausência de dados/zero, além de testes da integração/apresentação. Não incluir receita, cobranças ou integração financeira adicional.
- **Frente C — C6:** executar QA integrado e regressão abrangente da Agenda/Analytics, incluindo fluxos de aula, responsividade, acessibilidade e integração com o shell.

**Encerramento da conta (P46/RF44):**

- A interface pode ter wireframe, componentes de confirmação, resumo e estados preparados.
- A integração HTTP final fica bloqueada até a Fase 2.7 do Backend concluir a revisão normativa de retenção/anonimização, implementar `POST /account/encerramento`, invalidar sessão e solicitar e-mail de confirmação.
- Não inventar a lista de dados retidos/excluídos, não simular sucesso e não liberar um botão que execute um fluxo incompleto.
- Exportação da conta (RF44) é uma operação separada e já foi integrada no Backend pela PR #32; não encerra a conta.

### Etapa 4 — Integração ponta a ponta (sequencial, com correções paralelas)

Após as três frentes entregarem suas jornadas principais:

1. Integrar cadastro → confirmação → login → aceite → Agenda.
2. Integrar aluno → plano → agenda/aulas → cobrança → baixa/cancelamento.
3. Integrar inativação/reativação e anonimização com histórico, agenda e financeiro.
4. Integrar editor → prévia → publicação → página pública → CTA → analytics.
5. Integrar exportação da conta e, quando a Fase 2.7 estiver pronta, encerramento da conta.
6. Verificar logout, sessão expirada, aceite legal pendente e navegação entre áreas.
7. Executar regressão dos fluxos completos em ambiente com Backend acessível.

A integração E2E é uma etapa sequencial porque valida contratos e estados compartilhados. Correções isoladas podem ser desenvolvidas em paralelo desde que cada frente mantenha propriedade clara dos arquivos.

### Etapa 5 — Acessibilidade, segurança de interface, estabilização e entrega (sequencial por gates)

- Percurso completo só com teclado.
- Leitura das telas principais com NVDA e VoiceOver, conforme disponibilidade.
- Testes automatizados de acessibilidade (axe) quando integrados ao projeto, sem substituir avaliação manual.
- Zoom de 200% e 400%, largura mínima de 320 px e espaçamento de texto.
- Contraste nos temas claro/escuro e na página pública.
- Testes de sessão, CSRF, CORS, cookies e comportamento com aceite legal pendente.
- Testes E2E dos 13 fluxos do UX02 e estados alternativos.
- Build de produção e smoke tests.
- Preparação de hospedagem do Frontend separada, se autorizada e adequada ao ambiente. Vercel é apenas candidata, não decisão aprovada.
- A apresentação exige Frontend e Backend implantados e validados como sistema integrado, conforme SDA-010. Deploy de produção permanece sujeito à autorização explícita; não publicar automaticamente após merge.

## 6. Dependências críticas e caminhos de integração

| Dependência                                   | Bloqueia                                                    | Pode avançar antes?                                                 | Condição de integração                                                                        |
| --------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| PR #31 — shell e fundação visual              | Base compartilhada das três frentes                         | Não para a implementação integrada; protótipos podem ser preparados | Merge na main, branches atualizadas e CI verde                                                |
| Sessão/cookies/CSRF                           | Chamadas autenticadas e rotas privadas                      | Layout e telas com fixtures podem avançar                           | Login real, cookie de sessão e CSRF validados contra Backend                                  |
| Contratos de Aluno/Financeiro                 | Ficha, planos, cobranças e exportações                      | Layout e estados com fixtures                                       | DTOs, status HTTP, paginação e erros conferidos no OpenAPI/SPEC                               |
| Contratos da Agenda                           | Calendário, aula e recorrência                              | Layout da agenda pode avançar                                       | Payloads e prévias reais, sem cálculos duplicados                                             |
| Página pública PR #30                         | Editor e página pública                                     | Componentes visuais podem avançar                                   | GET administrativo, publicação e GET público integrados                                       |
| Analytics (`GET /api/v1/publico/indicadores`) | C5 — total de visitas, cliques WhatsApp e taxa de conversão | Layout pode avançar com fixtures                                    | Resposta autenticada integrada; sem filtro temporal, tracking individual ou dados financeiros |
| Exportação da conta PR #32                    | RF44 exportar dados                                         | Botão/estados podem ser preparados                                  | Download real, reautenticação e tratamento de erro validados                                  |
| Encerramento da conta — Fase 2.7              | Confirmação final P46                                       | Wireframe e estados não executáveis podem avançar                   | Política aprovada, endpoint implementado, sessão invalidada e e-mail solicitado               |
| Deploy e domínios                             | Validação hospedada final                                   | Desenvolvimento local e integração podem avançar                    | Origem CORS, cookies, CSRF, HTTPS e URL pública configurados                                  |

## 7. Escopo do MVP: inclusões e exclusões

### Implementar

- Acesso do professor, verificação de e-mail, recuperação, logout e aceite legal.
- Perfil cadastral do professor.
- Gestão de alunos, ficha, histórico, planos e cobranças.
- Agenda diária/semanal, recorrência, edição, remarcação, reposição e status.
- Financeiro administrativo, baixa, cancelamento e CSV.
- Editor e publicação simples da página pública, prévia local, página por slug e CTA.
- Analytics anônimo agregado.
- Tema claro/escuro, acessibilidade e responsividade.
- Exportação e encerramento de conta conforme os fluxos e regras aprovados.

### Não implementar no MVP

- Login/portal de aluno ou múltiplos usuários por conta.
- Pagamento online, processamento de cartão, pagamento parcial ou estorno.
- Planos trimestrais/semestrais.
- Upload de fotos/vídeos e mídia pública.
- Personalização livre de cores/fontes.
- Rascunhos persistentes, versões separadas, histórico de publicação ou comparação de versões da página pública.
- Notificações automáticas por WhatsApp/SMS, lembretes e calendário de feriados.
- MFA, aviso de novo dispositivo, auditoria abrangente ou filtro por período no Analytics.
- Anonimização automática após 30 dias, portal de privacidade ampliado ou funcionalidades classificadas como evolução.
- Aplicativo mobile nativo.

A lista não substitui A08/UX01: se houver dúvida sobre um item, consultar a classificação vigente antes de criar interface.

## 8. Organização de branches, arquivos e integração

- Cada frente trabalha em branch própria, criada a partir da `main` atualizada.
- Preferir PRs verticais pequenas, por jornada ou módulo, em vez de uma única PR enorme.
- A Frente A coordena alterações em `App.tsx`, roteamento e layout global.
- A Frente B é proprietária das páginas e serviços de aluno/financeiro.
- A Frente C é proprietária das páginas e serviços de agenda/indicadores.
- Alterações em `src/components/ui`, tipos globais, estilos globais, cliente HTTP, configuração e dependências exigem coordenação prévia e revisão compartilhada.
- Não alterar `src/services/api/client.ts` para contornar comportamento específico de um módulo; corrigir o cliente central somente se o problema for transversal e reproduzível.
- Não criar um segundo AdminLayout, segundo ThemeProvider ou segundo cliente HTTP.
- Componentes de domínio ficam no módulo responsável; componentes genuinamente compartilhados vão para a biblioteca UI após revisão.
- Não usar mocks como substituto permanente de integração. Marcar fixtures e remover mocks não necessários no fechamento E2E.
- Antes de abrir PR: typecheck, lint, testes unitários, build e E2E aplicáveis; verificar diff, arquivos gerados e ausência de segredos.
- Não fazer merge sem CI verde no SHA exato e autorização explícita.

## 9. Ciclo obrigatório de cada entrega

1. **Leitura do estado:** conferir branch, HEAD, status, PRs e arquivos; não sobrescrever trabalho de outra frente.
2. **Requisitos:** ler UX01/UX02, RF/RN pertinentes, SPEC e OpenAPI.
3. **Delimitação:** listar escopo, exclusões, dependências, arquivos de propriedade e critérios de aceite.
4. **Implementação:** construir uma jornada vertical com estados de carregamento, vazio, sucesso, erro e confirmação.
5. **QA:** revisar segurança, autorização, sessão, CSRF, acessibilidade, responsividade e semântica.
6. **Testes:** unitários/componentes e E2E pertinentes.
7. **CI e revisão:** validar o SHA exato e apresentar evidências.
8. **Integração:** merge somente após autorização explícita.
9. **Sincronização:** atualizar este plano e documentos técnicos diretamente afetados quando o estado mudar.
10. **Passagem de contexto:** registrar PR/commit, testes, limitações, pendências e próxima etapa liberada.

## 10. Critérios de conclusão do Frontend

A conclusão do trabalho será registrada em dois gates distintos, para não condicionar a entrega frontend à disponibilidade do ambiente Backend nem declarar uma integração que ainda não foi validada.

### Gate 1 — conclusão de cada frente no escopo Frontend

Uma frente pode ser considerada concluída e integrada quando:

- Todos os requisitos ativos e telas do seu escopo em UX01/UX02 estiverem classificados e implementados, ou tiverem dependência/bloqueio justificado.
- Navegação, estados de carregamento, vazio, sucesso, erro, confirmação e sessão simulada estiverem tratados conforme o escopo.
- Serviços e adaptadores respeitarem OpenAPI/SPEC; mocks e fixtures reproduzirem os contratos sem serem confundidos com integração real.
- Testes unitários/de componentes e E2E locais cobrirem os fluxos críticos, sem chamadas ao Backend real nesta fase quando essa restrição estiver vigente.
- Responsividade, semântica, teclado, foco e mensagens acessíveis tiverem evidências proporcionais ao escopo; limitações de auditoria manual forem registradas sem declarar conformidade não verificada.
- Typecheck, lint, testes, build e E2E local estiverem executados e documentados; CI estiver verde no SHA exato da PR.
- Não houver defeitos P1/P2 conhecidos nos fluxos entregues sem classificação e plano de tratamento.
- A PR estiver revisada e integrada mediante autorização explícita.

A conclusão frontend não exige autenticação com contas reais, envio real de e-mail, persistência real ou execução contra Backend.

### Gate 2 — estabilização integrada do produto

> **Estado vigente (30/11/2026):** Gate 2 concluído na branch da PR #81, conforme `docs/development/GATE-2-INTEGRATION-RECORD.md` (Estado consolidado final; G2.7 concluída por confirmação explícita do usuário). A PR #81 permanece aberta enquanto não houver evidência de merge na `main`. Os critérios abaixo permanecem como referência histórica do escopo validado.

Após a conclusão das frentes funcionais, a estabilização global deveria validar:

- Sessão, cookies, CSRF e autorização contra Backend real.
- Persistência, respostas HTTP reais, erros, conflitos e operações transacionais.
- Jornadas E2E integradas entre aluno, plano, agenda/aula, cobrança, baixa/cancelamento, inativação e anonimização.
- Integração da publicação pública, eventos e Analytics.
- Fluxos de exportação e encerramento de conta conforme dependências normativas e operacionais.
- Acessibilidade manual complementar (teclado completo, zoom, leitores de tela e contraste) e responsividade.
- CORS, HTTPS, domínios, hospedagem, smoke tests e rollback do ambiente.

Mocks nunca serão evidência de integração operacional. Deploy continua sujeito à autorização explícita.

## 11. Comandos e ferramentas

Executar na pasta `frontend/`:

| Comando                | Finalidade                    |
| ---------------------- | ----------------------------- |
| `npm ci`               | Instalação reproduzível       |
| `npm run typecheck`    | Verificação TypeScript        |
| `npm run lint`         | ESLint                        |
| `npm run test:run`     | Testes unitários/componentes  |
| `npm run build`        | Typecheck e build de produção |
| `npm run test:e2e`     | Playwright E2E                |
| `npm run format:check` | Verificação Prettier          |

Playwright MCP pode apoiar inspeção visual e interação real no Chromium; não substitui Playwright Test, leitores de tela ou revisão humana.

## 12. Controle de progresso

Atualizar a tabela após cada entrega integrada ou mudança relevante de dependência. Estados permitidos: **Não iniciada**, **Em análise**, **Em implementação**, **Em QA**, **Aguardando dependência**, **Aguardando decisão**, **Concluída** e **Bloqueada**.

| Etapa | Frente | Estado registrado em 26/11/2026 (histórico) | Evidência/PR/commit | Próxima condição |
| --- | --- | --- | --- | --- |
| Base comum / shell | A | Concluída e integrada | PR #56; merge `79fc957146b2cae927702d1bffb24d9ac0505736`; CI aprovado | Nenhuma; preservar contrato de propriedade do shell |
| Frente A — acesso, estrutura, professor e página pública | A | Concluída e integrada no escopo Frontend | PR #62; merge `e10df8d59c18e8dc8b655da10c89bfcb2f944cf7`; CI verde no SHA `80861e2dcbd2231d803a14424d4aa1ed3e515edf` | `AppHomePage` é estrutura preparatória; Frente B conclui a prévia financeira em coordenação com C, sem reabrir A |
| B1 — Núcleo de alunos | B | Planejada; planejamento documental concluído | Auditoria e plano em `FRONTEND-FRENTE-B-PLAN.md` | Aprovar plano e iniciar implementação em branch própria |
| B2 — Contexto do aluno, histórico e plano | B | Planejada | UX01 P13–P15/P49; RF14/RF25/RF57; SPEC Aluno/Financeiro | Depende de B1 e contratos de Agenda/Financeiro |
| B3 — Ciclo de vida e privacidade do aluno | B | Planejada | UX01 P17–P19; RF15/RF39/RF40; SPEC Aluno | Implementar prévias, confirmação por senha e efeitos transversais conforme contrato |
| B4 — Operações financeiras | B | Implementada no frontend (P28 integrada ao contrato agregado; P28-01/P28-02 corrigidos) | UX01 P28–P30/P32/P50; RF22–RF24/RF42/RF58/RF59; SPEC Financeiro | Gate 1 não aprovado; Gate 2 concluído na branch da PR #81 (PR #81 aberta, sem merge); F-001 inconclusiva |
| C1–C4 — Agenda | C | Concluídas e integradas | PRs #36–#40 | Não reabrir sem evidência |
| C5 — Analytics | C | Concluída e integrada | PR #59; merge `296c55b2f572ee8b6f66f5000d8ebcdc8011fde5`; RF26–RF29; RF30 M3 | Manter escopo Analytics-only |
| C6 — QA da Agenda | C | Concluída com ressalvas e integrada | PR #60; merge `0ae7620e123fe40ed87eb166136c72642ff48f68`; correções de foco/Escape; CI integrado | Complementar a11y manual na estabilização, se ainda aplicável; integração real/G2.7 concluída na branch da PR #81 (ver registro consolidado) |
| Integração E2E global | Todas | Aguardando conclusão da Frente B e gate de estabilização | — | Executar jornada global com Backend real quando autorizado e ambiente disponível |
| Estabilização e entrega | Todas | Pendente | — | E2E integrado, acessibilidade complementar, segurança de interface e validação de hospedagem |

**Estado vigente da Frente B (30/11/2026):** B1–B5/P28 concluídas e integradas pela PR #68; Gate 1 aprovado explicitamente pelo usuário em 27/11/2026. A tabela acima preserva o planejamento/estado de 26/11/2026, anterior à conclusão e aprovação da Frente B. Gate 2/G2.7 concluído na branch da PR #81, ainda sem merge na `main`. F-001 permanece como ressalva inconclusiva; acessibilidade manual complementar é atividade independente.



## 13. Como uma IA deve retomar este plano

1. Ler este arquivo integralmente e conferir se a data/base ainda é atual.
2. Conferir a `main`, PRs abertas/merged, CI e implementação real antes de escolher a próxima tarefa.
3. Verificar o estado da Frente A, B e C; a próxima frente priorizada é B, mas iniciar implementação somente com autorização explícita.
4. Trabalhar somente na frente e na etapa delimitadas; não assumir propriedade de arquivos de outra frente.
5. Consultar UX01/UX02, A08, RN01, A09–A11, SPEC e OpenAPI aplicáveis.
6. Não inventar endpoints ou comportamentos ausentes no contrato.
7. Não declarar integração real com base em mocks ou apenas na existência de uma rota OpenAPI.
8. Não iniciar a integração do encerramento de conta enquanto a Fase 2.7 do Backend não estiver aprovada e implementada.
9. Não introduzir dependências ou abstrações sem necessidade demonstrável.
10. Não fazer merge, deploy ou alteração de infraestrutura sem autorização explícita.
11. Atualizar o quadro de progresso com evidências concretas ao concluir cada etapa.

**Estado das Frentes A, B e C:** Frente A concluída e integrada pela PR #62; Frente B (B1–B5/P28) concluída, com Gate 1 aprovado explicitamente em 27/11/2026 e integrada pela PR #68; C1–C6 concluídas e integradas pelas PRs #36–#40, #59 e #60. Gate 2 concluído na branch da PR #81, ainda sem merge na `main`. A complementação manual de acessibilidade permanece como atividade independente; não registrar o Gate 1 da Frente B como pendente. A `AppHomePage` entregue pela Frente A é a estrutura preparatória da experiência inicial, a ser completada transversalmente pela Frente B (dados financeiros) e Frente C (Agenda/Analytics); não é um dashboard independente nem uma divergência que exija reabrir a Frente A.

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
- **Ressalvas/dependências (histórico da etapa 26/11/2026, com estado vigente):** encerramento de conta permanece sujeito às dependências normativas/contratuais aplicáveis (sem fluxo artificial). Registro histórico: integração real com Backend, envio real de e-mail, persistência real e E2E integrado permaneciam pendentes para estabilização futura naquele momento. **Estado vigente:** Gate 2 concluído na branch da PR #81 (PR #81 aberta, sem merge na `main`); ver `docs/development/GATE-2-INTEGRATION-RECORD.md`. Acesso ao Notion MCP não estava disponível durante a auditoria A1; posteriormente, a equipe esclareceu que `AppHomePage` é estrutura preparatória para a composição inicial G01/P21, a ser finalizada transversalmente na Frente B, e não um dashboard separado.

### 14.6 Interpretação da página inicial e composição G01/P21

UX01/UX02 definem P21 (Agenda) como a experiência inicial do professor, composta pelo calendário e uma prévia de indicadores. Conforme esclarecimento da equipe em 26/11/2026, a `AppHomePage` entregue pela Frente A deve ser entendida como estrutura preparatória para essa composição, não como dashboard independente nem como substituição de P21. A Frente B completa os dados financeiros resumidos (total recebido no mês e cobranças em atraso), coordenando a composição com a Frente C, responsável pela Agenda e pelos indicadores de Analytics, e com o responsável pelo shell. A Agenda completa permanece em `/agenda`; a integração deve compor a experiência P21 sem duplicar a Agenda ou criar uma home paralela. Não reabrir a Frente A por essa interpretação; registrar a integração transversal como parte do trabalho B5.


## 15. Frente B — Alunos e Financeiro (planejamento documental de 26/11/2026)

> **Estado atualizado em 28/11/2026:** escopo e implementação B1–B5 + P28 integrados à `main` pela PR #68 (merge commit `30362aeb65a0cd288f5314e8910a7318f4e3d253`). Gate 1 da Frente B foi aprovado explicitamente pelo usuário em 27/11/2026, após QA final; B1–B5/P28 foram integradas pela PR #68 (merge `30362aeb65a0cd288f5314e8910a7318f4e3d253`). **Estado vigente do Gate 2:** integração real e homologação concluídas na branch da PR #81 (G2.0–G2.7; ver estado consolidado de 30/11/2026 em `docs/development/GATE-2-INTEGRATION-RECORD.md`); a PR #81 permanece aberta, sem merge na `main`. O detalhamento, as evidências e os bloqueios estão em [FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md](../docs/development/FRONTEND-FRENTE-B-DEVELOPMENT-PLAN.md).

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

- **B-DEC-01 - Decisão confirmada (histórico + estado atual):** P28 exige total recebido pela data efetiva de recebimento e situação das cobranças pelo mês de vencimento. O contrato agregado `GET /api/v1/cobrancas/resumo?mes=YYYY-MM` já está disponível no OpenAPI/main e é consumido pelo frontend. O índice composto permanece não criado e condicionado a evidência de desempenho (`EXPLAIN`), não sendo pré-requisito automático para a integração frontend. **Registro histórico:** a validação integrada do Gate 2 permanecia pendente no momento daquela decisão. **Estado vigente (30/11/2026):** Gate 2/G2.7 concluídos na branch da PR #81; PR #81 aberta, sem merge na `main`.
- **B-DEC-02 — Decisão confirmada:** P32 deve usar confirmação N3, com senha, conforme o contrato atual do OpenAPI (`POST /cobrancas/exportacao`). O OpenAPI está correto; o escopo/documentação de UX do Frontend deve ser alinhado para N3. Não remover a exigência de senha.
- G01/P21 inclui total recebido no mês e cobranças em atraso na prévia da Agenda. A Frente B fornece os dados do domínio Financeiro; a composição visual ocorre em B5, em coordenação com C e o responsável pelo shell. Esses indicadores continuam pertencendo ao Financeiro, não ao escopo de Analytics/C5.
- A `AppHomePage` é a estrutura preparatória entregue pela Frente A para a composição da experiência inicial; não é um dashboard independente nem divergência que reabra A. B5 completa a prévia financeira e coordena com C a composição G01/P21, preservando a Agenda como experiência inicial prevista no UX01.

### 15.5 Critério de conclusão da Frente B

- Todas as telas e fluxos ativos de Alunos/Financeiro mapeados e implementados, com dependências justificadas.
- Contratos respeitados, sem regra de negócio duplicada e sem endpoints inventados.
- Testes unitários/componentes por fatia e uma regressão E2E local abrangente da Frente B com mocks/fixtures.
- Responsividade a partir de 320 px, teclado, foco, semântica, mensagens acessíveis e evidências de contraste.
- Typecheck, lint, testes, build e E2E local documentados; CI verde no SHA da PR.
- Integração real com Backend foi tratada no Gate 2 (concluído na branch da PR #81; PR #81 aberta, sem merge na `main`). Gate 1 não exigia integração real; sua aprovação explícita foi concedida pelo usuário em 27/11/2026 e a implementação foi integrada pela PR #68.

### 15.6 Estado da implementação e revisão de QA (27/11/2026)

- **SHAs publicados (histórico + atual):** `0b89056`, `cdafa07`, `03c4f1f`, `e39c452`, `bd8f00d`, `0295cb2` (P28 integrada), `96af1cd625d72b70e9cfc12e61c2ae120c428b08` (rodada corretiva P28-01/P28-02, funcional), `2d0b005fda2ac5047c7461b759979e890b25da93` (rodada corretiva documental; somente docs). As correções antes descritas como locais/sem push foram posteriormente publicadas na branch/PR. Consultar `git log`/HEAD para histórico completo.
- **Implementação:** B1-B5 e P28 integrados à `main` pela PR #68 (merge commit `30362aeb65a0cd288f5314e8910a7318f4e3d253`). P28 integrada ao contrato agregado `GET /api/v1/cobrancas/resumo?mes=YYYY-MM`. P28-01/P28-02 corrigidos (atualização de resumo após baixa/cancelamento bem-sucedido; preservação de dados em erro de atualização).
- **Correções anteriores (histórico):** A→B (`46fe73a`, `b748c52`, `e69181b`), StrictMode/mountedRef (`5b818a2`), reforço de testes (`0b89056`), rodada corretiva (`cdafa07`).
- **Correções pós-auditoria (histórico; posteriormente publicadas):** F-004 foco/retorno no encerramento de plano (`129d61a`); F-001 hardening Vitest/timeout Agenda (`a7e18c3`); F-002 consolidação PageResponse/cobrança/getApiErrorMessage com reexports (`e4103d2`); F-003 `useCobrancas` com `isLoading/isRefreshing` (`ed5a75c`); F-005 validação UUID filtro aluno (`dc650c9`); F-006 remoção jargão P28 na UI (`af97f4f`).
- **Validação histórica (rodada `cdafa07`, preservada):** typecheck PASS; lint PASS (2 warnings preexistentes `LessonCreatePanel.tsx`, `ProfilePage.tsx`); `tests/alunos.test.tsx` 22 PASS; `tests/AgendaPage.test.tsx` 11 PASS; `tests/guards.test.tsx` 5 PASS; ambos juntos 16 PASS; repetições isoladas guards 3x5/5 e AgendaPage 3x11/11; `test:run` completa 25 arquivos/181 passed/1 failed (`guards.test.tsx` pending-acceptance renderizou `/app` Visão geral; rerun isolado 5/5 PASS); build PASS; E2E 22 PASS.
- **Validação corretiva mais recente (SHA funcional `96af1cd625d72b70e9cfc12e61c2ae120c428b08`, publicada):** typecheck PASS; lint PASS (2 warnings preexistentes); build PASS; testes direcionados financeiros 31/31 PASS (`useCobrancaResumo`, `financeiro-api`, `financeiro-b4`); `npm run test:run` 27 arquivos/204/204 PASS; `npx playwright test e2e/financeiro.spec.ts --reporter=list` 3/3 PASS; `npm run test:e2e -- --reporter=list` 22/22 PASS; Frontend CI PASS; Infra CI PASS (mesmo SHA). O commit documental `2d0b005` não teve CI própria evidenciada; não afirmar CI aprovada nesse SHA.
- **F-001:** causa raiz não reproduzida; falha intermitente anterior permanece registrada/inconclusiva. Não mascarar com retries/sleeps/skips/timeout global.
- **Gate 1 da Frente B (frontend com mocks/fixtures):** **APROVADO explicitamente pelo usuário em 27/11/2026**, após QA final; PR #68 integrada à `main` pelo merge `30362aeb65a0cd288f5314e8910a7318f4e3d253`. CI Frontend e Infra aprovadas no SHA funcional `96af1cd625d72b70e9cfc12e61c2ae120c428b08` (204/204 Vitest; 22/22 Playwright E2E; typecheck/build PASS; lint PASS com 2 warnings preexistentes). F-001 permanece inconclusiva como ressalva documentada, sem desfazer a aprovação explícita.
- **Gate 2 (integração real Backend):** execução e homologação concluídas na branch da PR #81 conforme registro consolidado de 30/11/2026; PR #81 ainda aberta, sem merge na `main`. Validações locais/remediações registradas; detalhes operacionais externos da G2.7 não totalmente recuperáveis neste workspace (confirmação explícita do usuário).
- **P28:** implementada no frontend, integrada ao contrato agregado, testada com mocks/fixtures fiéis ao OpenAPI. P28-01/P28-02 corrigidos. Sem validação contra Backend real.

## 16. Consolidação UI/UX — Frentes A/B/C (28/11/2026)

> **Contexto:** Etapa de consolidação/correção UI/UX em worktree dedicada `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-frontend-ui-ux-consolidation`, branch `fix/frontend-ui-ux-consolidation`, base `923711eaa09875ca921b73dde6713667a8994412` (= `origin/main` em 28/11/2026). Frontend apenas; sem Backend real; sem alteração de contrato/API; sem commit/PR/merge. Registros autoritativos anteriores preservados: R2 Frente A `compasso-bootstrap-frontend-ui-homologation-r2/frontend/DEVELOPMENT-PLAN.md` seção 16; Frente B `compasso-bootstrap-frontend-ui-homologation-frente-b/frontend/DEVELOPMENT-PLAN.md` seção 17; Frente C `compasso-bootstrap-frontend-ui-homologation-frente-c/frontend/DEVELOPMENT-PLAN.md` seção 16.
>
> **Nota histórica sobre R1:** a homologação transversal R1 (estrutura global, autenticação, layout e navegação) ocorreu antes das rodadas R2/B/C. Sua branch corretiva `fix/frontend-ui-homologation-r1` foi validada localmente, mas não gerou commit/PR/merge. Portanto, seus seis achados não são considerados incorporados ou resolvidos pela consolidação desta seção; a situação atual está registrada na Seção 17, verificada no código da `main` em `44779527bd860505b927581a27a5cb0dd3aa9a0e`.

### 16.1 Consolidação e classificação dos achados

| ID | Frente/área | Classificação final | Evidência base | Comportamento atual (nesta etapa) | Ação | Status |
|---|---|---|---|---|---|---|
| UI-R2-01 | A — Responsividade | Limitação de homologação/cobertura (parcialmente resolvida anteriormente) | R2: sem overflow horizontal em 3 viewports por complemento terminal; sem inspeção visual humana completa. | Sem nova evidência de defeito; revisão visual direcionada nesta etapa cobriu rotas principais por inspeção de código e smoke visual limitado (ver 16.4). | Nenhuma correção de produto. Manter ressalva de inspeção visual completa. | Aberto (ressalva) |
| UI-R2-02 | A — Ambiente dev `/api/v1/auth/me` Vite fallback | Observação ambiental, sem correção necessária | R2: Vite SPA fallback pode retornar HTML 200 sem backend/proxy. | Não reproduzido como defeito de produto com backend real; fora do escopo de correção UI. | Nenhuma. | Aberto (ambiental) |
| UI-R2-03 | A — Ciclo de vida aluno | Item já resolvido | R2 complementar: inativar/reativar/exportar/anonimizar exercitados com mock. | Sem evidência nova de regressão. | Nenhuma. | Resolvido (R2) |
| UI-R2-04 | A — Estados de erro | Item já resolvido | R2 complementar: 7 cenários com erro simulado, preservação/retry/sem sucesso falso. | Sem evidência nova de regressão. | Nenhuma. | Resolvido (R2) |
| UI-B-01 | B — Responsividade | Limitação de homologação/cobertura | Frente B: sem overflow horizontal por complemento terminal; sem inspeção visual/interativa MCP completa. | Sem nova evidência de defeito. | Nenhuma correção de produto. | Aberto (ressalva) |
| UI-B-02 | B — Cobertura parcial | Limitação de homologação/cobertura | Frente B: cenários críticos cobertos; remanescentes listados (erros ciclo de vida, erro resumo financeiro, paginação real, cobranças aluno vazio/erro etc.). | Cobertura não expandida exaustivamente nesta etapa; foco em defeitos confirmados/UI-B-03. | Nenhuma. | Aberto (cobertura parcial) |
| UI-B-03 | B — `/app/alunos` stale após falha de atualização | Defeito confirmado de UI/UX | Frente B: após falha na atualização, tabela stale permanecia sem indicação de desatualização; retry funcionava. | Corrigido. | Exibir aviso explícito de dados potencialmente desatualizados quando `error && data`, preservando dados e retry. | Resolvido nesta etapa |
| UI-C-01 | C — Remarcação | Item já resolvido | Complementação C: POST remarcação, sucesso, agenda atualizada, cancelar sem salvar OK. | Sem evidência nova. | Nenhuma. | Resolvido (C complementação) |
| UI-C-02 | C — Guards | Item já resolvido (ressalva de método) | Complementação C: sem auth → /login; aceite legal pendente → /app/aceite-legal. | Sem evidência nova. | Nenhuma. | Resolvido com ressalva de método |
| UI-C-03 | C — Responsividade | Limitação de homologação/cobertura | Frente C: sem overflow horizontal por complemento terminal; sem inspeção visual completa. | Sem nova evidência de defeito. | Nenhuma. | Aberto (ressalva) |
| UI-C-04 | C — Edição/falha PATCH | Item já resolvido | Complementação C: salvar/cancelar/falha PATCH confirmados. | Sem evidência nova. | Nenhuma. | Resolvido (C complementação) |

### 16.2 Correções realizadas

#### UI-B-03 — Indicação de dados potencialmente desatualizados (Alunos)

- **Arquivos:** `frontend/src/features/alunos/pages/AlunosPage.tsx`, `frontend/tests/alunos.test.tsx`.
- **Comportamento anterior:** em falha de carregamento/atualização com `error`, a página exibia “Erro ao carregar alunos” e botão “Tentar novamente”, mas mantinha a tabela de resultados anterior visível sem indicar que poderia estar desatualizada.
- **Comportamento novo:** diferencia dois estados: (1) `error && !data`: erro inicial, sem dados anteriores, mantém título/mensagem de carregamento inicial; (2) `error && data`: falha em atualização com dados anteriores preservados, exibe “Não foi possível atualizar a lista de alunos” e mensagem incluindo “Os dados exibidos podem estar desatualizados.”, mantém tabela/resultados e botão “Tentar novamente”. Após retry bem-sucedido, erro/staleness some e dados atualizados aparecem. Padrão alinhado ao Financeiro (`resumoError && resumo`).
- **Validação:** teste `UI-B-03` em `alunos.test.tsx` cobre carregamento inicial, falha em atualização posterior, preservação de resultados, indicação de desatualização, retry e remoção da indicação após recuperação.
- **Consistência aplicada:** `FinanceiroPage.tsx` recebeu ajuste equivalente para exibir "Os dados exibidos podem estar desatualizados." como texto explícito (não apenas fallback) quando `resumoError && resumo`, mantendo consistência com o padrão de staleness.

### 16.3 Revisão visual direcionada

- **Método:** inspeção de código dos componentes/telas afetadas + smoke responsivo por Playwright terminal (complemento, não MCP) com mock local em `vite preview` (porta 4177). Ausência de overflow horizontal **não** usada como aprovação visual completa.
- **Viewports alvo:** 1440x900, 768x1024, 390x844.
- **Rotas smoke (autenticado por mock):** `/app`, `/app/alunos`, `/app/financeiro`, `/agenda`, `/app/perfil`, `/app/pagina-publica`, `/app/conta`. Resultado: `hScroll=false` em todos os viewports/rotas testados.
- **Limitação:** `/login` redirecionou para `/app` no smoke porque o mock retornou usuário autenticado; telas públicas/auth deslogadas não foram inspecionadas visualmente neste smoke. Não houve inspeção visual humana completa, nem verificação interativa de modais/painéis/tabelas em todos os estados. UI-R2-01, UI-B-01, UI-C-03 permanecem abertos como ressalvas de inspeção visual.

### 16.4 Validações executadas

| Comando | Resultado | Observações |
|---|---|---|
| `npm run typecheck` | PASS | Sem erros TS. |
| `npm run lint` | PASS com warnings | 0 erros, 2 warnings preexistentes: `LessonCreatePanel.tsx` react-hooks/exhaustive-deps; `ProfilePage.tsx` react-hooks/exhaustive-deps. Não introduzidos por esta etapa. |
| `npx vitest run tests/alunos.test.tsx` | PASS | 1 arquivo, 23 testes aprovados (inclui UI-B-03). |
| `npx vitest run tests/alunos-b2.test.tsx tests/alunos-b3.test.tsx tests/alunos-api.test.ts` | PASS | 3 arquivos, 26 testes aprovados. |
| `npx vitest run tests/financeiro-api.test.ts tests/financeiro-b4.test.tsx` | PASS | 2 arquivos, 26 testes aprovados. |
| `npm run test:run` | PASS | 27 arquivos, 205 testes aprovados, 0 falhos. Warning jsdom environment performance informado pelo Vitest. |
| `npm run build` | PASS | Build ok; warning preexistente de chunk > 500kB e timings Rolldown. |
| `npx playwright test e2e/alunos.spec.ts e2e/financeiro.spec.ts --reporter=list` | PASS | 4 testes aprovados (alunos 1, financeiro 3). |

### 16.5 Limitações mantidas / pendências

- UI-R2-01, UI-B-01, UI-C-03: ressalvas de inspeção visual/responsividade interativa completa.
- UI-R2-02: observação ambiental dev (Vite SPA fallback para `/api/v1/*` sem backend).
- UI-B-02: cobertura parcial remanescente.
- Smoke visual não cobriu telas auth deslogadas (redirecionamento pelo mock) nem todos os estados interativos/modais.
- Gate 2 / integração real com Backend: **não realizada** naquela etapa (registro histórico da Etapa 16); esta etapa usou apenas dados fictícios/simulações locais. **Estado vigente:** Gate 2 concluído na branch da PR #81 (PR #81 aberta, sem merge na `main`); ver `docs/development/GATE-2-INTEGRATION-RECORD.md`.

## 17. Homologação transversal R1 — pendências e correção corretiva (28/11/2026)

> **Contexto histórico (preservado):** a R1 avaliou estrutura global, autenticação, layout e navegação em worktree dedicada. As correções foram implementadas na branch local `fix/frontend-ui-homologation-r1`, baseada no SHA `30362aeb65a0cd288f5314e8910a7318f4e3d253`, mas essa branch não teve commit, PR ou merge. Assim, os resultados anteriores eram locais/históricos e não comprovavam correção na `main`.
>
> **Verificação documental anterior:** em 28/11/2026, os seis itens foram reavaliados estaticamente no código da `main` (`44779527bd860505b927581a27a5cb0dd3aa9a0e`), sem nova bateria de testes, confirmando que permaneciam abertos.
>
> **Rodada corretiva atual:** worktree dedicada `C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-bootstrap-frontend-r1-homologation-corrections`, branch `fix/frontend-r1-homologation-corrections`, base `fd10839162ee4f495b859f78cb321a080f58a27c` (`origin/main` em 28/11/2026). Escopo restrito a UI-R1-01..06. Sem integração real com Backend, sem alteração de contrato OpenAPI/regras de negócio, sem refatoração ampla.

### 17.1 Registro dos achados e correções

| ID | Área | Achado original | Correção aplicada | Evidência de validação | Status |
|---|---|---|---|---|---|
| UI-R1-01 | Semântica / autenticação | Páginas de autenticação sem `h1` principal; `Card` renderizava título como `h2`. | `Card.tsx` ganhou prop `titleAs` (default `h2`, sem mudança visual); páginas de auth passaram a usar `titleAs="h1"` em Login, Cadastro (sucesso e formulário), Recuperação, Redefinição e Verificação (com e sem token). `AuthLayout` mantém "Área do professor" como texto de apoio, sem competir com o `h1` da página. | Vitest `tests/ui-r1-corrections.test.tsx` (6 casos de h1 nas rotas auth) PASS; `tests/auth-pages.test.tsx`, `tests/guards.test.tsx`, `tests/agenda-route.contract.test.tsx` atualizados para nível correto PASS; E2E `e2e/r1-corrections.spec.ts` confirma `h1` "Entrar" PASS. | **Corrigido e validado na branch corretiva** |
| UI-R1-02 | Acessibilidade / navegação por teclado | Ausência de skip link em `AuthLayout` e `PublicLayout`. | Adicionado skip link "Pular para o conteúdo" em `AuthLayout.tsx` e `PublicLayout.tsx`, apontando para `#conteudo-principal`; `main` recebeu `id="conteudo-principal"` e `tabIndex={-1}`. Padrão visual/foco alinhado ao `AdminLayout`. | Vitest `tests/ui-r1-corrections.test.tsx` verifica skip link, href e destino `main#conteudo-principal` em Auth e Public PASS; E2E `e2e/r1-corrections.spec.ts` foca skip link, aciona Enter e confirma foco em `#conteudo-principal` PASS. | **Corrigido e validado na branch corretiva** |
| UI-R1-03 | Autenticação / validação | Login com `noValidate` submetia campos vazios sem validação local. | `LoginPage.tsx` passou a validar campos obrigatórios antes do submit: e-mail e senha vazios geram erros por campo, associados via `Input` (`aria-invalid`/`aria-describedby`), sem chamada a `login()`; erros são limpos ao editar o campo; fluxo de autenticação para campos preenchidos preservado. | Vitest `tests/ui-r1-corrections.test.tsx` cobre ambos vazios, e-mail vazio, senha vazia, e submissão válida com chamada; verifica ausência de request em envios inválidos PASS. `tests/auth-pages.test.tsx` 7/7 PASS. E2E `e2e/r1-corrections.spec.ts` confirma sem request `/auth/login` e erros visíveis PASS. | **Corrigido e validado na branch corretiva** |
| UI-R1-04 | Verificação de e-mail / feedback | "Validando..." dependia de `tokenFromUrl`; replay de efeitos do `React.StrictMode` podia disparar POST duplicado; transição de token sem desmontagem (A→ausência, A→B) podia deixar `verifying` preso ou permitir resposta obsoleta. | `VerifyEmailPage.tsx` preserva fluxo original (manual, reenvio, feedbacks, login) e aplica correção pontual: progresso condicionado a `verifying`; auto-verificação compartilhada por token via `useRef` (`token + promise`), reutilizando a mesma requisição no replay do StrictMode; cleanup marca subscriber inativo sem invalidar operação compartilhada. Na transição para ausência de token, limpa `verifying/verified/verifyError` sem nova requisição; na transição A→B sem desmontagem, inicia operação distinta para B e ignora resposta obsoleta de A. Retry manual permanece independente. | Vitest `ui-r1-corrections.test.tsx`: StrictMode comprova 1 req HTTP em sucesso/falha; retry manual gera 2ª req distinta; unmount/token change sem atualização obsoleta; A→ausência encerra "Validando...", libera manual, ignora sucesso tardio e permite retry manual com nova req; A→B (StrictMode, sem desmontagem) gera 1 req para A e 1 para B, ignora sucesso tardio de A e exibe erro de B. E2E `r1-corrections.spec.ts` PASS. | **Corrigido e validado na branch corretiva (follow-ups aplicados)** |
| UI-R1-05 | Navegação / 404 interna | Cabeçalho do `AppLayout` caía em "Área administrativa" para rota inexistente autenticada. | `AppLayout.tsx` passou a usar fallback "Página não encontrada" / "A página solicitada não existe." para rotas não mapeadas fora de `/app/alunos/:id`; rotas válidas permanecem com títulos configurados. | Vitest `tests/ui-r1-corrections.test.tsx` confirma h1 "Página não encontrada" em `/app/rota-inexistente` e h1 "Perfil do professor" em `/app/perfil` PASS. E2E `e2e/r1-corrections.spec.ts` confirma os dois cenários PASS. | **Corrigido e validado na branch corretiva** |
| UI-R1-06 | Identificadores internos na interface | `RegisterPage.tsx`, `PrivacyPolicyPage.tsx` e `AccountPage.tsx` expunham identificadores internos (`RF35`/`RF44`) em textos visíveis ao usuário. | Removidas referências internas visíveis: cadastro preserva "O aceite formal será registrado no primeiro acesso."; Política de Privacidade remove apenas `(RF35)` preservando que a Política de Segurança da Informação ainda será incorporada antes do lançamento; Conta reescrita em linguagem de usuário preservando exportação prévia dos dados, nova autenticação por senha e confirmação explícita do encerramento, mantendo aviso de indisponibilidade e botão de encerramento desabilitado. | Vitest `tests/ui-r1-corrections.test.tsx`: RegisterPage sem `RF35` e com texto funcional; PrivacyPolicy sem `RF35` e com informação de incorporação antes do lançamento preservada; AccountPage sem `RF35/RF44`, com requisitos funcionais preservados, aviso de bloqueio presente e botão desabilitado. E2E `e2e/r1-corrections.spec.ts` confirma cadastro sem `RF35`. PASS. | **Corrigido e validado na branch corretiva** |

### 17.2 Validações executadas

| Comando | Resultado | Observações |
|---|---|---|
| `npm run typecheck` | PASS | `tsc -b --pretty` sem erros. |
| `npm run lint` | PASS com warnings preexistentes | 0 erros, 2 warnings preexistentes: `src/features/agenda/components/LessonCreatePanel.tsx` e `src/pages/professor/ProfilePage.tsx` (`react-hooks/exhaustive-deps`). Não introduzidos por esta rodada. |
| `npx vitest run tests/ui-r1-corrections.test.tsx` | PASS | 1 arquivo, 28 testes aprovados (inclui UI-R1-01..06, StrictMode, contagem explícita HTTP, transições A→ausência/A→B sem desmontagem e verificações de conteúdo visível para identificadores internos em PrivacyPolicy/Account). |
| `npm run test:run` | PASS | 28 arquivos, 233 testes aprovados, 0 falhas. |
| `npm run build` | PASS | Build de produção concluído; warning preexistente de chunk > 500 kB. |
| `npx playwright test e2e/r1-corrections.spec.ts e2e/smoke.spec.ts e2e/frente-a.spec.ts --reporter=list` | PASS | 18 testes aprovados na validação anterior (5 R1 + 2 smoke + 11 frente-a). Follow-ups UI-R1-04 e UI-R1-06 final: `npx playwright test e2e/r1-corrections.spec.ts --reporter=list` PASS (5 testes) no SHA final. |

### 17.3 Limites e observações

- Registro histórico da rodada R1: não houve integração real com Backend/Gate 2 naquela etapa; todos os testes/E2E usaram mocks locais existentes. **Estado vigente:** Gate 2 concluído na branch da PR #81 (PR #81 aberta, sem merge na `main`).
- Não houve inspeção visual humana completa. A validação de acessibilidade foi básica e automatizada (headings, skip link, foco por teclado no E2E, associação de erros por `aria-invalid/aria-describedby`).
- O timeout intermitente em `financeiro-b4.test.tsx` foi observado na suíte completa e não reproduzido no rerun isolado; não foi tratado com skip/retry/enfraquecimento.

### 17.4 Critério de encerramento da R1

Os seis itens UI-R1-01..06 foram corrigidos e validados nesta branch corretiva, com evidências automatizadas registradas acima. O encerramento definitivo da R1 depende da integração desta correção à `main` via PR revisado/mergeado e da confirmação em CI. O encerramento da R1 não depende da integração real com Backend (Gate 2). **Estado vigente:** Gate 2 concluído na branch da PR #81 (PR #81 aberta, sem merge na `main`); ver `docs/development/GATE-2-INTEGRATION-RECORD.md`.
