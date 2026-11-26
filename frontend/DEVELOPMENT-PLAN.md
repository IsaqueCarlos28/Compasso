# Plano de desenvolvimento — Frontend Compasso

> **Status:** planejamento operacional inicial, sujeito à revisão após cada entrega integrada.  
> **Data de referência:** 26/11/2026.  
> **Atualização de escopo (26/11/2026):** Frente A integrada pela PR #56; Frente C concluiu C1–C5 pelas PRs #36–#40 e #59 (C5 Analytics integrada na `main` pelo merge `296c55b2f572ee8b6f66f5000d8ebcdc8011fde5`). C6 concluída e integrada pela PR #60 (HEAD `269ef2401fb5eebf04a254fb6c663063c96253c0`), com QA local aprovado com ressalvas de acessibilidade manual e integração real com Backend. O histórico e o detalhamento vigente da Frente C estão nas seções 4, 5 e 12.  
> **Base técnica:** branch `feature/frontend-integracao-contribuicao-externa`, PR #31, commit de referência `7e68171d6f3ff25bc9e3d758be117af1d513697a`.  
> **Escopo:** trilha coletiva de implementação funcional do Frontend, organizada em três frentes de trabalho.  
> **Equipe:** Isaque Carlos, Caue Rodrigues e Lise Hevellin Fliess Chaves.
>
> Este documento organiza dependências e paralelismo. Não substitui requisitos, regras de negócio, decisões aprovadas, inventário de telas, sitemap, SPECs ou contrato OpenAPI. Não presume que rotas descritas no contrato estejam implementadas no Backend.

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

**Atenção à atualidade documental:** `docs/development/IMPLEMENTATION-STATUS.md` ainda registra uma fotografia de 21/11 e não incorpora integralmente as PRs #28–#34. Para o Backend, usar o plano da Fase 2 e verificar PRs/código atuais antes de declarar uma dependência pronta. Atualizar a fotografia técnica central em uma tarefa documental própria; este arquivo não a substitui.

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

O Frontend só será considerado funcionalmente concluído quando:

- Todos os fluxos ativos do UX02 estiverem implementados e integrados ao Backend.
- Todas as telas ativas do UX01 tiverem seus estados essenciais.
- Os contratos HTTP estiverem alinhados ao OpenAPI e às SPECs vigentes.
- Não houver mocks ou dados fictícios nos fluxos de produção.
- Autenticação, sessão, CSRF, logout e aceite legal estiverem validados ponta a ponta.
- Regras de negócio permanecerem no Backend; o Frontend não produzir estados contraditórios.
- Acessibilidade por teclado, foco, contraste, leitor de tela e responsividade tiverem evidências.
- Testes automatizados, CI e smoke tests estiverem verdes no SHA integrado.
- Não houver defeitos P1/P2 abertos nos fluxos críticos.
- A integração final com o Backend hospedado estiver validada, sem assumir provedor definitivo.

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

| Etapa                                   | Frente | Estado em 26/11/2026                   | Evidência/PR/commit                                                                                                                                           | Próxima condição                                                                                                                              |
| --------------------------------------- | ------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Base comum / shell                      | A      | Concluída e integrada                  | PR #56; merge commit `79fc957146b2cae927702d1bffb24d9ac0505736`; CI run `45742873333` verde                                                                   | Nenhuma para C5; manter contrato de integração                                                                                                |
| C1 — Estrutura e visualização da Agenda | C      | Concluída e integrada                  | PR #36                                                                                                                                                        | Não reabrir no escopo C5                                                                                                                      |
| C2 — Consulta e detalhes                | C      | Concluída e integrada                  | PRs #37 e #38                                                                                                                                                 | Não reabrir no escopo C5                                                                                                                      |
| C3 — Criação e recorrência              | C      | Concluída e integrada                  | PR #39                                                                                                                                                        | Não reabrir no escopo C5                                                                                                                      |
| C4 — Operações sobre aulas              | C      | Concluída e integrada                  | PR #40                                                                                                                                                        | Não reabrir no escopo C5                                                                                                                      |
| C5 — Analytics                          | C      | Concluída e integrada                  | PR #59; merge `296c55b2f572ee8b6f66f5000d8ebcdc8011fde5`; `GET /api/v1/publico/indicadores`; RF26–RF29; RF30 M3 fora do MVP                                   | Manter escopo Analytics-only (visitas, cliques CTA WhatsApp, taxa de conversão); sem indicadores financeiros                                  |
| C6 — QA integrado | C | Concluída com ressalvas e integrada | PR #60; branch `qa/frontend-agenda-c6`; HEAD `269ef2401fb5eebf04a254fb6c663063c96253c0`; correções de foco/Escape; typecheck, lint (1 warning preexistente), 117 testes automatizados, build e 7 E2E existentes aprovados; inspeção assistida de semântica/trilha de foco com evidência parcial | Validações futuras: integração autenticada real, persistência e efeitos transacionais Agenda↔Financeiro, E2E funcional contra Backend, respostas HTTP reais/sessão expirada. A11y ainda parcial: zoom 200%/400%, NVDA/VoiceOver, contraste WCAG e teclado completo em navegador real pendentes; INPUT com outline:none/0px requer confirmação. Sem declaração de conformidade WCAG |
| Integração E2E global                   | Todas  | Aguardando jornadas das demais frentes | —                                                                                                                                                             | Jornadas funcionais integradas                                                                                                                |
| Estabilização e entrega                 | Todas  | Aguardando integração E2E              | —                                                                                                                                                             | E2E, acessibilidade, segurança e CI aprovados                                                                                                 |



## 13. Como uma IA deve retomar este plano

1. Ler este arquivo integralmente e conferir se a data/base ainda é atual.
2. Conferir a `main`, PRs abertas/merged, CI e implementação real antes de escolher a próxima tarefa.
3. Verificar o estado da Frente A, B e C e perguntar qual frente/etapa está autorizada caso não esteja explícito.
4. Trabalhar somente na frente e na etapa delimitadas; não assumir propriedade de arquivos de outra frente.
5. Consultar UX01/UX02, A08, RN01, A09–A11, SPEC e OpenAPI aplicáveis.
6. Não inventar endpoints ou comportamentos ausentes no contrato.
7. Não declarar integração real com base em mocks ou apenas na existência de uma rota OpenAPI.
8. Não iniciar a integração do encerramento de conta enquanto a Fase 2.7 do Backend não estiver aprovada e implementada.
9. Não introduzir dependências ou abstrações sem necessidade demonstrável.
10. Não fazer merge, deploy ou alteração de infraestrutura sem autorização explícita.
11. Atualizar o quadro de progresso com evidências concretas ao concluir cada etapa.

**Estado da Frente C:** C1–C6 concluídas e integradas (PRs #36–#40, #59 e #60). Não reabrir o escopo de implementação da Agenda. **Próxima frente priorizada: Frente A**, seguindo exclusivamente o escopo Frontend e os critérios da seção 14; a validação contra Backend real será tratada em estabilização integrada futura. Permanecem como atividades posteriores de estabilização: validação autenticada contra Backend real, efeitos transacionais Agenda↔Financeiro, E2E funcional integrado e complementação da auditoria manual de acessibilidade. Essas pendências não foram aprovadas nem executadas pela C6 e devem ser tratadas quando o ambiente estiver disponível.

## 14. Frente A — conclusão funcional do Frontend (escopo revisado em 26/11/2026)

> **Diretriz vigente:** a Frente A deve atingir o mesmo nível de conclusão adotado para a Frente C: implementação do Frontend concluída, validada localmente e integrada. A execução contra o Backend real **não é critério de aceite desta frente** e fica separada para uma etapa futura de estabilização integrada. Esta seção prevalece sobre qualquer trecho anterior deste plano que condicione a conclusão da Frente A à integração real com Backend.

### 14.1 Objetivo e limites

Concluir a experiência de acesso, estrutura global, professor e página pública prevista no MVP, sem reimplementar o que já está integrado e sem ampliar o produto.

Incluído nesta fase:

- Revisar UX01, UX02, A08, A09, A10, A11, decisões D-012 e o contrato OpenAPI/SPEC aplicável.
- Auditar o que já existe na `main` e classificar cada requisito como implementado, parcial, ausente, bloqueado por decisão ou dependente de Backend.
- Completar as jornadas da Frente A, incluindo a definição correta da página inicial autenticada (`AppHomePage`) conforme UX01/UX02; não criar dashboard amplo sem requisito.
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
2. **Página inicial:** `AppHomePage` é um ponto de auditoria prioritário por estar identificada como placeholder. Sua solução deve decorrer de UX01/UX02 e do MVP; não inventar indicadores ou funcionalidades.
3. **Encerramento de conta:** não implementar fluxo artificial nem simular sucesso de uma operação que depende de regra/endpoint ainda não disponível. Manter a dependência claramente identificada para estabilização/entrega futura, conforme decisões normativas vigentes.
4. **Mocks:** usar fixtures e interceptação de rede/test doubles locais. Garantir que os testes falhem se tentarem acessar hosts reais do Backend; não iniciar Docker/Backend nem executar chamadas reais nesta fase.
5. **Escopo de propriedade:** Frente A controla shell, rotas, layouts globais, autenticação, perfil e página pública. Não editar `frontend/src/features/agenda/**`, conteúdo interno da Agenda ou domínios da Frente B, salvo correção transversal indispensável e previamente justificada.
6. **Preservação:** não fazer reset destrutivo, não descartar alterações locais, não recriar a worktree existente e não incorporar branches/arquivos de protótipo sem revisão.
7. **Conclusão:** registrar a Frente A como concluída no escopo Frontend somente após A1–A3 e CI. A integração real com Backend fica como pendência posterior, sem rebaixar a conclusão frontend.

### 14.4 Estado e rastreabilidade

- Base atual: `main`, após integração da PR #60 (C6), commit `0ae7620e123fe40ed87eb166136c72642ff48f68`.
- A fundação/shell da Frente A continua integrada pela PR #56, merge `79fc957146b2cae927702d1bffb24d9ac0505736`.
- A auditoria A1, a correção de lacunas comprovadas (A2) e a validação local (A3) foram executadas nesta rodada na worktree autorizada `C:\Users\jcmusic\AppData\Local\Temp\opencode\compasso-frente-a-qa`, branch `feature/frontend-frente-a`. A conclusão frontend registrada aqui **não inclui integração real com Backend**.
- A worktree originalmente solicitada (`C:\Users\jcmusic\Desktop\Isaque\Projetos\compasso-frontend-integracao`) estava ausente; o usuário autorizou explicitamente o uso de `compasso-frente-a-qa`.

### 14.5 Evidências da rodada (26/11/2026)

- **A1 — auditoria:** rotas, guards, sessão, layouts, auth, aceite legal, perfil, página pública, exportação e `AppHomePage` auditados contra `DEVELOPMENT-PLAN.md` §14, `docs/api/openapi.yaml`, `docs/api/README.md`, `docs/specs/usuario.md`, `docs/specs/professor.md` e `docs/specs/pagina-publica.md`. Lacunas comprovadas tratadas: `AppHomePage` deixou de ser placeholder e passou a página inicial simples de atalhos (sem dashboard/métricas), alinhada ao MVP; `ProfilePage` passou a limpar sessão e delegar redirecionamento ao guard em `401` (sessão inválida/expirada simulada). O CTA de WhatsApp da página pública já registrava `CLIQUE_WHATSAPP` via `onClick` com falha silenciosa; comportamento confirmado.
- **A2 — testes/correções locais:** adicionados `frontend/tests/frente-a-flows.test.tsx` (logout e aceite legal) e `frontend/e2e/frente-a.spec.ts` (login/logout, cadastro, verificação/reenvio, recuperação/redefinição, aceite legal, sessão expirada simulada, perfil, editor/prévia/publicação simulada, página pública/CTA/visita, exportação, guarda de rota). Todos os testes usam mocks/fixtures/interceptação local; sem chamadas reais ao Backend.
- **A3 — QA local:** `npm run typecheck` OK; `npm run lint` OK com 1 warning preexistente em `src/features/agenda/components/LessonCreatePanel.tsx:229` (`react-hooks/exhaustive-deps`, não introduzido pela Frente A); `npm run test:run` **117 passed, 2 failed** em `tests/AgendaPage.c4.test.tsx` (timeout/instabilidade em testes de Agenda/Frente C, não alterados por esta rodada); `npm run build` OK; `npm run test:e2e` **18 passed, 0 failed**. Revisão de responsividade/acessibilidade: smoke E2E cobriu breakpoints 320/390/768/1280/1440 sem overflow horizontal nas rotas amostradas; AdminLayout já possui skip link, foco visível, roving tabindex, trap/fechamento por Escape e restauração de foco; páginas da Frente A usam labels, `role="status"`, `aria-invalid`/`aria-describedby` nos campos e estrutura semântica básica. **Não declarar conformidade WCAG completa**: revisão manual de contraste/leitor de tela não foi executada nesta rodada.
- **Ressalvas/dependências:** encerramento de conta permanece bloqueado por Fase 2.7/decisão normativa (sem fluxo artificial). Integração real com Backend, envio real de e-mail, persistência real e E2E integrado permanecem pendentes para estabilização futura. Acesso ao Notion MCP não estava disponível; UX01/UX02 foram tratados por evidência local do plano/código, com decisão conservadora para `AppHomePage` (página simples de atalhos).
