# Plano de implementação — Frente B (Alunos e Financeiro)

**Status:** planejamento documental; implementação ainda não iniciada.  
**Data da auditoria:** 26/11/2026.  
**Branch desta documentação:** `docs/frontend-frente-b-planejamento`.  
**Base auditada:** `main` após a PR #62, merge `e10df8d59c18e8dc8b655da10c89bfcb2f944cf7`.  
**Responsabilidade funcional prevista:** Frente B (Lise); coordenação geral do projeto por Isaque.  
**Escopo desta branch:** somente documentação. Nenhum arquivo de implementação do Frontend/Backend foi alterado.

## 1. Objetivo

Planejar a implementação frontend das jornadas de gestão de alunos e controle financeiro do professor, cobrindo o MVP vigente de UX01/UX02, A08, RN01, D-012 e D-013, SPECs e OpenAPI.

A Frente B deverá consumir os contratos existentes e apresentar estados claros ao professor. Regras de negócio, cálculos oficiais, autorização, transações e integridade permanecem no Backend.

## 2. Fontes consultadas

### Notion — produto e UX

- [D-012 — MVP e regras de negócio](https://app.notion.com/p/413f51667c7c81749648e97e8b343bf4)
- [A08 — Requisitos funcionais RF01–RF61](https://app.notion.com/p/405f51667c7c81f4ae32dfd0424d5e72)
- [UX01 — Inventário de telas](https://app.notion.com/p/405f51667c7c81acba73de2862e8eef6)
- [UX02 — Sitemap e fluxos](https://app.notion.com/p/405f51667c7c818a9915f4ae49201453)
- [Jornadas funcionais do Frontend](https://app.notion.com/p/41bf51667c7c81428c13debd13d19873)
- [A09 — Requisitos legais](https://app.notion.com/p/405f51667c7c8181921ac056889d6a8e)
- [A11 — Acessibilidade digital](https://app.notion.com/p/405f51667c7c816fb388d3ade9a5c23f)

### Repositório

- `docs/api/openapi.yaml` — fonte oficial do contrato HTTP.
- `docs/api/README.md` — convenções HTTP, paginação, erros e segurança.
- `docs/specs/aluno.md` — RF11–RF15, RF37, RF39–RF40.
- `docs/specs/financeiro.md` — RF22–RF25, RF42, RF57–RF59.
- `frontend/src/app/router.tsx`, `frontend/src/app/layouts/AppLayout.tsx`, `frontend/src/pages/app/AppHomePage.tsx`.
- `frontend/src/features/` e `frontend/src/services/api/`.

## 3. Diagnóstico do Frontend atual

Na main auditada:

- Existe módulo frontend apenas para Agenda em `frontend/src/features/agenda/**`.
- Não existem módulos `alunos` ou `financeiro` em `frontend/src/features/**`.
- Os serviços de API existentes cobrem conta, autenticação, legal, professor e página pública; não existem serviços dedicados de Alunos/Financeiro.
- O roteador ainda não define páginas para lista/ficha de alunos ou Financeiro.
- O layout administrativo ainda não inclui os itens Alunos e Financeiro na navegação.
- A `AppHomePage` contém atalhos para Agenda, Perfil, Página pública e Conta; é a estrutura preparatória da experiência inicial G01/P21, não um dashboard independente. Ainda não há atalho para Alunos/Financeiro.
- O shell, cliente HTTP e biblioteca UI existentes devem ser reutilizados; não criar outro layout, cliente HTTP ou Provider sem necessidade demonstrada.

Conclusão: a Frente B é uma lacuna funcional real do Frontend. O Backend já documenta os domínios Aluno e Financeiro como implementados, mas isso não prova que a integração HTTP esteja validada no ambiente real.

## 4. Matriz de escopo e rastreabilidade

| Tela/componente UX01 | Requisitos principais | Escopo frontend |
| --- | --- | --- |
| P11 — Lista de alunos | RF12 | Listar alunos ativos por padrão, busca por nome, alternância/consulta de inativos, vazio inicial e busca sem resultados |
| P12 — Cadastro de aluno | RF11, RF37, RF57 | Campos obrigatórios, observação de privacidade, responsável legal condicional para menor, plano opcional |
| P13 — Ficha do aluno | RF11–RF15, RF25 | Visão consolidada e acesso às seções de histórico, cobranças e ações |
| P14 — Histórico de aulas | RF14 | Histórico paginado com data e status; leitura pelo endpoint de histórico |
| P15 — Cobranças e pagamentos do aluno | RF22, RF25, RF57–RF59 | Plano atual e histórico de cobranças; ações permitidas conforme situação |
| P16 — Editar aluno | RF13, RF37 | Edição parcial, mantendo semântica de JSON Merge Patch |
| P17 — Inativar/reativar | RF15 | Prévia, resumo N2, confirmação, execução e reativação |
| P18 — Exportar dados do aluno | RF39 | Confirmar identidade do solicitante, senha e download CSV |
| P19 — Excluir/anonimizar aluno | RF40 | Prévia, resumo de dados pessoais e registros preservados, senha, confirmação explícita e resultado |
| P28 — Visão geral financeira mensal | RF24 | Mês selecionado, total recebido e distribuição por situação conforme datas diferentes |
| P29 — Pendentes e em atraso | RF23, RF58 | Listagem/filtros e status derivado de atraso |
| P30 — Dar baixa | RF22 | Conferência e baixa integral com data e forma opcional |
| P32 — Exportar recebimentos do mês | RF42 | Seleção de mês, confirmação N3 com senha e CSV somente de cobranças pagas |
| P49 — Plano de pagamento | RF57, RF58 | Plano mensal/por aula, criação, consulta, edição quando permitida e encerramento |
| P50 — Cancelar cobrança | RF59 | Confirmação N1, aviso de irreversibilidade e regra de cobrança mensal |
| G10 — Selo de situação | RF23–RF25, RF58–RF59 | Estados: paga, pendente, em atraso e cancelada |
| G01/P21 — Prévia na Agenda | RF23–RF25 | Fornecer total recebido no mês e cobranças em atraso; B fornece dados financeiros, C mantém Agenda/Analytics e a composição é coordenada com o shell |

### Fora do escopo

Não implementar portal/login de aluno, pagamento online, processamento de cartão, pagamento parcial, estorno, cobrança avulsa/manual, planos trimestrais/semestrais, notificações automáticas, anonimização automática/avisos de 30 dias, histórico de auditoria completo, ou qualquer item marcado como M3/evolução/removido.

RF44 (exportação da conta) não é a exportação mensal RF42 nem a exportação individual RF39. O encerramento da conta permanece na área de Conta/Frente A e não deve ser reimplementado pela Frente B.

## 5. Regras de negócio que a UI deve respeitar

### 5.1 Aluno

- Nome, telefone/WhatsApp e data de nascimento são obrigatórios.
- CPF e RG não devem ser solicitados.
- Exibir orientação para não inserir dados sensíveis sem necessidade e base legal.
- Menor de 18 anos exige nome e contato do responsável legal; data em que o responsável foi informado é opcional.
- Aluno pertence a um professor; não enviar nem confiar em professorId como autorização.
- Lista padrão mostra alunos ativos; inativos são consultados com filtro apropriado.
- Aluno inativo não pode receber novas aulas ou planos.
- Histórico de aulas não deve ser criado localmente nem duplicado; consumir o histórico retornado pela API.
- Após anonimização, aluno fica em estado final, sem edição, reativação ou nova anonimização.

### 5.2 Inativação e reativação (RF15)

Antes da confirmação, exibir a prévia do Backend com:
- quantidade de aulas futuras que serão canceladas;
- quantidade de cobranças pendentes canceláveis vinculadas a essas aulas;
- quantidade/aviso de cobranças pagas relacionadas, que não serão alteradas;
- informação de que o plano será encerrado.

A execução deve apresentar o resumo efetivamente processado pelo Backend. Não estimar nem recalcular as quantidades no cliente. As demais cobranças pendentes não vinculadas às aulas futuras canceladas permanecem disponíveis para baixa/cancelamento. Reativar não recria aulas nem plano.

### 5.3 Exportação e anonimização

- RF39: exportação individual em CSV requer confirmação da identidade do solicitante e nova autenticação por senha.
- RF40: consultar prévia sem alterar dados; exibir dados pessoais que serão removidos e registros que serão preservados; exigir senha e confirmação explícita.
- A anonimização limpa dados pessoais e textos livres identificáveis em aluno, observações de aulas e descrições de cobranças, preservando registros históricos/financeiros mínimos e vínculos exigidos.
- A operação é irreversível no MVP. Não oferecer reativação ou edição depois da anonimização.
- Retenção do produto: 2 anos é limite máximo para dados cadastrais/histórico identificáveis, contados da inativação; não é obrigação de manter os dados identificáveis durante todo o período. Registros de pagamento têm política de retenção de 5 anos, sem identificação. Não implementar automação RF46 (M3).

### 5.4 Plano e cobranças

- Um plano ativo por aluno.
- Somente periodicidade mensal ou por aula.
- Mensal: valor fixo, vencimento entre os dias 1 e 28; ciclo ancorado no início do plano.
- Por aula: cobrança nasce ao agendar aula; prazo em dias após a aula, incluindo zero.
- Não criar cobrança avulsa nem duplicar cobrança de período já ocupado.
- Campos financeiros do plano só podem ser alterados enquanto ativo e sem cobranças geradas; depois da primeira cobrança, inclusive cancelada, ficam protegidos.
- Encerrar plano é imediato, com confirmação e resumo; cobranças existentes permanecem no histórico e disponíveis conforme estado.
- Baixa é integral, com data de recebimento e forma opcional; o Compasso não processa pagamentos.
- Atraso começa no dia seguinte ao vencimento em America/Sao_Paulo.
- Estados de cobrança: paga, pendente, em atraso (situação derivada) e cancelada. Não existe estornada.
- Cobrança paga é final e não pode ser cancelada; cancelada é final e imutável.
- Atenção à nuance de geração mensal: cobrança mensal cancelada permanece como registro histórico imutável e não deve ser recriada automaticamente para o mesmo plano/período. Uma troca de plano usa novo plano e segue as regras de período ocupado definidas na SPEC.

### 5.5 Visão financeira mensal

UX01 P28 exige duas bases temporais diferentes:
- Total recebido: cobranças pagas cuja data efetiva de recebimento cai no mês selecionado.
- Situação das cobranças: cobranças com vencimento no mês selecionado, separadas em pagas, pendentes e em atraso; canceladas ficam fora.

Não somar o mês de vencimento para representar recebimentos nem usar a data de recebimento para classificar pendências do mês.

## 6. Contratos HTTP a consumir

Prefixo global: `/api/v1`. Usar cliente HTTP central, sessão por cookies, CSRF conforme cliente e Problem Details RFC 9457. Paginação padrão page=0, size=20, máximo 100.

### Alunos

- GET /alunos — lista paginada; filtros nome e ativo; sem ativo, lista somente ativos.
- POST /alunos — cadastro.
- GET /alunos/{alunoId} — detalhe.
- PATCH /alunos/{alunoId} — JSON Merge Patch (RFC 7396); omissão preserva, null limpa quando permitido; rejeitar propriedades desconhecidas.
- GET /alunos/{alunoId}/historico-aulas — histórico paginado.
- GET /alunos/{alunoId}/inativacao/previa — resumo sem alteração.
- POST /alunos/{alunoId}/inativacao — executar e retornar contagens processadas.
- POST /alunos/{alunoId}/reativacao — reativar; resposta 204.
- POST /alunos/{alunoId}/exportacao — corpo com senha; resposta CSV.
- GET /alunos/{alunoId}/anonimizacao/previa — resumo sem alteração.
- POST /alunos/{alunoId}/anonimizacao — corpo com senha e confirmar=true; execução manual.

### Planos e cobranças

- GET/POST /alunos/{alunoId}/planos — consultar/criar planos do aluno.
- GET/PATCH /planos/{planoId} — consultar/editar plano dentro das condições permitidas.
- POST /planos/{planoId}/encerramento — encerrar; resposta 204.
- GET /cobrancas — listagem paginada, com filtros mes, status e alunoId.
- GET /cobrancas/{cobrancaId} — detalhe.
- POST /cobrancas/{cobrancaId}/baixa — corpo recebidoEm e formaPagamento opcional; retorna cobrança.
- POST /cobrancas/{cobrancaId}/cancelamento — cancelar; resposta 204.
- POST /cobrancas/exportacao — corpo mes e senha; download CSV. A interface deve usar confirmação N3 com senha; o contrato está correto e o escopo de UX do Frontend deve acompanhar essa decisão.

**Não existe POST /cobrancas para criação manual.** A criação decorre do plano mensal ou do agendamento de aula no plano por aula.

### Semântica de erros

- 400: validação/entrada inválida/propriedade desconhecida.
- 401: ausência ou expiração de sessão.
- 403: operação sem permissão ou senha inválida quando aplicável.
- 404: recurso inexistente ou pertencente a outro professor.
- 409: conflito de estado, plano ativo, cobrança final ou regra de unicidade.
- 429: limite específico quando previsto.
- Erros devem ser apresentados em linguagem útil, sem expor detalhes técnicos.

## 7. Fatias de implementação propostas

A ordem abaixo reduz dependências e permite validar o módulo sem misturar arquivos de domínio.

### B1 — Núcleo de alunos

**Telas:** P11, P12, P13, P16.  
**Escopo:**
- Listagem, busca por nome, alternância entre ativos/inativos, vazio e busca sem resultado.
- Cadastro e edição com validações de UX alinhadas à API.
- Responsável legal condicional por idade.
- Ficha do aluno com navegação interna para seções subsequentes, sem telas financeiras fictícias.
- Serviço de API e tipos específicos de aluno.
- Testes de formulário, filtros, loading, erro, vazio e sucesso.

**Saída:** professor consegue manter cadastro e consultar ficha de aluno com fixtures contratuais.

### B2 — Contexto do aluno, histórico e plano

**Telas:** P14, P15, P49.  
**Escopo:**
- Histórico de aulas paginado.
- Plano vigente e histórico de cobranças na ficha.
- Criar/consultar plano mensal ou por aula; editar somente quando permitido; encerrar com resumo.
- Exibir cobranças pagas, pendentes, em atraso e canceladas com G10.
- Tratar estados sem plano e sem cobranças.

**Saída:** ficha reúne contexto de aulas e financeiro sem duplicar Agenda nem regra de geração.

### B3 — Ciclo de vida e privacidade

**Telas:** P17, P18, P19.  
**Escopo:**
- Prévia e confirmação N2 de inativação; resultado efetivo.
- Reativação com aviso de que aulas/plano não serão recriados.
- Exportação individual com confirmação da identidade, senha e download CSV.
- Prévia de anonimização, resumo de campos removidos/registros preservados, senha e confirmação explícita.
- Estado final anonimizado e prevenção de ações inválidas.

**Saída:** operações sensíveis respeitam a sequência de prévia, confirmação, reautenticação e resultado do Backend.

### B4 — Financeiro operacional

**Telas:** P28, P29, P30, P32, P50.  
**Escopo:**
- Visão mensal e seleção de mês.
- Lista de pendentes/em atraso e filtros.
- Baixa integral com conferência de aluno, período, valor, data e forma de pagamento opcional.
- Cancelamento com aviso de irreversibilidade e nuance do plano mensal ativo.
- Exportação CSV de cobranças pagas por mês, com confirmação N3 e senha conforme OpenAPI.
- Estados vazios, erro, loading e sucesso.

**Saída:** professor acompanha cobranças e registra recebimentos/cancelamentos, sem processar pagamentos.

### Integração transversal B5

- Coordenar com responsável pelo shell a inclusão das rotas e itens de navegação Alunos/Financeiro.
- Proposta de rotas autenticadas: `/app/alunos`, `/app/alunos/:alunoId` e `/app/financeiro`; confirmar convenção antes de codificar.
- Não editar diretamente AppLayout, router, AdminLayout ou AppHomePage sem coordenação com o proprietário do shell.
- A `AppHomePage` da Frente A é estrutura preparatória, não um dashboard independente. A Frente B completa a parte financeira da prévia G01/P21 (total recebido no mês e cobranças em atraso); a Frente C mantém a propriedade da Agenda e dos indicadores de Analytics. Coordenar a composição com C e com o responsável pelo shell.
- P21 permanece a experiência inicial prevista no UX01: Agenda completa + prévia de indicadores de domínios distintos. Não criar home paralela nem duplicar a Agenda.
- P28 e a prévia financeira de G01/P21 dependem da rota agregada futura do Backend descrita em B-DEC-01; B1–B3 podem avançar sem essa dependência.
- Não tratar indicadores financeiros como parte do Analytics/C5.

## 8. Decisões confirmadas e alinhamentos de implementação

### B-DEC-01 — Agregação da visão financeira mensal (dependência futura do Backend)

**Decisão confirmada em 26/11/2026:** P28 exige total recebido por data efetiva de recebimento e distribuição das cobranças por mês de vencimento. O Backend deverá implementar posteriormente uma rota de consulta agregada e o índice composto necessário no banco.

**Regra para o Frontend:** não calcular totais a partir de listagem paginada, não buscar todas as páginas como substituto da agregação e não inventar o contrato antes da alteração do Backend. P28 e os indicadores financeiros resumidos em G01/P21 ficam condicionados à disponibilização da rota. B1–B3 podem avançar independentemente; B4 pode avançar nas telas/operações que não dependem da agregação.

### B-DEC-02 — Confirmação da exportação mensal (resolvido: N3)

**Decisão confirmada em 26/11/2026:** P32 deve usar confirmação N3, com senha, conforme o contrato atual do OpenAPI (`POST /cobrancas/exportacao`). O OpenAPI está correto; a documentação/escopo de UX do Frontend deve ser alinhada para N3. Não remover a senha nem alterar o contrato para N2.

### B-DEC-03 — Composição da experiência inicial G01/P21 (coordenação B5)

**Contexto:** UX01 define P21 (Agenda) como experiência inicial do professor, composta pelo calendário e uma prévia de indicadores. Conforme esclarecimento da equipe em 26/11/2026, a `AppHomePage` entregue pela Frente A é estrutura preparatória para essa composição, não um dashboard independente nem uma substituição de P21.

**Encaminhamento:** a Frente B completa os dados financeiros da prévia (total recebido no mês e cobranças em atraso), coordenando com a Frente C, responsável pela Agenda e Analytics, e com o responsável pelo shell. Não reabrir a Frente A, não duplicar a Agenda e não criar home paralela. A integração final deve refletir P21 como experiência inicial, mantendo a propriedade dos dados financeiros no domínio Financeiro.

### B-DEC-04 — Navegação e rotas

**Proposta:** `/app/alunos`, `/app/alunos/:alunoId` e `/app/financeiro`, mantendo `/agenda` como rota canônica atual. Confirmar convenção com o responsável pelo shell antes da implementação. A Frente B fornece páginas e contrato de integração; o shell controla rotas e navegação.

## 9. Arquitetura e propriedade de arquivos

- Reutilizar o cliente HTTP central em frontend/src/services/api; não usar fetch diretamente em componentes.
- Organizar domínios em módulos próprios, sugeridos como frontend/src/features/alunos/** e frontend/src/features/financeiro/**, seguindo o padrão de coesão já existente em Agenda.
- Serviços, hooks, tipos e componentes específicos ficam no módulo proprietário.
- Não editar frontend/src/features/agenda/**; a integração com histórico e resumo da Agenda ocorre por contrato e coordenação.
- Não editar App.tsx, main.tsx, router.tsx, AppLayout, AdminLayout, navegação global ou AppHomePage sem acordo com o responsável pelo shell.
- Alterações em componentes UI compartilhados, cliente HTTP, tipos globais, dependências e estilos globais exigem coordenação e revisão.
- Não criar estado global/Provider se o estado local ou do módulo for suficiente.
- Backend é autoridade para autorização, cálculos, transições, geração de cobrança, datas e integridade.

## 10. Plano de QA

### Testes por fatia

- B1: listagem/busca, paginação, aluno ativo/inativo, cadastro, validação de menor/responsável, edição parcial e erro 400/404.
- B2: histórico paginado, sem plano, criação/consulta/encerramento de plano, limites de edição, quatro situações de cobrança.
- B3: prévia não altera estado, inativação mostra contagens e resultado, reativação não recria aulas/plano, exportação exige senha, anonimização exige senha+confirmar e passa a estado final.
- B4: mês selecionado, total recebido por data de recebimento, status por vencimento, atraso no fuso São Paulo, baixa integral, cancelamento irreversível e CSV apenas de pagas.
- Em todos: loading, vazio, falha de comunicação, Problem Details, sessão 401 simulada, 403, 404 e 409 conforme o caso.

### Regressão E2E abrangente da Frente B

Depois das fatias B1–B4, executar uma única suíte E2E local abrangente, com mocks/fixtures fiéis ao OpenAPI, cobrindo a jornada ponta a ponta:

1. Abrir Alunos e visualizar lista vazia; cadastrar aluno adulto.
2. Cadastrar aluno menor e exigir nome/contato do responsável; validar bloqueio sem responsável.
3. Buscar, abrir ficha e editar dados.
4. Criar plano mensal ou por aula; consultar histórico de aulas e cobranças com estados.
5. Navegar para Financeiro, consultar mês e cobranças.
6. Registrar baixa integral; verificar que valor/data/forma são apresentados corretamente.
7. Cancelar cobrança elegível e verificar bloqueio de cobrança paga/cancelada.
8. Exportar CSV mensal e validar apenas cobranças pagas no mês de recebimento.
9. Na ficha, consultar prévia de inativação; confirmar; verificar resumo de efeitos; reativar e verificar que aulas/plano não reaparecem.
10. Exportar dados individuais com senha.
11. Consultar prévia de anonimização, confirmar com senha e validar estado final sem dados pessoais.
12. Validar isolamento visual por sessão simulada e que nenhuma chamada não mockada alcance hosts reais.

Os dados devem ser fictícios, controlados e descartáveis. Não usar banco compartilhado, SQL direto ou contas reais. A suíte local deve falhar se tentar acessar o Backend real.

### QA transversal

- Typecheck, lint, testes unitários/componentes, build e Playwright E2E.
- Responsividade em 320, 390, 768, 1024, 1280 e 1440 px; tabelas podem ter região própria de rolagem horizontal com nome acessível.
- Teclado completo, foco visível, labels, fieldsets/legends, mensagens ligadas por aria-describedby, status/alert e prevenção de erro em ações destrutivas.
- Testar contraste em temas claro/escuro e estados de badges; não usar cor como único sinal.
- Conferir zoom 200%/400% e leitores de tela na etapa manual global; registrar limitações sem declarar WCAG não auditada.
- CI verde no SHA exato da PR antes de solicitar merge.

### Fora do QA desta frente (Gate 2)

Não iniciar Docker/Backend, não autenticar contas reais, não executar mutações em banco compartilhado, não validar envio real de e-mail nem declarar integração operacional. Essas validações pertencem à estabilização integrada futura e dependem de autorização/ambiente.

## 11. Critérios de aceite da Frente B

- Todas as telas P11–P19, P28–P30, P32, P49 e P50, além de G10 e da integração G01/P21, classificadas e entregues ou bloqueadas com justificativa. P28/G01 dependem da rota agregada futura do Backend; N3 em P32 é obrigatório.
- Nenhum item M3/evolução/removido implementado.
- Nenhum endpoint, regra de negócio ou cálculo inventado.
- Dados de outro professor não são exibidos; a UI não envia professorId como mecanismo de autorização.
- Prévia/confirmacão/reautenticação respeitadas em ações sensíveis.
- QA local e CI documentados; ressalvas explícitas.
- Integração real com Backend mantida no Gate 2, sem rebaixar a conclusão frontend.

## 12. Próxima ação após aprovação deste plano

1. Iniciar B1–B3; B4 pode avançar nas operações que não dependem da agregação.
2. Acompanhar a evolução futura do Backend para P28/G01 e alinhar N3 de P32 no escopo de UX do Frontend.
3. Coordenar a composição inicial G01/P21 com a Frente C e o responsável pelo shell; confirmar rotas de Alunos/Financeiro antes de codificar.
3. Abrir branch de implementação dedicada à Frente B, a partir da main atualizada.
4. Implementar B1 primeiro; avançar B2, B3 e B4 conforme dependências.
5. Após B1–B4, executar a regressão E2E abrangente e abrir PR(s) com evidências.

**Limite desta documentação:** esta branch registra auditoria e planejamento. Não altera código, OpenAPI, SPECs normativas ou páginas Notion.
