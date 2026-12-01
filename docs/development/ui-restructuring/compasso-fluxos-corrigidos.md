# Compasso — Fluxos corrigidos, análise unificada e revisão dos wireframes

01/12/2026 · base de análise: `main` em `331d502` · reúne a 1ª análise, a revisão 2 e os 8 wireframes do esqueleto.
Este relatório preserva o diagnóstico e as propostas originais. As decisões aprovadas posteriormente por Isaque estão consolidadas em `../UI-RESTRUCTURING-PLAN.md` e prevalecem em caso de divergência. Quadros 9 a 22 estão em `compasso-wireframes-complemento.html`.

Como ler: cada fluxo traz o **caminho correto**, as **telas** (quadro do wireframe), os **estados obrigatórios**, o **que muda no código** e **critérios de aceite** que podem virar teste.

---

## 0. Decisões que destravam o resto

| # | Decisão aprovada | Definição vigente | Entrega |
|---|---|---|---|
| D1 | Tela inicial | Início é a tela inicial, com prévias das áreas. | PR 3 |
| D2 | Modalidades independentes | Reutilizar MODALIDADE_AULA existente, adicionar estado interno ativa e gestão na seção Aulas; não criar entidade duplicada. GRUPO fora do MVP. | PR 9 (OpenAPI, SPEC, migração, backend, frontend e testes) |
| D3 | Meus dados | Área própria separada de Configurações, conforme plano principal. | PRs 3 e 7 |
| D4 | Prévia financeira | Início e Agenda mostram recebido no mês e quantidade global de cobranças atualmente em atraso; não chamar o segundo indicador de mensal. | PRs 3 e 4 |
| D5 | Semana | Semana fixa de segunda a domingo. | PR 4 |
| D6 | Dados amigáveis | Nome do aluno nas cobranças; resumo de plano/pendências na lista de alunos. Cada fluxo inclui contrato e backend na própria PR. | PR 5 Financeiro e PR 8 Alunos |
| D7 | Indicadores | Reutilizar GET /publico/indicadores, sem filtro temporal no MVP. | PR 3/4 |
| D8 | Rotas legadas | Redirects canônicos com replace, preservando deep links. | PRs 2 e 3 |
| Agenda | Sobreposição | Bloquear sobreposição de aulas do mesmo professor, inclusive entre alunos diferentes; intervalos adjacentes são permitidos. | PR 4 |
| Prévia pública | Rascunho | Compartilhar rascunho em memória entre editor e prévia; sem persistência no backend. | PR 6 |
| Navegação | Modalidades | Modalidades fica no submenu da seção Aulas, junto da Agenda. | PR 2/9 |
| Acessibilidade | Critérios ampliados | Teclado, leitor de tela, zoom 200%/400%, reflow, reduced motion, alvos de toque, axe-core e revisão manual. | PRs tocadas e gate final |
---

## 1. Problemas unificados

Severidade: **P0** quebra · **P1** atrapalha · **P2** polimento. Origem: R1 = 1ª análise, R2 = revisão 2. "Visto" = li o código nesta sessão.

### P0
| ID | Problema | Correção | Origem |
|---|---|---|---|
| N-01 | Regras de elemento fora de `@layer` (`a{color}`, `p{margin:0}`, `h1..h4{margin:0}`) vencem utilitários e `.btn-*`. `<Link className="btn btn-primary">` fica com texto da cor do fundo: "Ir para login", "Cadastrar aluno", "Conversar no WhatsApp" | Colocar de `*` até `:focus-visible` em `@layer base`. Resolve também A-01 | R2 (visto: `styles.css`, `VerifyEmailPage`, `PublicPageBySlug`) |
| A-02 | `field-input`, `skip-link`, `link-inline`, `--bg-soft` usados e nunca definidos; só `.input` existe. Inputs da Agenda sem borda | Usar `.input`/`.btn`; remover `skip-link` duplicado; trocar `--bg-soft` por `--surface-muted` | R1 |
| N-02 | Para criar a 1ª aula é preciso publicar a página (modalidade só nasce na publicação) | D2; até lá, aviso + link no painel | R2 |
| N-03 | Agenda busca página de 20 aulas; semana com mais de 20 esconde as demais | Buscar todas as páginas do período; tirar paginação do calendário | R2 |
| N-04 | Página pública sem rodapé V01g (CNPJ, aviso de medição anônima, Política, Termos) e sem a data dos valores (`valorAtualizadoEm` só está no tipo) | Rodapé conforme quadro 16 | R2 (visto) |
| PO-01 | Painel "Nova aula"/"Remarcar": `sm:grid-cols-3` olha a janela, não o painel; data cortada | Data em linha própria; início/fim lado a lado (quadro 9) | R2 |
| PO-02 | Cabeçalho no celular chega a 186 px; título "Financei…" | 56 px, sem subtítulo, Sair no menu (quadro 19) | R2 |
| A-04 | Esc fecha "Nova aula" e descarta o formulário | Confirmar descarte quando houver dados | R1 |

### P1
| ID | Problema | Correção |
|---|---|---|
| A-05 | Painel abre longe do clique; salto de scroll (≈1794 px a 1100 px) | Painel lateral fixo ≥1024 px; modal abaixo disso |
| A-06 | Semana estoura só com painel aberto abaixo de 1280 px (R2 rebaixou; não reproduzido) | Resolvido pelo painel do A-05 |
| A-07 / E-01 | Agenda em `/agenda`, restante em `/app/*`; `/app/agenda` só redireciona; layout montado duas vezes | Tudo sob `/app` (`/app/agenda`); `/agenda` redireciona |
| A-08 / E-01 | "Visão geral" é só atalhos | Virar **Início** com dados (quadro 1) |
| A-09 / V-08 | Jargão na tela: "(PATCH)", "(POST /remarcacao)", "backend valida", "Token de verificação", "Slug", "snapshot", "conforme contrato", UUID de cobrança | Reescrever em linguagem do professor (G03) |
| A-11 | Financeiro: aluno por UUID, filtro exige UUID | `alunoNome` na API e busca por nome (D6) |
| A-13 / G01 | Sem rodapé com Política na área logada | Rodapé fixo no menu e no celular |
| A-14 / P42 | Indicadores só como bloco da Agenda; sem rota nem menu | Rota `/app/indicadores` (quadro 14) |
| E-05 | Aceite legal mostra o menu completo antes do aceite | Tela focada sem menu (quadro 20) |
| E-07 | Cadastro de aluno não oferece plano (P12 pede) | Passo opcional "Plano" no cadastro (quadro 12) |
| P15 | Aba de cobranças do aluno só lê (**corrige a 1ª análise, que marcou ✅**) | Dar baixa e cancelar na ficha |
| P29 | Lista mostra tudo; sem "em atraso"; "Status" e "Situação" repetidos | Abas Em aberto / Pagas / Canceladas (quadro 6) |
| P30 | Baixa sem aluno e período; formulário longe do botão | Modal (quadro 11) |
| P50 | Falta aviso de plano mensal ativo | Texto do quadro 11 |
| P46 | Ao encerrar, o código limpa a sessão e navega para `/`; o sucesso nunca aparece | Tela final própria (quadro 17) |
| P49 | Encerrar plano sem resumo; "Editar" sempre visível | Resumo antes; "Editar" só sem cobranças |
| G01 | Só um item do menu entra no Tab | Todos os itens tabuláveis |
| V-01…V-07 | Calendário depois de filtros e 3 cards; 77 células "Sem aula"; títulos repetidos; ordenação por "ID"; tudo em cards iguais; "Não informado" repetido | Quadros 8 e 22; um estado vazio; um título por tela; remover ordenação do calendário; ocultar o vazio |

### P2
A-03 (sessão volta a `loading`: só ocorre em carga, login, aceite e "tentar de novo"; rebaixado) · P43 tema só no topo · filtro de status sem "Cancelada" · PO-03 filtros desalinhados · PO-08 exportar CSV ignora o filtro · PO-09/10 ordem e botão Publicar no editor · PO-11/12 abas e zona de risco · PO-13 largura máxima 640 px · PO-14 responsável logo abaixo da data · PO-15 agrupar cadastro do professor · PO-17 busca de alunos com comportamento único · PO-19/20 checkbox e botões padronizados · A-15 `font-display` · A-16 `AgendaPage` com 767 linhas · A-18 títulos por rota.

---

## 2. Revisão dos wireframes (quadros 1–8)

| Quadro | Está certo | Falta ou conflita |
|---|---|---|
| 1 Início | Prévia de todas as áreas; Política no menu; "Indicadores" presente | **Conflita com UX01/UX02** (Agenda é inicial): D1. "Indicadores" é texto sem link e o card diz "Ver indicadores ›" sem destino; valores são `[n]`/`[R$]` sem fonte de API definida. "+ Nova aula" no topo repete a ação da Agenda |
| 2 Conta vazia | Três passos; passo 3 desabilitado | Passo 1 depende de D2. Passo 2 junta aluno e plano, mas o plano é opcional no P12: dizer "(plano opcional)". Não diz como o passo fica "feito" |
| 3 Agenda celular | Dia por padrão (P21); faixa de indicadores; Política no fim | Faixa com 4 números ocupa muito da tela de 390 px: ficar só com Recebido e Em atraso. Falta como abrir "Menu" (quadro 19) e como mudar para semana |
| 4 Alunos | Busca + Ativos/Inativos; "criar plano" na linha | Sem estado vazio (P11) nem "busca sem resultado"; colunas Plano/Pendências dependem de D6; "Ativos/Inativos" parece botão sem estado selecionado |
| 5 Ficha | Resumo; 3 abas; área de perigo; "Agendar aula" | Falta aba **Aulas** detalhada (P14) e o fluxo de inativar/exportar/anonimizar (quadro 13); "Editar" abre o quê? (tela ou modal) não definido |
| 6 Financeiro | Um seletor de mês; Em aberto como padrão; busca por aluno | Sem **Exportar CSV mês** coerente (usar o mês da tela); sem estado vazio e erro; sem versão celular (quadro 19); falta cancelar cobrança no menu "⋯" (quadro 11) |
| 7 Página pública | Três seções na ordem do UX01; "Publicar" na prévia | Falta a prévia (quadro 15), modalidades como cadastro (quadro 18), slug e "copiar link" com estado; sem aviso "o que o visitante vê" |
| 8 Agenda semana | Calendário primeiro; painel lateral com ações | Sem faixa de indicadores (RN37); só Seg–Sáb (D5); sem "Marcar reposição" para aula cancelada; sem estado semana vazia; sem painel "Nova aula" (quadro 9) |

Quadros novos (arquivo HTML): 9 Nova aula · 10 Detalhe/cancelar/reposição · 11 Baixa e cancelar cobrança · 12 Cadastro de aluno · 13 Inativar/exportar/anonimizar · 14 Indicadores · 15 Prévia e publicação · 16 Página pública do visitante · 17 Minha conta · 18 Modalidades · 19 Menu e celular · 20 Login e aceite legal · 21 Estados globais · 22 Ajustes da Agenda semana.

Ainda sem quadro: cadastro e redefinição de senha do professor, editar aluno, Termos e Política dentro do app, tabela de alunos no celular, ficha do aluno no celular.

---

## 3. Mapa de rotas proposto

```
/                       → /login (anônimo) ou /app (autenticado)
/login /cadastro /verificar-email /recuperar-senha /redefinir-senha
/termos /politica-privacidade /p/:slug            (públicas)
/app/aceite-legal                                  (sem menu)
/app                    Início                     (D1)
/app/agenda
/app/alunos  /app/alunos/novo  /app/alunos/:id
/app/financeiro
/app/pagina-publica  /app/pagina-publica/previa    (P40/P41)
/app/aulas/modalidades                             (D2; submenu Aulas)
/app/indicadores                                   (P42)
/app/conta (Configurações)  /app/meus-dados        (D3)
/agenda → /app/agenda (redirect)
*  → 404 (G02)
```
Menu: Início · Aulas (Agenda, Modalidades) · Alunos · Financeiro · Página pública · Indicadores. Conta: Meus dados · Configurações · Sair. Rodapé: Política.

---

## 4. Fluxos corrigidos

Fluxos 1–13 seguem a numeração do UX02. F14 e F15 são novos.

### F1 — Cadastro, e-mail e primeiro acesso
**Caminho:** Cadastro (P02) → "Verifique seu e-mail" (P03) → link: confirmado / expirado / já usado (P04) → Login (P01) → Aceite legal (P08, sem menu) → **Início** (D1).
**Estados:** e-mail já cadastrado = mesma resposta neutra; reenvio com espera de 45 s e limite de 5/h; login bloqueado com mesma mensagem e tempo restante; e-mail não confirmado com "Reenviar link"; "Não aceito: encerrar conta" leva a F12.
**Código:** botão "Ir para login" visível (N-01); aceite sem menu (E-05); `RegisterPage` em grupos (PO-15); destino pós-aceite = Início.
**Aceite:** (a) toda tela de acesso tem links legíveis para Termos e Política; (b) tentativa 6 mostra tempo restante sem revelar se o e-mail existe; (c) após aceitar, a URL é `/app`.

### F2 — Recuperar senha
**Caminho:** Login → P05 → P06 (neutra, reenvio com espera) → link → P07 → login.
**Estados:** link expirado e usado têm ação própria.
**Código:** mesmo conserto de botões (N-01); textos sem "token".
**Aceite:** nenhuma mensagem diferencia e-mail cadastrado de não cadastrado.

### F3 — Aluno: cadastro e manutenção
**Caminho:** Alunos (P11) → Cadastrar (P12: dados, responsável se menor, **plano opcional**) → "Aluno cadastrado: [Agendar aula] [Ir para a ficha]" → Ficha (P13: Dados / Aulas / Plano e cobranças) → Editar (P16) · Inativar (N2) · Exportar (N3) · Anonimizar (N3).
**Estados:** lista vazia com convite; busca sem resultado com "Limpar"; menor de 18 sem responsável bloqueia; inativar mostra o resumo (aulas futuras, cobranças, plano).
**Código:** responsável logo abaixo da data (PO-14); formulário 640 px (PO-13); plano no cadastro (E-07); zona de risco (PO-11); busca com um só comportamento (PO-17); P15 ganha baixa e cancelamento; "Editar" do plano só sem cobranças.
**Aceite:** cadastrar aluno de 12 anos sem responsável falha; cadastrar com plano mensal cria o plano; da confirmação chega à Nova aula com o aluno escolhido.

### F4 — Criar e repetir aulas
**Caminho:** Agenda ou Início → Nova aula (painel, quadro 9) → aluno (campo único) → modalidade → data → início/término (60 min sugerido) → repetir semanalmente até data → resumo "N aulas" e, no plano por aula, valor e vencimento → confirmar → volta à Agenda com a aula visível.
**Estados:** sem modalidade (aviso e link para `/app/aulas/modalidades`, D2); aluno inativo não aparece; qualquer sobreposição com outra aula do mesmo professor bloqueia a operação, independentemente do aluno; horários adjacentes são permitidos; Esc/Fechar com dados pede confirmação.
**Código:** N-02, A-04, PO-01, PO-16; Agenda busca todas as páginas do período (N-03).
**Aceite:** com 25 aulas na semana as 25 aparecem; criar 8 repetições mostra "8 aulas" antes de salvar; Esc com campo preenchido não fecha sem confirmar.

### F5 — Consultar, editar, remarcar, reposição
**Caminho:** clicar na aula → Detalhe (P23) → Editar (abre P22 com dados) · Remarcar (mesma aula; cobrança pendente acompanha, paga não muda) · se cancelada: **Marcar reposição** (abre P22, aluno pré-selecionado, aula nova independente).
**Estados:** aviso RN11 (aluno avisou 24 h, reposição em até 30 dias) e RN13 (professor cancelou, repõe); o sistema não valida o prazo.
**Código:** botão "Criar reposição" vira "Marcar reposição"; textos sem PATCH/POST.
**Aceite:** remarcar não cria aula nova; reposição cria aula nova sem vínculo.

### F6 — Status e cancelamento
**Caminho:** Detalhe → Marcar dada/falta (a partir do início; alternáveis e desfazíveis; falta mantém cobrança) · Cancelar (N1) com aviso de definitivo e de cobrança paga.
**Aceite:** antes do horário de início "dada/falta" ficam indisponíveis com motivo visível; cancelar no plano por aula cancela a cobrança pendente; no mensal, não muda.

### F7 — Plano, cobrança e recebimento
**Caminho:** ficha → Plano (mensal ou por aula) → cobranças geradas → Financeiro (Em aberto) ou aba da ficha → **Dar baixa** (modal com aluno, período, valor integral, data, forma opcional) · **Cancelar cobrança** (N1; aviso de plano mensal ativo).
**Troca de plano:** encerrar plano (resumo) → cancelar cobrança antiga se couber → criar novo; o sistema não cria cobrança em período já ocupado e avisa.
**Estados:** quatro situações: paga, pendente, em atraso, cancelada; sem estorno, sem pagamento parcial.
**Código:** nome do aluno (D6); abas (P29); modal junto da linha (PO-07); baixa e cancelamento também na ficha (P15).
**Aceite:** baixa mostra aluno, período e valor; cancelar cobrança do período atual de plano mensal ativo mostra o aviso; cobrança paga não oferece cancelar.

### F8 — Exportar recebimentos
**Caminho:** Financeiro → mês na tela → Exportar CSV (confirmação, senha conforme o código atual) → arquivo; mês sem recebimentos informa e não gera arquivo.
**Código:** usar o mês do seletor único (PO-08).
**Aceite:** exportar ≠ mês visto na tela deixa de ser possível por engano.

### F9 — Editar e publicar a página pública
**Caminho:** Página pública (Apresentação → Modalidades e valores → Contatos e WhatsApp) → **Pré-visualizar** (tela própria) → **Publicar** ou **Descartar**. Sair sem publicar não altera a página no ar.
**Estados:** valores ocultos por padrão; ao mostrar valores, exibe data de atualização; slug reservado com mensagem clara; erro leva o foco ao primeiro campo.
**Código:** ordem das seções (PO-09); Publicar na prévia (PO-10); "Slug" vira "Endereço da página"; "snapshot" some.
**Aceite:** nenhuma chamada de publicação ocorre ao pré-visualizar; descartar mantém o conteúdo público.

### F10 — Visitante
**Caminho:** `/p/:slug` → apresentação, modalidades, valores se ligados → WhatsApp (mensagem pré-preenchida) → rodapé com aviso, Política e Termos.
**Estados:** 404 (V03); campos vazios ocultos; layout a partir de 320 px.
**Código:** N-01 (botão visível), N-04 (rodapé e data), V-07.
**Aceite:** o botão tem contraste ≥ 4,5:1 nos dois temas; rodapé contém CNPJ/nome, Política, Termos e o aviso de medição anônima.

### F11 — Indicadores
**Caminho:** menu Indicadores (ou card do Início) → visitas, cliques, conversão e frase em texto.
**Estados:** carregando, erro com "Tentar novamente", sem dados com orientação, valores zero.
**Escopo C5:** só esses três números; sem período; sem financeiro.
**Aceite:** a rota existe, tem item de menu e foco no título ao abrir.

### F12 — Encerrar conta
**Caminho:** Minha conta → Configurações → Zona de risco → exportar CSV (opcional) → resumo (excluído / anonimizado / mantido por lei) → senha → confirmar → **tela final** "Conta encerrada; e-mail enviado".
**Código:** hoje a sessão é limpa e a navegação vai para `/`, então a mensagem não aparece; manter a tela final antes de limpar a sessão ou levar o estado ao destino.
**Aceite:** após confirmar, o usuário vê a confirmação e não consegue voltar a rotas autenticadas.

### F13 — Sair
**Caminho:** Minha conta → Sair → Login.
**Código:** mover Sair do topo para o menu da conta (PO-02).
**Aceite:** sair no celular está a dois toques do cabeçalho.

### F14 — Primeiro uso (novo)
**Caminho:** conta nova → Início com "Três passos até a primeira aula" (quadro 2): 1 modalidade, 2 aluno (plano opcional), 3 primeira aula. O progresso é derivado dos dados reais; cada etapa oferece ação para continuar e some quando concluída. A etapa 3 só fica habilitada depois que modalidade e aluno estiverem cadastrados.
**Entrega:** onboarding completo na PR 9, junto da gestão de modalidades; o passo de aluno reutiliza o cadastro existente e o passo de aula abre a Agenda. Não duplicar cadastro nem depender da publicação pública.
**Aceite:** professor sem dados chega à primeira aula sem passar pela Página pública.

### F15 — Modalidades (novo)
**Caminho:** seção Aulas → Modalidades → Nova modalidade (nome, formato individual ou personalizado, duração e valor opcional) → lista. A gestão interna distingue ativa/inativa de publicada/não publicada; publicar continua em F9.
**Entrega:** PR 9 implementa o fluxo completo, incluindo OpenAPI, migração de MODALIDADE_AULA existente, backend, frontend e testes. GRUPO não é permitido no MVP.
**Aceite:** criar, editar ou desativar modalidade não altera a página pública até publicação explícita.

### Transversais (todo fluxo)
- Teclado: foco visível, todo item de menu tabulável (G01), "Pular para o conteúdo" único.
- Contraste ≥ 4,5:1 nos dois temas; layout a partir de 320 px; zoom 200%/400%, reflow, reduced motion e alvos de toque adequados.
- Testar labels, mensagens anunciadas por leitor de tela e gerenciamento/restauração de foco em diálogos; axe-core automatizado complementa, mas não substitui, revisão manual.
- Mensagens sem termos técnicos (G03); erro = o que houve + o que fazer.
- Confirmações N1 (simples), N2 (com resumo), N3 (com senha) em componentes únicos (G07).
- Sessão expirada (G04) leva ao login sem perder o aviso.

---

## 5. Ordem de execução sugerida

| PR | Conteúdo | Itens | Tamanho |
|---|---|---|---|
| 1 | CSS: `@layer base`, remover classes fantasmas, tokens | N-01, A-01, A-02, A-17 | pequeno |
| 2 | Layout: menu, rodapé, cabeçalho celular, títulos | G01, PO-02, A-13, A-18 | médio |
| 3 | Rotas sob `/app`, Início, aceite sem menu | A-07, A-08, E-05, D1 | médio |
| 4 | Agenda: páginas do período com limite, painel lateral, Esc, ordem dos blocos, células vazias e bloqueio de sobreposição | N-03, A-04, A-05, PO-01, PO-04–06, V-01–04, RN02 revisada | grande (fluxo vertical, incluindo backend) |
| 5 | Financeiro: modal, abas, nome do aluno, baixa na ficha e contrato/backend no mesmo PR | P15, P29, P30, P50, PO-07, PO-08, A-11, D6 | grande (fluxo vertical) |
| 6 | Página pública: prévia, rodapé V01g, ordem, textos | F9, F10, N-04, PO-09, PO-10 | médio |
| 7 | Indicadores, conta, tela final de encerramento | P42, P43, P46 | médio |
| 8 | Alunos: cadastro com plano, zona de risco, resumos de plano/pendências com contrato/backend no mesmo PR | E-07, PO-11–15, PO-17, D6 | médio (fluxo vertical) |
| 9 | Modalidades e primeiro uso, incluindo migração/API/backend | F14, F15, D2 | grande (fluxo vertical, sem PR backend separada) |
| 10 | Revisão geral: teclado, contraste, 320 px, tema escuro, E2E por fluxo | transversais | médio |

Cada PR pequeno e com teste dos critérios de aceite do fluxo tocado (Vitest para regras de tela, Playwright para o caminho completo).

---

## 6. O que atualizar no Notion

- UX01: P21 e G01 (tela inicial = Início), P43 (tema nas configurações), novo item "Meus dados", "Modalidades" como cadastro.
- UX02: sitemap e Fluxo 1 passo 8; novos F14 e F15.
- `06_JORNADAS-FUNCIONAIS-DO-FRONTEND`: checklist ainda todo desmarcado, embora C1–C4 estejam integradas.
- Registrar D2 e D6 como mudanças de contrato.

## 7. O que não foi verificado

- Renderização completa do app corrigido: nada foi implementado.
- Itens da revisão 2 (N-02, N-03, PO-01–03, parte de V-xx, P29/P30/P50) vêm do documento recebido; conferi N-01 e N-04 no código e as demais pela coerência com o que li antes. Vale reproduzir PO-01 e PO-02 no app compilado antes de corrigir.
- Tema escuro, tablet, zoom 200% e 400%.
- Boards Miro e auditoria Figma não foram lidos.
- Os wireframes são propostas, não testados com o professor.
