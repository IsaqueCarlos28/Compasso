# Segunda auditoria — revisão adversarial da portabilidade da Frente B

**Tipo:** auditoria independente de reforço, com tentativa explícita de refutar e corrigir a auditoria anterior.  
**Data:** 26/11/2026.  
**Branch de documentação:** `docs/frontend-lise-reuse-analysis`.  
**Branch avaliada:** `Front-end-Prototipo`, commit `a5c35df590dc2634b17601ac8887a59895b1edc8`.  
**Main comparada:** `bb7f7281fbf67534a05233b0bb4b782adf64f3ac`.  
**Auditoria anterior:** `docs/development/FRONTEND-LISE-REUSE-AUDIT.md`, commit `27e26180101c4e8c7929521a1391dac2009d9142`.  
**Método:** leitura direta de componentes, wrappers, registry, serviços, testes, SPECs, OpenAPI e plano atual. Sem checkout local, sem execução de npm, sem browser/Figma, sem Backend/Docker e sem alteração na branch do protótipo.

---

## 1. Resultado da revisão adversarial

### Veredito

A conclusão estrutural da primeira auditoria **se mantém**: a branch não deve ser integrada inteira e a main deve continuar sendo a base da Frente B.

Entretanto, a primeira auditoria foi **generosa demais ao chamar alguns componentes de “reaproveitáveis”**. Após comparar o código deles com o UI kit que já existe na main, a classificação mais precisa é:

- **Reaproveitar código diretamente:** nenhum componente visual da Lise está aprovado para cópia direta neste momento.
- **Reaproveitar como referência visual/estrutural:** lista, formulário, ficha, tabela financeira, cards de resumo e composição de plano.
- **Adaptar conceitos, reimplementando:** campos de formulário, badges de status, modais, abas, filtros e feedbacks.
- **Descartar como implementação:** lógica de estado mock, adapters genéricos acoplados a IDs de Figma, framework de screens, dados de runtime e cópias do shell.

Isso não significa que o protótipo não tenha valor. Significa que o valor principal é **design de tela e fluxo**, não infraestrutura pronta para a main.

### Correções e aprofundamentos em relação à auditoria anterior

1. **DataTable:** a primeira auditoria sugeriu reaproveitar como referência/possível adaptação. A revisão comparativa mostra que a main já possui componentes semânticos de tabela (`Table`, `TableHead`, `TableBody`, `TableRow`, `Th`, `Td`). O `DataTable` da Lise é mais limitado e deve ser classificado como **não portar**; no máximo, consultar o arranjo visual da tabela.
2. **Fields:** a main já possui `Input` com `useId`, `aria-describedby` e associação explícita de texto de ajuda/erro. O `Fields.tsx` da Lise não associa o texto de erro/ajuda ao controle por `aria-describedby` e gera IDs a partir do rótulo, com risco de colisão. **Não portar**.
3. **Modal:** a primeira auditoria identificou corretamente lacunas de acessibilidade, mas faltou comparar o padrão existente. O painel de detalhes da Agenda já implementa foco inicial e fechamento por Escape, e o shell tem gestão de foco/teclado para menu móvel. O Modal da Lise não é base suficiente para um componente compartilhado; **reimplementar se necessário**, usando os requisitos de acessibilidade do produto.
4. **Integração B:** a revisão do `registry.ts` confirma que as telas B especializadas são registradas diretamente como componentes próprios. Assim, os casos P12/P16/P30/P32/P50 nos helpers genéricos não são chamados por essas telas. Os testes de `integration.ts` validam os helpers isoladamente, não a ligação dos componentes de Alunos/Financeiro com a API. Esta é uma evidência mais forte que a conclusão anterior.
5. **Ações de privacidade:** P17/P18/P19 também renderizam `FichaDoAluno`, que altera estado local. Não há fallback para o helper genérico nesses componentes.
6. **Financeiro:** além dos totais fixos, há um defeito adicional: ações selecionam cobrança por nome do aluno, não pelo ID da cobrança. Havendo duas cobranças do mesmo aluno, o modal pode operar sobre a primeira correspondência, não necessariamente a linha clicada.
7. **P32:** a tela especializada apresenta N2 e “sucesso” local sem chamar exportação. A presença de um helper genérico que pede senha não corrige a tela, porque o componente registrado não o chama.

---

## 2. Evidência arquitetural e conectividade real

### 2.1 O registry liga as telas B aos componentes especializados

Em `frontend/src/screens/registry.ts`, as entradas P11–P19 e P28–P32/P49/P50 são mapeadas para componentes concretos:

- P11 → `P11ListaDeAlunos`
- P12 → `P12CadastrarAluno`
- P13 → `P13FichaDoAluno`
- P14/P15/P16/P17/P18/P19 → wrappers de `FichaDoAluno`
- P28/P29/P30/P32 → wrappers de `Financeiro`
- P49 → `P49PlanoEncerrarENovo`
- P50 → wrapper de `Financeiro`

Os wrappers P14–P19 são essencialmente atalhos para abrir aba/modal na mesma ficha; P29/P30/P32/P50 fazem o mesmo com Financeiro.

**Consequência:** não basta apontar para os helpers de integração existentes e presumir que as telas passarão a usar API. A implementação atual dos componentes especializados não os chama.

### 2.2 Os helpers de API são reais, mas a cobertura é parcial e desacoplada

O protótipo contém métodos para:
- listar, criar, consultar e editar aluno;
- reativar aluno;
- consultar planos do aluno;
- consultar cobranças;
- baixar/cancelar cobrança;
- exportar CSV mensal de cobranças.

Mas não contém métodos equivalentes para:
- histórico paginado do aluno;
- prévia e execução da inativação;
- exportação CSV individual do aluno;
- prévia e execução da anonimização;
- criar plano;
- editar plano;
- encerrar plano;
- agregação financeira mensal.

A tela especializada não usa nem mesmo os métodos que existem.

### 2.3 Os testes não demonstram integração de tela

`frontend/tests/integration.test.ts` mocka o módulo `endpoints` e chama diretamente `submitForm`, `confirmIntegration` e `loadRemoteRows`. Não renderiza P11–P19 nem Financeiro para provar que os componentes chamam os helpers.

O teste de baixa/cancelamento prova que o adaptador consegue chamar métodos mockados quando recebe um ID. Não prova que o modal especializado envie o ID da linha selecionada. O teste de lista remota prova o mapeamento do helper, não que a lista visível use essa resposta.

**Classificação correta:** testes unitários de adaptadores HTTP, não testes de integração funcional das telas.

### 2.4 Fallback local mascara ausência ou falha da API

O desenho de `integration.ts` retorna `null` quando:
- `VITE_API_BASE_URL` não está configurada;
- a operação não tem caso implementado;
- falta um ID necessário;
- o helper decide que não há integração aplicável.

Em `DynamicScreen.tsx`, `null` é tratado como caminho local: navega para o destino de sucesso ou usa os dados locais. `loadRemoteRows` também retorna `null` ao capturar erros; a tabela então usa `getTableRows` como fonte local.

Esse modo demonstração pode ser útil para protótipo, mas torna impossível interpretar “a tela funcionou” como evidência de persistência. Em alguns fluxos, um helper ausente não diferencia “modo demonstração” de “operação de negócio ainda não implementada”.

---

## 3. Matriz revista — o que realmente vale portar

A coluna “portar” distingue código executável de referência de design. A recomendação para esta etapa é não copiar os componentes listados para a main.

| Artefato da Lise | Decisão revista | O que aproveitar | O que não transportar |
|---|---|---|---|
| `alunos/ListaDeAlunos.tsx` | **Referência visual; reimplementar** | Hierarquia título/contagem, busca, filtros e tabela em layout responsivo | Fonte mock, navegação hash, contadores globais mockados e colunas não fornecidas pelo endpoint de lista |
| `alunos/FormularioAluno.tsx` | **Referência de composição; reimplementar** | Organização em grid, agrupamento e rótulos | Contrato de formulário, validação, campos de plano/valor/vencimento, checkbox LGPD, data texto e responsável único |
| `alunos/FichaDoAluno.tsx` | **Referência visual parcial; reimplementar por seções** | Cabeçalho, cartões, abas, composição da ficha e hierarquia dos modais | Componente monolítico de 715 linhas, fallback para primeiro aluno, estado mock e todas as mutações locais |
| `financeiro/Financeiro.tsx` | **Referência visual; reimplementar** | Layout dos cards de resumo, filtros, tabela e modal de ação | Estado, dados fixos, seleção por nome, mês fixo, status local, mensagens de sucesso sem resposta da API |
| `P49PlanoEncerrarENovo.tsx` | **Referência de composição apenas** | Ideia visual de comparar plano atual e novo plano | Estado local, aluno hardcoded, periodicidade representada como modalidade, campos financeiros incompletos e datas em texto |
| `components/DataTable.tsx` | **Não portar** | Apenas inspiração para renderização tabular | Implementação genérica com chave de linha por índice, sem paginação/ordenação/loading/erro e duplicação dos primitives da main |
| `components/Fields.tsx` | **Não portar** | Ideia de API comum para campos label/hint/error | Duplicação de Input e associação incompleta de mensagens acessíveis |
| `components/Modal.tsx` | **Não portar** | Ideia de API declarativa title/children/footer | Falta de focus trap, restauração de foco, relação `aria-labelledby` e comportamento de diálogo completo |
| `components/StatusBadge.tsx` / `statusTone.ts` | **Não portar** | Ideia de separar status visual de texto | Duplicação de Badge e mapa genérico de strings que não deve substituir tipos de domínio |
| `utils/format.ts` | **Reimplementar se necessário** | Intenção de centralizar formatação pt-BR | Helpers muito pequenos, sem validação de datas e sem política de precisão/entrada definida |
| `src/data/mock.ts` | **Fixtures somente após revisão** | Padrão de dados fictícios com domínio separado | Não importar em runtime; validar cobertura e coerência com DTOs antes de reaproveitar |
| `alunos/dados.ts`, `financeiro/dados.ts` | **Descartar como fonte de aplicação** | Nenhuma necessidade de runtime | Dados com status localizado, relações não comprovadas, valores e datas incoerentes |
| `services/api/endpoints.ts` | **Não portar como arquivo** | Inventário de endpoints já identificados | Duplicação do cliente/serviços da main, cobertura incompleta e tipos importados do domínio do protótipo |
| `services/api/integration.ts` | **Não portar** | Lista de casos de uso que o protótipo tentou cobrir | Switch por ID de tela, tipos genéricos, fallback nulo ambíguo e captura silenciosa de erros |
| `services/api/client.ts` | **Manter cliente da main** | Nenhum trecho deve ser copiado sem auditoria específica | Não substituir cliente central atual nem importar o bootstrap CSRF isoladamente |
| `screens/registry.ts`, `definitions.ts`, `DynamicScreen.tsx`, `hashRouter.ts` | **Descartar** | IDs P11–P19/P28–P50 apenas como rastreabilidade UX | Framework paralelo de telas e navegação por hash |
| `styles.css`, `AppShell.tsx`, `ThemeProvider.tsx` | **Manter arquitetura/tema da main** | Tokens ou detalhes visuais isolados podem ser avaliados | Não trocar shell, tema, providers ou CSS global |
| `FIGMA-SCREENS.md` | **Referência documental, corrigir alegações** | Inventário de telas/frames | Afirmações de integração não comprovadas pelos componentes registrados |
| `frontend/.audit/*.mjs` | **Não portar para aplicação** | Nenhum | Ferramentas locais auxiliares e caminhos específicos de máquina |

---

## 4. Análise detalhada dos componentes com maior chance de reaproveitamento

### 4.1 Lista de alunos

**O que funciona visualmente**
- Título, resumo e ação principal têm hierarquia clara.
- Campo de busca e filtros usam controles nativos.
- A tabela é simples e tem estado vazio.
- A linha permite abrir a ficha por um botão, em vez de tornar a linha inteira clicável.

**Por que não portar a implementação**
- A lista usa `ALUNOS_MOCK` diretamente.
- A busca local procura nome, e-mail e plano; o contrato planejado para a listagem oferece busca por nome. Não se pode fingir que os demais campos são pesquisáveis no servidor sem contrato.
- Os totais de ativos/inativos contam o array completo, não os resultados da página nem uma agregação do servidor.
- Não há paginação, controle de página, tamanho, totalElements ou totalPages.
- As colunas Plano, Próxima aula e Cobrança exigiriam dados de outros endpoints/domínios. O endpoint de lista de alunos não fornece essa projeção agregada. Fazer N+1 chamadas ou misturar dados mockados não é aceitável.
- O botão usa rota hash `/P12-cadastrar-aluno`; a main usa React Router e a proposta de rota B precisa ser acordada com o shell.

**Decisão:** usar a tela como referência de layout. A lista da main deve ser construída com os DTOs de aluno, paginação real e apenas colunas que tenham fonte de dados definida. Informações de plano/aula/cobrança devem entrar apenas se houver contrato e estratégia de carregamento adequados.

### 4.2 Formulário de aluno

**O que funciona visualmente**
- Grid de campos em duas colunas no desktop.
- Labels visíveis e mensagens de erro locais.
- Separação entre ações primária e cancelar.

**Falhas de contrato e UX**
- Cadastro exige plano; o plano deve ser opcional e gerenciado como fluxo separado (B2/P49).
- Valor mensal e dia de vencimento não pertencem ao cadastro de aluno.
- Checkbox “autorizou tratamento LGPD” não é campo do contrato de aluno e não pode criar uma falsa evidência de consentimento.
- Responsável é um único campo textual; o contrato exige objeto com nome e contato, condicional à idade inferior a 18 anos.
- A data usa `type="text"`, placeholder `dd/mm/aaaa` e valida somente presença; a API exige data civil `YYYY-MM-DD`.
- A tela não calcula idade e não exige responsável para menor.
- Não há campo de observações apesar de o contrato aceitar observações.
- A validação de e-mail é apenas regex simples; não há normalização clara nem tratamento do valor vazio como null alinhado ao merge patch.

**Decisão:** reaproveitar somente a distribuição visual. Usar o `Input` da main ou ampliar o UI kit com controles acessíveis; escrever validação de formulário alinhada ao contrato e manter criação de plano separada.

### 4.3 Ficha do aluno e ações sensíveis

**O que funciona visualmente**
- A ficha agrupa dados cadastrais e informações relacionadas em uma única jornada.
- Abas ajudam a separar resumo, histórico e cobranças.
- Há uma linguagem visual para ações sensíveis, avisos e confirmações.

**Falhas que impedem portar**
- `FichaDoAluno` mantém uma cópia mutável de `ALUNOS_MOCK` no estado React.
- ID ausente ou inexistente resolve para o primeiro aluno do mock (`alunos[0]`), em vez de estado 404/not-found. Isso pode exibir/alterar o aluno errado.
- P14 e P15 não consultam os endpoints de histórico e cobranças; mostram arrays dentro do objeto mock.
- P16 edita estado local. A expressão `dados.email || item.email` impede limpar o e-mail.
- P17 muda o aluno para inativo e encerra o plano localmente sem prévia, sem contagens do backend e sem executar RF15.
- P18 pede senha, mas não baixa CSV.
- P19 pede texto “ANONIMIZAR” e senha, mas altera apenas o objeto local. Não executa limpeza transversal de observações de aulas e descrições de cobranças, nem preserva o resultado retornado pelo backend.
- Após anonimização, a tela não demonstra o bloqueio completo de edição, reativação e repetição por conflito 409.
- Ações de cobrança na ficha também atualizam apenas arrays locais.

**Decisão:** a ficha pode ser usada para estudar composição e hierarquia. Deve ser decomposta em seções menores e reimplementada com dados carregados por ID. P17/P18/P19 devem ser implementados somente com prévias, confirmação, senha, endpoints e tratamento de erro reais (Gate 1 com mocks fiéis).

### 4.4 Financeiro

**O que funciona visualmente**
- Cards de resumo destacados.
- Filtros visíveis.
- Tabela com status e ações por registro.
- Modal de baixa e modal de cancelamento com texto de contexto.

**Falhas adicionais confirmadas**
- `COBRANCAS_MOCK` e `RESUMO_FINANCEIRO` não são consistentes entre si. Somando as cinco cobranças mockadas: Pago = R$ 540,00; Pendente = R$ 420,00; Em atraso = R$ 150,00. Os cards mostram Recebido = R$ 570,00; Pendente = R$ 150,00; Em atraso = R$ 270,00. Não representam a mesma base.
- O título mostra Agosto de 2026, mas as cinco cobranças listadas têm vencimentos em dezembro de 2026.
- O modal de baixa usa `defaultValue="Hoje"` num campo texto e não lê o valor escolhido; o handler não envia data nem forma de pagamento.
- A forma de pagamento é apresentada com Pix como default, embora a SPEC permita forma opcional; não há necessidade de induzir escolha.
- A seleção do alvo usa nome do aluno (`find(cob => cob.aluno === alunoAlvo)`) em vez do ID da cobrança. Duas cobranças do mesmo aluno podem levar à operação sobre a cobrança errada.
- Quando não encontra o nome, a tela escolhe a primeira cobrança em aberto ou a primeira linha; isso mascara estado inválido.
- A baixa local não registra data de recebimento, embora essa data defina o mês do total recebido e da exportação.
- A exportação mostra mensagem de sucesso sem chamar endpoint, sem senha e sem gerar/download de arquivo.
- O resumo mensal é fixo, não é recalculado nem vem de agregação da API.
- P28 não deve ser reconstruída com soma da lista paginada; depende da rota agregada futura (B-DEC-01).
- P50 é N1 conforme a decisão, mas não consulta a API. A confirmação não garante que o registro seja pendente nem trata 409.

**Decisão:** portar apenas referência visual dos cards, filtros e tabela. A tela deve ser construída em torno de IDs de cobrança, mês explícito, serviços de API e regras da SPEC. P28 fica bloqueada pela dependência de agregação; P29/P30/P32/P50 podem avançar nos limites do contrato atual.

### 4.5 Plano P49

A composição “plano atual → novo plano” é uma referência visual útil. A lógica não é reaproveitável:
- aluno “Vagner Santos” está fixo;
- o formulário usa “modalidade” (Aula individual/dupla), mas o domínio exige periodicidade mensal ou por aula;
- não há prazo de vencimento para cobrança por aula;
- não há dia de vencimento mensal;
- valor é texto livre;
- data de início é texto livre (“Hoje”);
- encerrar/criar apenas alterna booleano local;
- não carrega plano atual nem respeita a proteção de campos depois da primeira cobrança.

**Decisão:** preservar a ideia de comparação lado a lado se continuar adequada ao Figma; reimplementar completamente dados, campos e operações.

---

## 5. Comparação com os componentes existentes na main

| Necessidade | Main atual | Protótipo Lise | Escolha |
|---|---|---|---|
| Input de texto | `components/ui/Input.tsx`, `useId`, `aria-describedby`, help/error IDs | `Fields.tsx`, IDs derivados de label e sem associação explícita das mensagens | **Main** |
| Botão | `components/ui/Button.tsx`, variantes, loading/disabled, tipo default seguro | Botões nativos com classes/estilos repetidos | **Main** |
| Card | `components/ui/Card.tsx`, header/description/actions e semântica configurável | `div`s locais repetidos | **Main** |
| Badge | `components/ui/Badge.tsx`, variantes tipadas | StatusBadge + mapeamento de strings | **Main** |
| Notice | `components/ui/Notice.tsx`, live region configurável | Mensagens inline heterogêneas | **Main** |
| Tabela | primitives `Table`/Head/Body/Row/Th/Td | DataTable genérica limitada | **Main** |
| Tema | `useTheme`/tema atual | ThemeProvider/store alternativo | **Main** |
| Shell e navegação | React Router, AppLayout/AdminLayout, guards | AppShell + hashRouter | **Main** |
| Cliente HTTP | `services/api/client.ts` com sessão/CSRF/Problem Details/download | Cliente próprio e helpers screenId-based | **Main** |
| Formulário de domínio | padrões e componentes da Agenda | formulário monolítico ligado a mock | **Reimplementar no padrão main** |
| Modal de domínio | painéis da Agenda, com estado e foco inicial/Escape | Modal genérico sem focus trap/restore | **Reimplementar com requisitos completos** |

O fato de a main não possuir ainda um componente compartilhado de Select ou Dialog não torna automaticamente os equivalentes da Lise bons candidatos. Se surgir necessidade real, criar o componente na arquitetura principal com contrato de acessibilidade, API de props e testes definidos.

---

## 6. Integração: matriz de cobertura real por tela B

| Tela | Componente efetivamente registrado | Chamada API pelo componente especializado | Situação |
|---|---|---|---|
| P11 Lista | `ListaDeAlunos` | Não | Mock local |
| P12 Cadastro | `P12CadastrarAluno` → `FormularioAluno` | Não; faz `ALUNOS_MOCK.push` | Mock local |
| P13 Ficha | `FichaDoAluno` | Não | Mock local |
| P14 Histórico | `FichaDoAluno` | Não | Array mock |
| P15 Cobranças | `FichaDoAluno` | Não | Array mock |
| P16 Edição | `FichaDoAluno` | Não | Estado local |
| P17 Inativar/reativar | `FichaDoAluno` | Não | Estado local; sem prévia |
| P18 Exportar aluno | `FichaDoAluno` | Não | Pede senha, não gera CSV |
| P19 Anonimizar | `FichaDoAluno` | Não | Mutação local |
| P28 Visão mensal | `Financeiro` | Não | Resumo fixo |
| P29 Filtros | `Financeiro` | Não | Filtro local |
| P30 Baixa | `Financeiro` | Não | Estado local; não registra data/forma |
| P32 Exportar recebimentos | `Financeiro` | Não | N2, sem senha, sem arquivo |
| P49 Plano | `P49PlanoEncerrarENovo` | Não | Estado local |
| P50 Cancelar | `Financeiro` | Não | Estado local |

Os helpers de integração existem, mas não estão ligados às telas B acima. A matriz é sobre a implementação efetivamente registrada no `registry.ts`, não sobre capacidade teórica de funções isoladas.

---

## 7. Plano de reaproveitamento recomendado por fatia B

### B1 — Núcleo de alunos
**Aproveitar:** estrutura visual da lista, agrupamento do formulário, hierarquia da ficha, disposição de botões/abas.  
**Reimplementar:** lista paginada, filtro ativo/inativo, busca por nome, cadastro, detalhe por ID e edição parcial.  
**Não importar:** `ALUNOS_MOCK`, `FormularioAluno` sem alterações, `FichaDoAluno` monolítica, hash routes e adapters por screenId.

Critérios:
- lista usa página 0/size 20 (máximo 100) e estado ativo por padrão conforme SPEC;
- paginação usa metadados reais;
- cadastro envia apenas dados do aluno, sem obrigar plano;
- responsável nome+contato condicional a menor de 18 anos;
- data civil ISO;
- edição respeita JSON Merge Patch e limpeza com null;
- ID inválido/404 nunca cai no primeiro registro;
- loading/erro/vazio/retry testados.

### B2 — Histórico e planos
**Aproveitar:** disposição das abas de histórico/cobranças e comparação visual plano atual/novo.  
**Reimplementar:** histórico paginado, consulta de plano, criação/edição/encerramento conforme contrato e invariantes.  
**Não importar:** arrays de histórico/cobrança no aluno, P49 hardcoded, estado booleano de plano.

Critérios:
- histórico é consultado no endpoint próprio;
- plano usa periodicidade mensal ou por aula, campos condicionais corretos;
- edição financeira bloqueada após primeira cobrança;
- aluno inativo não recebe novo plano;
- plano encerrado não reativa;
- cobrança não é criada manualmente fora dos casos previstos.

### B3 — Ciclo de vida e privacidade
**Aproveitar:** hierarquia visual de aviso, senha e confirmação explícita como referência, não como implementação.  
**Reimplementar:** prévias e operações RF15/RF39/RF40.  
**Não importar:** handlers locais da ficha, textos fixos de consequências e mensagens de sucesso antecipadas.

Critérios:
- prévias refletem contagens/itens retornados pelo backend;
- inativação aplica efeitos transacionais e revalidados;
- exportação individual exige senha e baixa CSV;
- anonimização exige senha + confirmação e exibe preservados/removidos;
- estado anonimizado bloqueia edição/reativação/repetição;
- tratar 400/401/403/404/409 sem mascarar falha.

### B4 — Financeiro
**Aproveitar:** cards, filtros, tabela e composição visual dos modais.  
**Reimplementar:** dados por mês, baixa, cancelamento e exportação.  
**Não importar:** resumo fixo, seleção por nome, mês fixo, sucesso local, N2 no P32.

Critérios:
- operações usam `cobrancaId`, não nome;
- baixa integral envia data civil e forma opcional;
- cancelamento respeita estado final e regras de cobrança mensal;
- exportação N3 envia mês + senha e efetua download real;
- P28 aguarda rota agregada; não somar páginas nem fabricar total.

### B5 — Shell e composição
A Frente B não deve trazer AppShell, hashRouter, ThemeProvider ou navegação própria. O responsável pelo shell controla as rotas e a sidebar. Composição da prévia financeira G01/P21 deve ser combinada com Frente C e shell sem duplicar Agenda/Analytics.

---

## 8. Riscos adicionais e pontos ainda não comprovados

- Não foi feita comparação visual com os frames originais do Figma; a avaliação visual é sobre o JSX/CSS disponível, não fidelidade pixel-perfect.
- Não foi executada a aplicação. Não afirmar que o protótipo passa ou falha em build/typecheck/lint.
- Não foi possível verificar comportamento real de todos os componentes em navegador.
- Não foi executada auditoria WCAG completa.
- Não foi verificado Backend real; nenhuma integração operacional foi comprovada.
- Não foi reavaliada autoria/participação individual; o parecer é sobre artefatos e comportamento observável.
- O protótipo contém decisões visuais potencialmente úteis que podem ser preservadas em nova implementação mesmo que nenhum arquivo seja copiado.

---

## 9. Decisão final da segunda auditoria

**A primeira auditoria estava correta no bloqueio de merge, mas superestimou a reutilização direta de alguns componentes.** A revisão contra o UI kit da main reduz a recomendação: não portar DataTable, Fields, Modal, StatusBadge, services/api ou telas especializadas como código pronto.

O reaproveitamento aprovado nesta fase é principalmente:
1. **Referência visual:** lista de alunos, formulário, ficha, tabela financeira, cards, modais e comparação de plano.
2. **Referência de jornada:** ordem e agrupamento de informações das telas P11–P19 e P28–P50, sujeita aos requisitos oficiais.
3. **Fixtures:** apenas dados fictícios revisados, em testes, nunca como fonte de runtime.

A implementação funcional deve ser nova na main atual, aproveitando os componentes compartilhados existentes e o padrão de serviço/hook testável demonstrado pela Agenda. O código da Lise só deve ser copiado se uma revisão posterior identificar um elemento isolado que seja objetivamente melhor que o equivalente atual e passe todos os critérios de qualidade.

**Status:** nenhuma implementação do protótipo aprovada para portabilidade direta; branch original preservada; branch de auditoria contém apenas documentação.
