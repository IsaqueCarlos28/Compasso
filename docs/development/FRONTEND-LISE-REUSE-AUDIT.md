# Auditoria de reaproveitamento — protótipo da Frente B (Lise)

**Status:** análise estática concluída; nenhuma implementação foi portada.  
**Data:** 26/11/2026.  
**Branch desta auditoria:** `docs/frontend-lise-reuse-analysis`.  
**Base da auditoria:** `main` em `bb7f7281fbf67534a05233b0bb4b782adf64f3ac` (após PR #64).  
**Branch avaliada:** `Front-end-Prototipo`, commit `a5c35df590dc2634b17601ac8887a59895b1edc8`.  
**Merge-base:** `e510946a44c6c1231ab484d06dcb237cc4f729d5`.  
**Escopo:** auditoria de código e documentação no GitHub; sem execução local, sem Docker, sem Backend real e sem alterações na branch do protótipo.

---

## 1. Parecer executivo

<aside>
**Decisão: NÃO integrar a branch inteira, NÃO fazer cherry-pick do commit e NÃO substituir a implementação atual da main.**

O protótipo tem valor como referência visual e como fonte de algumas ideias/componentes isolados. Porém, a implementação não está pronta para ser incorporada como Frente B funcional. A branch diverge substancialmente da arquitetura atual e remove código aprovado da main, incluindo autenticação, sessão, guards, layouts, Agenda, páginas públicas, serviços e testes.

A prioridade permanece: **main atual > contratos e requisitos oficiais > contribuições do protótipo**. Um common ground só deve ser aceito após demonstrar superioridade técnica e ausência de regressões.
</aside>

### Evidência de divergência

| Indicador | Resultado |
|---|---:|
| Commits exclusivos na branch do protótipo | 1 |
| Commits da main ausentes na branch do protótipo | 23 |
| Estado do compare | `diverged` |
| Arquivos frontend afetados no compare | 176 |
| Arquivos adicionados | 85 |
| Arquivos modificados | 15 |
| Arquivos removidos | 76 |
| Adições no diff frontend | 10.502 linhas |
| Remoções no diff frontend | 8.857 linhas |

A branch foi criada sobre o ancestral comum `e510946...`, anterior a 23 commits incorporados à main. O fato de o protótipo compilar ou apresentar telas não torna seguro integrá-lo: a diferença inclui remoção de componentes, regras de navegação, autenticação, Agenda e testes que hoje fazem parte da linha principal.

**Observação de atualização:** a main avançou depois do SHA usado no planejamento anterior da Frente B. Esta auditoria usa o HEAD atual consultado, `bb7f728...`, cujo commit pai é o merge `9d267856...` (PR #63) e que inclui a preparação de deploy da PR #64. A documentação de planejamento anterior deve ser lida como contexto, mas a main atual é a fonte de verdade.

---

## 2. Critérios de classificação

- **Manter da main:** código atual aprovado, proprietário de arquitetura/fluxo ou funcionalidade já entregue. Não substituir por versão do protótipo.
- **Reaproveitar da Lise:** elemento isolado com valor claro que pode ser portado sem importar a arquitetura antiga; ainda exige adaptação e testes na main.
- **Adaptar:** ideia ou parte visual útil, mas implementação/contrato precisa ser reescrito para respeitar arquitetura, UX, OpenAPI e regras.
- **Descartar:** duplicação, simulação enganosa, incompatibilidade, dado fictício acoplado à tela, ferramenta auxiliar não destinada à aplicação ou substituição de funcionalidade aprovada.
- **Não avaliado funcionalmente:** quando a evidência disponível não permite aprovar. Não equivale a aprovado.

A classificação é conservadora de propósito. “Reaproveitar” não significa copiar o arquivo inteiro.

---

## 3. Matriz de reaproveitamento — arquitetura e shell

| Arquivo/conjunto na branch do protótipo | Classificação | Fundamentação e destino |
|---|---|---|
| `src/App.tsx` | **Manter da main** | A versão do protótipo altera a composição principal e se apoia no roteador alternativo. Preservar o App atual e o shell da Frente A. |
| `src/router/hashRouter.ts` | **Descartar** | Introduz segundo mecanismo de roteamento baseado em hash, incompatível com o router atual e com a rota canônica `/agenda`. Não criar roteador paralelo. |
| `src/components/AppShell.tsx` | **Descartar como shell; adaptar ideias visuais** | Duplica header, sidebar, navegação, tema e layouts já pertencentes à Frente A. Não transportar o shell. Elementos visuais específicos podem servir de referência, se não conflitarem com AdminLayout/AppLayout. |
| `src/components/layout/AdminLayout.tsx` removido | **Manter da main** | A main possui layout administrativo e testes associados. A exclusão no protótipo é regressão estrutural. |
| `src/app/router.tsx` removido | **Manter da main** | Router atual é propriedade do shell e contém rotas/guards aprovados. |
| `src/app/guards/RequireAuth.tsx` removido | **Manter da main** | Não substituir proteção de rotas por navegação de protótipo. |
| `src/app/guards/RequireAnonymous.tsx` removido | **Manter da main** | Preservar proteção das rotas anônimas. |
| `src/app/guards/RequireLegalAcceptance.tsx` removido | **Manter da main** | Preservar bloqueio até aceite legal. |
| `src/app/providers/SessionProvider.tsx` e `sessionContext.ts` removidos | **Manter da main** | Sessão HTTP atual é parte da arquitetura de autenticação. Não introduzir estado de sessão paralelo. |
| `src/app/layouts/AppLayout.tsx`, `AuthLayout.tsx`, `PublicLayout.tsx` removidos | **Manter da main** | Os layouts atuais são a base compartilhada. |
| `src/pages/app/AppHomePage.tsx` removida | **Manter da main** | A página entregue pela Frente A é a estrutura preparatória G01/P21. Não substituí-la por uma home do protótipo. |
| `src/pages/NotFoundPage.tsx` removida | **Manter da main** | Preservar 404 e fluxo de rota inválida existentes. |
| `src/pages/auth/**` removidas (Login, Register, Recovery, Reset, Verify) | **Manter da main** | São fluxos de autenticação implementados e testados. As telas do protótipo não justificam substituição. |
| `src/pages/legal/**` removidas (Acceptance, Privacy, Terms) | **Manter da main** | Conteúdo/versões legais e fluxo de aceite não podem ser substituídos por telas genéricas. |
| `src/pages/account/AccountPage.tsx` removida | **Manter da main** | Conta/encerramento pertencem à Frente A; não reimplementar na Frente B. |
| `src/pages/professor/ProfilePage.tsx` removida | **Manter da main** | Preservar perfil atual e integração existente. |
| `src/pages/public-page/**` removidas | **Manter da main** | Editor e visualização pública já têm implementação própria; não são escopo para substituir por protótipo. |
| `src/main.tsx` | **Manter da main** | É comum às duas árvores e não deve ser trocado por conveniência. |
| `src/screens/registry.ts`, `definitions.ts`, `DynamicScreen.tsx`, `types.ts` | **Descartar como arquitetura de aplicação** | Criam um catálogo genérico de telas/blocos que duplica páginas, rotas, formulários e ações específicas. O custo de adaptar esse framework excede o de implementar módulos coesos conforme o padrão atual. Usar IDs UX01 apenas como rastreabilidade. |
| Wrappers `src/screens/P*.tsx` e `V*.tsx` | **Adaptar como referência de fluxo; descartar wrappers/rotas** | Muitos são wrappers de poucas linhas para o registry de hash. Não transportar a navegação por IDs de Figma para produção. Mapear cada jornada aos módulos/páginas reais da main. |
| `src/screens/P21-agenda.tsx`, `P22...`, `P23...`, `P25...`, `P26...`, `P27...` | **Descartar** | Reimplementam Agenda fora de `features/agenda`; a main já tem Agenda C1–C6 integrada. Não duplicar nem substituir. |
| `src/screens/aulas/DetalheDaAula.tsx` e `aulas/dados.ts` | **Descartar para esta integração** | Duplicam domínio de Agenda e dados locais. Qualquer necessidade deve ser discutida com Frente C, sem criar outro módulo de aulas. |

### Remoções da main que são bloqueadoras

O diff remove da main, entre outros:

- `frontend/src/features/agenda/**` — página, componentes, fixtures, hooks, serviços, tipos e utilitários.
- `frontend/src/services/api/account.ts`, `auth.ts`, `legal.ts`, `professor.ts`, `public-page.ts`.
- `frontend/src/types/auth.ts`, `professor.ts`, `public-page.ts`.
- `frontend/src/content/legal/versions.ts`.
- `frontend/src/components/ui/**` — Badge, Button, Card, Input, Notice, Table, ThemeToggle e barrel.
- `frontend/src/pages/**` — auth, legal, conta, perfil, público, 404 e AppHomePage.
- Guardas, providers, layouts e router.
- Testes de layout, Agenda, guards, auth, perfil/conta, página pública e contratos de rota.

Essas exclusões, por si só, impedem qualquer merge integral seguro.

---

## 4. Matriz — telas e componentes de Alunos

| Arquivo | Classificação | Achado rigoroso | Encaminhamento |
|---|---|---|---|
| `src/screens/alunos/ListaDeAlunos.tsx` | **Adaptar** | Busca/filtros e tabela são referências visuais úteis. A lista lê diretamente `ALUNOS_MOCK`, não consome serviço; não tem paginação real, loading/erro de API nem contrato de inativos. | Reimplementar a apresentação no módulo `features/alunos`, usando endpoint paginado, filtro ativo e componentes da main. |
| `src/screens/alunos/FormularioAluno.tsx` | **Adaptar** | Formulário organizado e validações iniciais aproveitáveis como referência. Data de nascimento é texto livre; não valida data civil. Responsável é apenas opcional no rótulo, sem validação condicional para menores. Exige plano, valor e vencimento no cadastro, mas o contrato de criação de aluno não cria plano. Checkbox LGPD não corresponde a campo do DTO usado. | Reescrever seguindo OpenAPI/SPEC: nome, telefone, nascimento; responsável nome+contato obrigatório para menor; plano deve ser fluxo separado; não inventar campos de consentimento no payload. |
| `src/screens/alunos/FichaDoAluno.tsx` | **Adaptar visualmente; descartar lógica** | Estado nasce de `ALUNOS_MOCK`; edição/inativação/encerramento/baixa/anonimização alteram apenas estado local. O fallback escolhe o primeiro aluno se ID não existir, o que pode exibir ficha errada em vez de 404/estado não encontrado. | Reaproveitar apenas estrutura visual após decomposição; buscar detalhe real, tratar not-found e ligar ações aos endpoints com prévia/resultado do backend. |
| `src/screens/alunos/dados.ts` | **Descartar** | Contém dados e modelos de apresentação duplicados, status em português e strings formatadas como fonte de verdade. Datas e cobranças têm períodos incoerentes entre si. | Não portar. Criar tipos DTO alinhados ao OpenAPI e fixtures fictícias em testes, não em runtime de produção. |
| `src/screens/P11-lista-de-alunos.tsx`, `P12-cadastrar-aluno.tsx`, `P13-ficha-do-aluno.tsx`, `P14...`, `P15...`, `P16...`, `P17...`, `P18...`, `P19...` | **Adaptar o mapa de jornadas; descartar roteamento** | Wrappers ligam componentes ao registry/rotas de protótipo. P12 altera array global com `ALUNOS_MOCK.push`. | Usar IDs P11–P19 para rastreabilidade de UX, mas criar páginas/rotas do módulo conforme arquitetura da main. |
| `src/screens/P49-plano-encerrar-e-novo.tsx` | **Descartar implementação; adaptar requisitos visuais** | Plano fixo de Vagner, valores e periodicidade locais; encerrar/criar só muda `useState`. Campos não representam periodicidade mensal/por aula e regras reais. | Implementar em B2 usando `GET/POST /alunos/{id}/planos`, `GET/PATCH /planos/{id}` e encerramento; aplicar regras de proteção após primeira cobrança. |

### Problemas concretos em Alunos

1. **Cadastro sem persistência:** P12 faz `ALUNOS_MOCK.push(novo)`; não chama `submitForm` nem `endpoints.createAluno`.
2. **Contrato não bate com a tela:** o formulário exige plano, valor e vencimento, enquanto o endpoint de cadastro de aluno recebe dados cadastrais/responsável. Plano é um caso de uso separado.
3. **Responsável legal incompleto:** a UI não calcula idade nem exige nome e contato do responsável para menores de 18 anos. A integração genérica espera `responsavelNome` e `responsavelContato`, mas o formulário entrega um único campo `responsavel`; portanto, mesmo ligar o submit genérico não corrigiria o mapeamento.
4. **Data inválida pode passar:** data de nascimento usa `type="text"` e valida apenas preenchimento. A SPEC exige data civil `YYYY-MM-DD` e validação por idade no backend.
5. **Edição pode impedir limpeza:** `email: dados.email || item.email` preserva o e-mail anterior quando o campo é apagado. Isso contraria JSON Merge Patch, no qual `null` limpa quando permitido.
6. **Histórico e cobranças são fabricados localmente:** P14/P15 mostram arrays estáticos em vez de consumir histórico paginado e cobranças da API.
7. **Inativação não executa RF15:** a ação muda status e plano no estado local. Não consulta prévia, não mostra contagens calculadas pelo backend, não executa a operação transacional nem apresenta o resultado efetivo.
8. **Exportação individual é apenas uma confirmação:** solicitar senha na tela não gera CSV. Não foi encontrado vínculo da ação da ficha com `POST /alunos/{id}/exportacao`.
9. **Anonimização é simulada e incompleta:** troca campos do objeto local; não consulta prévia, não envia senha/confirmar, não limpa textos livres de aulas e cobranças na transação transversal, nem respeita resposta/409 do backend.
10. **Estado anonimizado não é tratado como estado final da API:** a UI deve impedir edição, reativação e nova anonimização após a resposta real.
11. **Ações de cobrança dentro da ficha são locais:** baixa muda o status no estado local, sem data efetiva, forma de pagamento ou endpoint.
12. **Dados fictícios com aparência real:** `dados.ts` usa nomes, e-mails e telefones plausíveis e não usa o dataset contratual `exemplo.invalid` presente em `src/data/mock.ts`. Não levar esses registros ao runtime nem a screenshots públicas.

---

## 5. Matriz — Financeiro

| Arquivo | Classificação | Achado rigoroso | Encaminhamento |
|---|---|---|---|
| `src/screens/financeiro/Financeiro.tsx` | **Adaptar visualmente; descartar lógica** | Usa `COBRANCAS_MOCK` e `RESUMO_FINANCEIRO`; filtros, baixa e cancelamento são locais; exportação exibe sucesso sem arquivo. | Reimplementar em `features/financeiro` consumindo serviços e estados reais. |
| `src/screens/financeiro/dados.ts` | **Descartar** | Cobranças e resumo fixos, status em strings de apresentação, sem relação comprovada entre agregados e registros. | Criar fixtures por contrato nos testes; não usar totais fixos na aplicação. |
| `src/screens/P28-visao-geral-do-mes.tsx`, `P29...`, `P30...`, `P32...`, `P50...` | **Adaptar mapa de jornada; descartar wrappers** | Wrappers apenas abrem Financeiro com modal/filtro inicial e valores de aluno codificados. | Manter rastreabilidade UX, não navegação/estado do protótipo. |
| `src/screens/P49-plano-encerrar-e-novo.tsx` | **Descartar implementação** | Simulação de plano não respeita endpoints nem invariantes financeiros. | Tratar em B2 conforme SPEC. |

### Problemas concretos em Financeiro

1. `darBaixa()` e `cancelarCobranca()` só chamam `setCobrancas`; não há chamada aos endpoints.
2. O resumo `RESUMO_FINANCEIRO` é constante; não acompanha filtro, mês ou cobranças.
3. A seleção de período é texto fixo (agosto/julho/junho de 2026), não mês `YYYY-MM` selecionável e enviado à API.
4. P28 mistura um resumo estático com lista mockada; não respeita as duas bases temporais distintas exigidas pela SPEC: total recebido pela data efetiva de recebimento e situação das cobranças pelo vencimento no mês.
5. A agregação mensal depende da rota agregada futura definida em B-DEC-01. Não calcular total varrendo páginas nem usar o resumo fixo como substituto.
6. A baixa usa `defaultValue="Hoje"` em campo texto, não data civil controlada; o valor não é conectado à função local nem ao endpoint.
7. A ação de baixa local altera status sem validar se cobrança está pendente, sem conferir valor integral e sem exibir erro/409.
8. Cancelamento local não consulta nem aplica a regra de que cobrança paga é final e não pode ser cancelada, nem apresenta o tratamento de cobrança mensal cancelada imutável.
9. **P32 está incorreta:** modal marcado como N2, não pede senha e não está ligado ao `submitForm`; o botão apenas fecha o modal e mostra “Arquivo ... gerado com sucesso”. A decisão vigente é N3 com senha conforme `POST /cobrancas/exportacao`. Não remover a senha nem rebaixar o nível.
10. O helper genérico `submitForm` possui caso para P32 que chama exportação com `mes` e `senha`, mas o componente especializado Financeiro não usa esse helper; portanto esse caso de integração não prova que a tela esteja integrada.
11. O exportador do protótipo não escolhe mês real, não envia senha e não faz download.
12. P50 usa confirmação N1, o que é coerente com o nível documentado, mas o clique ainda executa somente mutação local; a confirmação visual isolada não comprova integração.
13. Não há tratamento operacional de loading, erro RFC 9457, 401/403/404/409, repetição segura ou sucesso vindo do backend nas ações especializadas.

---

## 6. Componentes isolados que podem ser aproveitados

| Arquivo | Classificação | Condições obrigatórias |
|---|---|---|
| `src/components/DataTable.tsx` | **Reaproveitar como referência / possível adaptação** | Comparar com UI atual; manter acessibilidade, estados vazios, paginação, ordenação e responsividade necessários. Não substituir tabela compartilhada sem testes de regressão. |
| `src/components/Fields.tsx` | **Reaproveitar como referência / possível adaptação** | A ideia de campos tipados com label/hint/error é boa. Antes de copiar, comparar com `components/ui/Input` e padrões existentes; garantir `aria-describedby`, associação de erros, required, autocomplete e teclado. |
| `src/components/Modal.tsx` | **Adaptar, não copiar integralmente** | Implementa Escape e foco inicial, mas não demonstra focus trap nem restauração do foco ao elemento que abriu o diálogo. A main já tem trabalho de acessibilidade/fechamento em Agenda; revisar contra o padrão existente antes de reutilizar. |
| `src/components/Screen.tsx`, `ScreenTabs.tsx` | **Descartar** | Dependem do modelo genérico de screens/rotas por Figma. Abas podem ser reproduzidas no módulo usando padrões existentes. |
| `src/components/StatusBadge.tsx`, `statusTone.ts` | **Adaptar** | O conceito de mapear status para tom é reutilizável, mas status/API devem continuar tipados pelo domínio, sem transformar strings localizadas em estados de negócio. |
| `src/components/ThemeToggle.tsx` | **Manter da main** | Existe alternador de tema na main. Não duplicar. |
| `src/theme/ThemeProvider.tsx`, `theme-store.ts`, `tokens.ts` | **Manter da main / descartar duplicação** | A main já tem `useTheme`. Não criar segundo provider/store. Tokens visuais podem ser comparados e eventualmente incorporados de forma pontual. |
| `src/utils/format.ts` | **Reaproveitar seletivamente** | Helpers puros podem ser úteis após revisão de timezone, locale, moeda, nulos e consistência com utilitários existentes. |
| `src/styles.css` | **Adaptar seletivamente** | Não substituir CSS global. A versão protótipo altera tipografia, cores, estrutura do shell e estilos globais; extrair apenas tokens/classes necessários após comparação com tema e acessibilidade da main. |
| `src/data/mock.ts` | **Reaproveitar apenas como fonte para fixtures de teste** | Usa tipos de domínio e dados `.invalid`, mas não deve ser importado como fonte de produção. Adaptar datas/estados para casos coerentes e isolados. |
| `src/screens/types.ts`, `definitions.ts` | **Descartar como runtime; consultar como inventário auxiliar** | Definições são acopladas ao DynamicScreen e podem conter cópias de conteúdo/fluxos. Requisitos oficiais e OpenAPI prevalecem. |
| `src/screens/DynamicScreen.tsx` | **Descartar** | Renderizador genérico de forms/tables/actions mistura dados mock e lógica de navegação. Não é substituto para componentes de domínio com tipagem e testes. |

### Observações de acessibilidade dos componentes

- Modal: o foco vai para “Fechar” e Escape fecha; não foi identificado controle de foco dentro do diálogo nem retorno do foco ao acionador. Não aprovar como modal acessível completo.
- Campos: há labels e `aria-invalid` nos componentes genéricos, mas isso não valida automaticamente todos os formulários especializados.
- Lista: existe label oculto para busca e `aria-pressed` nos filtros; isso é positivo, mas não cobre navegação por teclado, paginação, feedback de carregamento/erro ou tabela em estados reais.
- Não foi executada auditoria manual WCAG nem comparação visual pixel-perfect com o Figma nesta etapa.

---

## 7. Serviços HTTP e contratos

### O que existe no protótipo

- `services/api/client.ts`: cliente HTTP com cookies, CSRF e tratamento de Problem Details.
- `services/api/endpoints.ts`: métodos para auth, perfil, alunos básicos, planos (consulta), cobranças, baixa/cancelamento e exportação mensal.
- `services/api/integration.ts`: adaptadores para alguns formulários genéricos e `loadRemoteRows`.
- `services/api/mode.ts`: alternância baseada em `VITE_API_BASE_URL`.

### O que a inspeção mostrou

| Capacidade | Situação no protótipo |
|---|---|
| Cliente HTTP central | Existe; comparar e preservar o cliente atual da main como autoridade. |
| GET lista de alunos | Existe método, mas as telas especializadas de Alunos não o consomem. |
| POST aluno | Existe método e caso em `submitForm`, mas P12 especializado faz `ALUNOS_MOCK.push`; além disso, o mapeamento de responsável não corresponde ao formulário. |
| GET detalhe aluno | Existe método, mas FichaDoAluno usa mock local. |
| PATCH aluno | Existe método/caso genérico, mas edição especializada altera estado local e o mapeamento não preserva corretamente a semântica de limpar campos. |
| Histórico paginado | Não foi encontrado método correspondente em `endpoints.ts`. |
| Prévia/execução de inativação | Não foram encontrados métodos/casos correspondentes. |
| Exportação individual de aluno | Não foi encontrada integração na ficha. |
| Prévia/execução de anonimização | Não foram encontrados métodos/casos correspondentes. |
| Reativação | Método existe, mas não foi demonstrado fluxo de tela ligado a ele. |
| GET/POST planos | Apenas consulta aparece no endpoint; não há fluxo completo de criação/edição/encerramento. |
| Agregação financeira mensal | Não existe; a rota depende de implementação futura no Backend conforme B-DEC-01. |
| GET cobranças | Existe método simples por mês; a tela Financeiro não o consome. |
| Baixa de cobrança | Método/caso genérico existe, mas o modal especializado só altera mock local. |
| Cancelamento | Método e confirmação genérica existem, mas o modal especializado só altera mock local. |
| Exportação mensal | Método/caso genérico envia mês e senha, mas o modal especializado não pede senha nem usa o caso. |

**Conclusão de integração:** a presença de uma camada HTTP e de testes unitários para adaptadores não comprova integração das telas. A maior parte das telas especializadas B1–B4 permanece desconectada e simulada.

### Contratos que a implementação correta deve observar

Fonte de verdade: `docs/api/openapi.yaml`, `docs/api/README.md`, `docs/specs/aluno.md`, `docs/specs/financeiro.md` e `frontend/FRONTEND-FRENTE-B-PLAN.md` na main.

- Aluno: GET lista paginada, POST cadastro, GET detalhe, PATCH JSON Merge Patch, histórico paginado, prévia e execução de inativação, reativação, exportação individual, prévia e execução de anonimização.
- Plano: GET/POST por aluno, GET/PATCH por ID, encerramento.
- Cobrança: GET lista/detalhe, baixa, cancelamento, exportação mensal com mês e senha.
- Não existe POST de cobrança avulsa no MVP.
- A autorização por professor vem da sessão; não aceitar professorId como mecanismo de autorização.
- Erros RFC 9457 e status 400/401/403/404/409 devem ser traduzidos para mensagens úteis sem mascarar conflitos.
- Requisições mutáveis devem usar cliente central, cookies e CSRF.
- Não inventar contrato agregado mensal antes da rota do Backend.

---

## 8. Documentação, configuração e ferramentas

| Arquivo | Classificação | Fundamentação |
|---|---|---|
| `frontend/.audit/compare.mjs` | **Descartar do produto** | Script auxiliar de comparação; não é código de aplicação. |
| `frontend/.audit/compare2.mjs` | **Descartar do produto** | Mesmo motivo. |
| `frontend/.audit/diagnose.mjs` | **Descartar do produto** | Script auxiliar; não há justificativa para integrar na aplicação. |
| `frontend/.audit/shoot.mjs` | **Descartar do produto** | Script auxiliar; não integrar sem necessidade documentada e revisão de caminhos/ambiente. |
| `frontend/FIGMA-SCREENS.md` | **Adaptar parcialmente** | Inventário de frames pode servir como referência. Declarações de integração precisam ser corrigidas: o documento diz que telas de alunos/financeiro se conectam, mas as implementações especializadas examinadas não usam a integração genérica. |
| `frontend/README.md` | **Manter da main; aproveitar somente informações verificadas** | Não substituir documentação atual por instruções do protótipo. |
| `frontend/DEVELOPMENT-PLAN.md` removido | **Manter da main** | A remoção elimina plano atualizado e estado das frentes. |
| `frontend/FRONTEND-FRENTE-B-PLAN.md` | **Manter da main** | É o plano oficial de B e não está presente na branch do protótipo. |
| `frontend/AGENTS.md` | **Manter da main** | O arquivo comum reforça stack, contrato e regras corretas; seguir as instruções atuais da main. |
| `.env.example` | **Adaptar após comparação** | Não copiar cegamente nomes/valores. Manter somente variáveis necessárias, sem segredos e coerentes com Vercel/Render. |
| `package.json`, `package-lock.json` | **Manter da main; não transportar alterações sem justificativa** | Não foi demonstrada necessidade de dependências novas para reaproveitar componentes. O lockfile foi alterado. Preservar versões/CI aprovados e revisar qualquer delta isoladamente. |
| `eslint.config.js`, `tsconfig.json`, `vite.config.ts` | **Manter da main; adaptar apenas se houver motivo técnico** | Alterações de configuração podem enfraquecer checks ou mudar resolução/build. Exigir diff e execução completa antes de qualquer adoção. |
| `index.html` | **Manter da main; adaptar pontualmente** | Mudanças de título/meta/fontes não justificam substituir a configuração existente. |
| `e2e/smoke.spec.ts` | **Descartar como substituto da suíte atual** | Smoke cobre login, tema e entrada na Agenda; não cobre CRUD de alunos, plano, privacidade, financeiro ou persistência. |
| `frontend/tests/client.test.ts`, `integration.test.ts`, `screens.test.tsx` | **Adaptar como ideias/testes unitários; não substituir suíte main** | Testes de client/adaptadores podem ser úteis. Os testes de integração mockam endpoints; não provam integração real nem comportamento das telas especializadas. |
| Testes removidos da main | **Manter da main** | Não remover testes de Agenda, auth, guards, layout, perfil/conta, página pública e contratos de rota. |

### Sobre as declarações do documento Figma

O `FIGMA-SCREENS.md` afirma que integração é ativada por `VITE_API_BASE_URL` e descreve telas de Alunos/Financeiro como ligadas ao backend. Isso é parcialmente verdadeiro para os adaptadores genéricos, mas **não corresponde ao comportamento das telas especializadas auditadas**. Em particular, P12, FichaDoAluno e Financeiro executam mutações locais. O documento precisa distinguir explicitamente:
1. endpoint/helper existente;
2. componente que realmente chama o helper;
3. teste unitário do helper;
4. integração end-to-end com Backend real.

Não declarar uma tela integrada com base apenas nos itens 1 ou 3.

---

## 9. Cobertura de testes e qualidade — o que foi e não foi provado

### Evidências encontradas

- O smoke E2E da branch visita login, alterna tema e abre a Agenda.
- `screens.test.tsx` verifica registry e algumas interações de navegação/formulário genérico.
- `integration.test.ts` mocka `endpoints` e testa adaptadores como login, baixa/cancelamento genéricos e carregamento remoto.
- Não foi identificado um conjunto de testes de tela que valide CRUD real de Alunos ou fluxos financeiros especializados.
- Não há evidência de CI/checks para o commit do protótipo na auditoria anterior (status vazio).
- A auditoria atual foi estática via GitHub; não executou npm install, typecheck, lint, unit tests, build ou Playwright.

### Portanto, não declarar

- que o protótipo está integrado ao Backend;
- que CRUD de alunos persiste;
- que baixa/cancelamento altera dados reais;
- que exportação gera CSV;
- que anonimização/inativação cumpre regras;
- que telas B1–B4 passaram E2E;
- que responsividade/a11y foram aprovadas;
- que a branch está pronta para merge.

A ausência de execução local não prova que o código falha em typecheck/build; significa que esses resultados **não foram verificados nesta auditoria**.

---

## 10. Matriz consolidada de decisão por domínio

| Domínio | Decisão | O que preservar | O que pode ser aproveitado | O que não pode entrar |
|---|---|---|---|---|
| Shell/rotas/auth/sessão | **Manter main** | App, router, guards, providers, layouts, páginas e testes atuais | Apenas referências visuais isoladas | AppShell/hashRouter/registry alternativos e exclusões da main |
| Agenda | **Manter main** | `features/agenda/**`, APIs, testes e rota `/agenda` | Eventual detalhe visual não conflitante, após revisão de C | P21 paralelo, dados de aula mock e telas duplicadas |
| Alunos B1 | **Reimplementar na arquitetura main** | Cliente API, tipos e convenções existentes | Layout da lista, estrutura do formulário, composição da ficha, tabela/campos | Mutação de mocks, formulário atual sem regras, estado local como persistência |
| Alunos B2 | **Reimplementar** | Contratos/specs e integração com Agenda | Estrutura visual das abas/histórico/plano | Histórico/cobranças fictícios e P49 local |
| Alunos B3 | **Reimplementar com rigor elevado** | Regras RF15/RF39/RF40 e endpoints | Aparência de modais/avisos como referência | Inativação/exportação/anonimização simuladas |
| Financeiro B4 | **Reimplementar** | SPEC financeira, OpenAPI e decisão B-DEC-01/B-DEC-02 | Layout da tabela, filtros e cards como referência | Resumo fixo, operações locais, exportação N2 sem senha |
| Componentes UI | **Comparar antes de portar** | UI kit da main | DataTable, Fields, Modal, StatusBadge, utilitários, tokens selecionados | Duplicar Button/Input/Badge/Table/ThemeToggle ou trocar o kit sem testes |
| Documentação Figma | **Adaptar** | Planejamento e contratos da main | Inventário de frames e referências visuais | Alegações não comprovadas de integração e cobertura |

---

## 11. Plano recomendado de portabilidade

### Fase 0 — Preparação (obrigatória)
1. Manter `Front-end-Prototipo` intacta.
2. Trabalhar somente em branch criada a partir da main atual.
3. Usar o plano `frontend/FRONTEND-FRENTE-B-PLAN.md` como escopo.
4. Confirmar com o proprietário do shell as rotas e o ponto de integração, sem editar arquivos globais unilateralmente.
5. Não copiar framework genérico de telas.

### Fase 1 — B1 (primeira fatia)
1. Criar `features/alunos` seguindo a coesão de `features/agenda`.
2. Definir DTOs/types a partir do OpenAPI atual.
3. Criar serviço dedicado sobre o cliente HTTP central.
4. Implementar lista paginada, busca por nome, filtro ativo/inativo, loading, erro, vazio e retry.
5. Implementar cadastro sem plano acoplado; responsável legal com nome+contato condicional à idade.
6. Implementar detalhe/ficha com estado not-found e sem fallback para primeiro aluno.
7. Implementar edição parcial com JSON Merge Patch e capacidade de limpar campos permitidos.
8. Portar visual seletivo após o fluxo funcionar sobre fixtures contratuais.
9. Testar comportamento, acessibilidade dos formulários e regressões.

### Fase 2 — B2
- Histórico paginado real.
- Consulta e gestão de plano nos limites da SPEC.
- Exibição de cobranças do aluno sem duplicar o domínio Financeiro.
- Tratar estado sem plano, sem histórico e sem cobrança.

### Fase 3 — B3 (sensível)
- Prévia e execução de inativação com contagens do backend e confirmação N2.
- Reativação sem recriar aulas/plano.
- Exportação individual CSV com senha.
- Prévia e execução de anonimização com senha e confirmação explícita; apresentar campos removidos/registros preservados.
- Tratar 409/estado final e não simular sucesso local.

### Fase 4 — B4
- Listagem/filtros reais.
- Baixa integral com data e forma opcional.
- Cancelamento apenas quando permitido.
- Exportação mensal N3 com senha.
- P28 só depois da rota agregada do Backend; não calcular total com páginas de cobranças.

### Critério de aceite de cada fatia
- Typecheck, lint, testes unitários/componentes, build e E2E local.
- Mocks/fixtures fiéis ao contrato, sem chamadas reais no Gate 1.
- Loading/erro/vazio/sucesso/401/403/404/409 relevantes.
- Testes que comprovem a ligação tela → hook/serviço → endpoint mockado.
- Responsividade e acessibilidade revisadas.
- Nenhum teste existente removido ou enfraquecido para passar.
- CI verde.
- Gate 2 separado para integração com Backend real e persistência.

---

## 12. Bloqueios para aprovação de qualquer portabilidade

Um item do protótipo só pode ser aceito se todos forem verdadeiros:

1. Não remove nem substitui implementação aprovada da main.
2. Não cria segundo router, shell, provider, cliente HTTP ou modelo de domínio.
3. Não contradiz OpenAPI, SPECs, UX01/UX02, decisões registradas ou plano B.
4. Não usa mocks/runtime local para simular persistência ou sucesso de operação.
5. Não duplica regras de negócio do backend nem calcula dados agregados que pertencem ao backend.
6. Tem estados de carregamento, erro, vazio e conflito tratados.
7. Tem testes próprios e não reduz cobertura existente.
8. Passa typecheck, lint, testes, build e E2E.
9. Mantém acessibilidade por teclado/leitor de tela e responsividade.
10. A superioridade em relação à solução atual é demonstrada por evidência, não apenas preferência visual.

Se qualquer condição falhar, classificar como **adaptar** ou **descartar**, nunca como portabilidade direta.

---

## 13. Limitações desta auditoria

- Foi feita leitura estática de arquivos e diff via GitHub; não houve checkout local.
- Não foram executados comandos npm nem testes.
- Não foi feita comparação visual automatizada ou pixel-perfect com o arquivo Figma.
- Não foi executado Backend, Docker ou banco.
- Não foi validada integração operacional com Render/Vercel.
- A auditoria não avalia autoria, esforço individual ou intenção; avalia apenas o estado técnico observável da branch.
- O protótipo pode conter valor visual não capturado por inspeção estática. Isso justifica uma revisão visual seletiva posterior, mas não altera o parecer de integração.

---

## 14. Conclusão final

**A branch `Front-end-Prototipo` não deve ser integrada diretamente.** Ela é uma referência visual/funcional preliminar, não uma implementação Frente B pronta para a arquitetura atual.

A contribuição de maior valor está na organização visual de lista, formulário, ficha, tabela, filtros, cards e modais. Mesmo esses itens devem ser portados como padrões ou componentes isolados, depois de comparados com o UI kit e os fluxos da main.

A implementação de Alunos e Financeiro deve ser construída na main atual, seguindo os módulos, serviços, tipos, rotas e contratos oficiais. A primeira entrega deve ser B1; B2, B3 e B4 seguem o plano existente. A main continua sendo a autoridade em caso de divergência.

**Status de aprovação:** protótipo não aprovado para merge; portabilidade seletiva autorizada somente item a item após revisão; nenhuma implementação portada nesta branch de auditoria.
