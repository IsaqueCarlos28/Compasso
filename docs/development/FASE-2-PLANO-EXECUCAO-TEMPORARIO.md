# Plano temporário de execução — Fase 2 do Backend

> **Status:** planejamento operacional temporário  
> **Data de referência:** 22/11/2026  
> **Base:** `main` após o merge da PR #28 (`612478a4e3ef0db03dee305a680f8c39ce29727b`)  
> **Escopo:** trilha individual de desenvolvimento do Backend. Este documento **não define a ordem de trabalho da equipe**.

## 1. Objetivo

Registrar a decomposição da Fase 2 em entregas pequenas, verificáveis e com foco único, para preservar a continuidade do trabalho entre sessões e ferramentas de IA.

A Fase 2 trata da conclusão das funcionalidades de Backend que ainda constam como pendentes no inventário técnico, considerando as entregas integradas até a PR #28. A implementação deve seguir as SPECs, a A14 v3.4, as decisões aprovadas e o contrato OpenAPI vigente.

Este arquivo é um **roteiro temporário de execução**, não uma nova fonte de requisitos. Em caso de divergência, não inventar comportamento: interromper o trecho afetado, localizar a fonte normativa (SPEC, A14, decisão registrada e/ou OpenAPI) e solicitar decisão quando necessário.

## 2. Princípios de execução

1. **Uma etapa de foco por vez.** Não iniciar a implementação da etapa seguinte antes de concluir a validação e registrar o resultado da atual.
2. **Escopo pequeno.** Cada etapa deve ter objetivo, arquivos/áreas afetadas, critérios de aceite e testes identificáveis.
3. **Analisar antes de codificar.** Conferir implementação real, SPEC, A14, migrations, OpenAPI e decisões anteriores.
4. **Não ampliar requisitos.** Não adicionar endpoints, tabelas, campos, estados ou comportamentos não aprovados.
5. **Preservar arquitetura modular.** Comunicação entre módulos por Services públicos; sem acesso direto a Repositories de outros módulos. Casos de uso transversais devem ser coordenados em `application`, com atomicidade quando definida.
6. **Preservar segurança e isolamento.** Identidade do professor vem da sessão; nunca confiar em identificadores de titular enviados pelo cliente. Recursos de outro professor devem seguir o comportamento de não exposição definido nas SPECs.
7. **Testar contra PostgreSQL 17.11 com Testcontainers**, mantendo a estratégia já adotada no projeto.
8. **Não alterar migrations já aplicadas.** Qualquer aplicação de migration no Supabase compartilhado exige autorização explícita. A V5 permanece sujeita à conferência e autorização já registradas no plano técnico.
9. **Não fazer merge automaticamente.** Cada entrega passa por revisão, CI e autorização explícita para integração.
10. **Não confundir esta trilha com o planejamento coletivo.** Os demais integrantes podem continuar desenvolvendo e integrando o Frontend em paralelo. Este documento organiza somente a sequência individual de foco no Backend.

## 3. Ciclo obrigatório de cada etapa

Cada etapa deve seguir este ciclo:

1. **Leitura do estado:** conferir branch/base, arquivos atuais, implementação e histórico relevante.
2. **Análise de requisitos:** consultar SPEC, A14, decisões e OpenAPI; identificar conflitos ou lacunas.
3. **Delimitação:** registrar o que entra, o que não entra, critérios de aceite e estratégia de testes.
4. **Implementação:** realizar apenas as alterações necessárias ao escopo aprovado.
5. **QA técnico:** revisar regras de negócio, arquitetura, autorização, validação, transações, erros e regressões.
6. **Testes e CI:** executar testes pertinentes e verificar todos os checks aplicáveis no commit exato.
7. **Revisão e integração:** apresentar evidências; integrar somente após aprovação/autorização explícita.
8. **Sincronização documental:** atualizar `IMPLEMENTATION-STATUS.md` e documentos diretamente afetados quando o estado real mudar.
9. **Passagem de contexto:** registrar conclusão, commit/PR, testes, pendências e a próxima etapa autorizada.

Se a análise encontrar requisito contraditório, migration inesperada, dependência arquitetural não prevista ou necessidade de alterar contrato, a implementação daquela parte deve aguardar a resolução. Não resolver silenciosamente por conveniência.

## 4. Sequência de entregas

### 2.0 — Preparação e delimitação da Fase 2

**Natureza:** análise e planejamento; não é uma etapa de implementação funcional.

Atividades:
- Confirmar o estado atual de `main` após as PRs #25–#28.
- Conferir `IMPLEMENTATION-STATUS.md`, README do Backend, SPECs relevantes, A14 v3.4, migrations e `docs/api/openapi.yaml`.
- Verificar novamente, no código, quais handlers/serviços/testes realmente faltam; não presumir que o inventário anterior continua integralmente atualizado.
- Mapear cada endpoint pendente à SPEC e aos critérios de aceite.
- Identificar dependências entre módulos, riscos de transação, segurança e persistência.
- Confirmar se a V5 é necessária para alguma entrega e manter a regra de autorização explícita antes de aplicá-la no banco compartilhado.
- Criar o escopo objetivo da primeira entrega de implementação.

**Critério de conclusão:** mapa de pendências validado contra o código e fontes normativas, riscos identificados e primeira entrega delimitada. Nenhuma funcionalidade ou migration é alterada nesta etapa.

### 2.1 — Edição cadastral do professor: `PATCH /professor`

**Objetivo:** implementar a atualização parcial dos dados cadastrais diretamente editáveis do professor autenticado.

Escopo inicial:
- Conferir DTOs, entidades, serviços, validações e contrato existentes.
- Implementar JSON Merge Patch conforme SPEC e OpenAPI.
- Garantir atualização apenas do professor associado à sessão.
- Restringir o payload às propriedades declaradas em `ProfessorPatch` no OpenAPI vigente: `nome` e `razaoSocial`. Respeitar `additionalProperties: false` e rejeitar propriedades desconhecidas.
- Validar os tamanhos e demais regras dos campos permitidos. Como ambos são não anuláveis no schema atual, rejeitar `null`; propriedades omitidas preservam os valores existentes.
- O CNPJ não integra o payload de `PATCH /professor`: não o alterar nem ampliar o contrato para permitir sua edição nesta etapa. Sua validação permanece nos fluxos em que o CNPJ é recebido.
- Não permitir que este endpoint altere `email_contato`, `telefone_contato` ou `instagram_url`; esses canais são atualizados pelo fluxo de publicação da página pública.
- Adicionar testes unitários e de integração, inclusive isolamento e entradas inválidas.

**Observação de consistência documental:** a tabela de PROFESSOR na A14 v3.4 ainda descreve CNPJ somente numérico, enquanto a SPEC de Professor, o OpenAPI e a migration V4 já contemplam CNPJ alfanumérico. Para esta etapa, não ampliar o PATCH por causa dessa divergência; qualquer alteração de CNPJ deve seguir a regra vigente da SPEC/contrato e a evolução de schema já aplicada. A harmonização da A14 deve ser tratada como correção documental própria.

**Fora do escopo:** alteração dos canais públicos de contato, edição de conteúdo da página pública e mudanças de autenticação.

**Critério de conclusão:** contrato e implementação compatíveis; testes cobrindo atualização parcial, validações, campos protegidos e isolamento; CI aprovada.

### 2.2 — Entrega real de e-mails transacionais

**Objetivo:** substituir o adaptador de envio NoOp por um provedor real nos fluxos de conta, preservando a abstração interna e o comportamento transacional já existente.

#### 2.2.1 — Seleção e configuração (decisões aprovadas em 22/11/2026)

**Decisões fechadas:**
- **Provedor:** Resend.
- **Integração:** API REST oficial do Resend, sem utilizar o SDK Java.
- **Cliente HTTP:** Spring `RestClient`, já compatível com a stack Spring do Backend.
- **Abstração:** manter `EmailSender` como contrato interno; o restante do domínio não deve depender de classes ou modelos do Resend.
- **Configuração:** chave da API por variável de ambiente `RESEND_API_KEY`; remetente por `RESEND_FROM`. Nenhum segredo ou valor sensível pode ser versionado.
- **Domínio:** a equipe ainda não possui domínio próprio. Isso não bloqueia o desenvolvimento nem os testes iniciais, mas o envio real para destinatários externos ficará condicionado à verificação de um domínio próprio no Resend.
- **Custo:** iniciar no plano gratuito, observando limites e condições vigentes do provedor. Não contratar plano pago nem assumir custos.
- **Execução:** implementação e testes locais serão realizados pelo usuário e sua equipe; esta trilha registra decisões e orienta análise/QA.

**Configurações e cuidados a validar na implementação:**
- Construir o cliente HTTP com endpoint oficial do Resend, autenticação Bearer e timeouts explícitos.
- Validar a configuração necessária na inicialização do adaptador, sem imprimir credenciais.
- Manter o remetente configurável para permitir trocar o endereço após a equipe obter/verificar domínio.
- Não registrar chave, conteúdo sensível, links ou tokens de verificação/recuperação nos logs.
- Mapear respostas HTTP e falhas de rede para erros internos seguros, sem expor detalhes do provedor ao cliente.
- Evitar retentativas automáticas indiscriminadas, pois podem produzir mensagens duplicadas; avaliar idempotência apenas quando apropriado ao fluxo.
- Os testes automatizados devem simular respostas HTTP e não depender de chamadas reais à Internet ou de credenciais do Resend.
- O ambiente de teste do Resend possui limitações; a entrega externa real deve ser validada quando houver domínio próprio verificado.

**Critério de conclusão:** decisões registradas; variáveis e responsabilidades de configuração definidas; nenhuma credencial no repositório; escopo do adaptador delimitado. Esta subetapa não implementa código.

#### 2.2.2 — Adaptador Resend

- Implementar um adaptador que implemente `EmailSender` e use Spring `RestClient` para chamar a API REST do Resend.
- Manter os modelos internos (`EmailMessage`) e a composição de mensagens (`EmailsDeConta`) independentes do provedor.
- Não mover regras de negócio, geração/validação de tokens ou decisões de conta para o adaptador.
- Configurar autenticação, remetente, timeouts e tratamento de respostas/erros.
- Definir explicitamente como o adaptador é selecionado por ambiente, preservando o uso de mocks nos testes e evitando que produção opere silenciosamente com NoOp.
- Criar testes unitários/HTTP simulados para sucesso, erros 4xx/5xx, falha de conexão, timeout e configuração ausente/inválida.

**Critério de conclusão:** adaptador isolado, configurável, testável sem rede externa e sem alteração indevida dos fluxos de negócio.

#### 2.2.3 — Fluxos de conta

- Integrar o adaptador aos fluxos já existentes de verificação de e-mail, reenvio, recuperação de senha e notificações previstas nas SPECs.
- Preservar o envio após commit por meio do `EmailDispatcher`; não enviar antes da confirmação da transação.
- Preservar os limites, expiração, uso único e políticas anti-enumeração já implementados.
- Não alterar templates, conteúdo ou regras de negócio sem conferir as SPECs e o comportamento existente.
- Garantir que falha de envio não reverta uma operação de conta já confirmada nem exponha se um endereço está cadastrado.

**Critério de conclusão:** os fluxos usam o adaptador real quando configurado e mantêm seus contratos e regras existentes.

#### 2.2.4 — Resiliência, segurança e observabilidade

- Revisar timeouts, classificação de erros e comportamento diante de indisponibilidade/limites do provedor.
- Garantir logs úteis para diagnóstico, sem credenciais, tokens, links de ação ou conteúdo sensível.
- Não adicionar retries sem estratégia segura contra duplicidade.
- Não expor respostas brutas do Resend aos clientes da API.
- Verificar que falhas após commit são registradas e tratadas sem comprometer a transação original.

**Critério de conclusão:** falhas do provedor são tratadas de forma previsível, segura e observável.

#### 2.2.5 — Validação

- Executar testes automatizados com HTTP simulado, além da suíte PostgreSQL 17.11/Testcontainers.
- Validar os fluxos de cadastro/verificação, reenvio e recuperação de senha.
- Fazer teste de entrega controlado conforme as limitações do ambiente Resend disponível.
- Registrar explicitamente o que foi validado por simulação e o que depende de domínio próprio para comprovar entrega externa.

**Critério de conclusão:** testes e CI aprovados; fluxos verificados; limitações de entrega externa documentadas.

**Critério geral de conclusão da 2.2:** integração Resend funcional e segura, sem acoplamento do domínio ao provedor; testes automatizados e CI aprovados; entrega real validada até onde o ambiente de teste permitir, com dependência de domínio próprio claramente registrada.

### 2.3 — Administração e publicação da página pública

Esta frente deve ser dividida para evitar misturar consulta, publicação transacional e validações.

#### 2.3.1 — Consulta autenticada da configuração: `GET /publico/perfil`

- Consultar a configuração editorial e modalidades do professor autenticado.
- Compor a resposta com os canais públicos de contato mantidos no módulo `professor`, conforme a SPEC.
- Respeitar allowlist de campos e isolamento.
- Não serializar entidades diretamente.

**Critério de conclusão:** resposta administrativa correta para o titular, sem dados de outros professores ou campos internos, com testes de autorização e contrato.

#### 2.3.2 — Publicação do snapshot: `POST /publico/perfil/publicacao`

- Receber o snapshot completo aprovado pelo usuário.
- Validar perfil, modalidades e canais públicos.
- Coordenar a persistência em `pagina_publica` e `professor` pela camada `application`.
- Executar a operação como uma única transação.
- Preservar modalidades omitidas como despublicadas, não excluídas fisicamente, conforme SPEC.
- Não introduzir endpoint de rascunho, tabela de versões ou salvamento de prévia.

**Critério de conclusão:** publicação completa e atômica; qualquer falha reverte todas as alterações; testes de sucesso, validação, isolamento e rollback.

#### 2.3.3 — Revisão de consistência da administração

- Conferir coerência entre consulta, snapshot de publicação, persistência e SPEC.
- Conferir datas de atualização de valores, estado publicado e modalidades.
- Validar contrato OpenAPI e cenários de regressão.

**Critério de conclusão:** fluxo administrativo completo consistente com as decisões aprovadas e coberto por testes.

**Nota de responsabilidade:** a prévia é estado temporário no Frontend. Esta trilha de Backend não deve criar persistência ou endpoint para prévia.

### 2.4 — Consulta pública por slug: `GET /publico/{slug}`

**Objetivo:** disponibilizar a página publicada sem autenticação, exclusivamente com dados públicos permitidos.

Escopo:
- Compor DTO a partir de dados públicos do professor, perfil e modalidades publicadas.
- Retornar somente conteúdo efetivamente publicado.
- Respeitar `mostrar_valores` e as regras de exibição de preço/data de atualização.
- Expor apenas campos explicitamente permitidos; nunca dados de alunos, responsáveis, agenda, pagamentos, credenciais ou atributos internos.
- Validar slug inexistente/não publicado, URLs e conteúdo conforme SPEC.
- Testar isolamento entre professores e ausência de vazamento de dados.

**Critério de conclusão:** consulta pública anônima e segura, com DTO allowlist, regras de visibilidade e testes de contrato/segurança aprovados.

### 2.5 — Analytics anônimo da página pública

**Objetivo:** registrar eventos permitidos e fornecer indicadores agregados.

Escopo:
- Implementar registro de visita e clique no CTA em `POST /publico/{slug}/eventos`.
- Implementar consulta autenticada de totais em `GET /publico/indicadores`.
- Persistir somente tipo e momento do evento, associados ao perfil/professor conforme modelo aprovado.
- Não registrar IP, cookies, fingerprint ou identificador do visitante.
- Exibir totais e conversão sem filtros temporais, conforme SPEC.
- Garantir que falha de analytics não prejudique a renderização/consulta da página pública.

**Critério de conclusão:** eventos e indicadores correspondem às regras de anonimato e agregação, com testes de persistência, autorização e falha isolada.

### 2.6 — Exportação dos dados da conta: `POST /account/exportacao`

**Objetivo:** permitir ao titular exportar os dados previstos antes do encerramento da conta.

Escopo:
- Conferir precisamente quais dados de cada módulo são exportáveis segundo SPEC/A14 e regras de retenção.
- Coordenar consultas pelos Services públicos dos módulos, sem acesso cruzado a Repositories.
- Exigir nova autenticação por senha.
- Gerar CSV UTF-8 com escaping RFC 4180 e proteção contra injeção de fórmulas conforme regras já definidas.
- Não encerrar conta nem invalidar sessão ao exportar.
- Preservar o fluxo mesmo com aceite legal pendente, conforme SPEC.
- Testar conteúdo, autorização, isolamento, encoding e segurança do CSV.

**Critério de conclusão:** arquivo contém exatamente os dados autorizados, em formato seguro, e a operação não altera o estado da conta.

### 2.7 — Encerramento da conta: `POST /account/encerramento`

**Objetivo:** implementar o encerramento coordenado da conta, respeitando retenção e obrigações legais.

**Pré-condição obrigatória:** antes de implementar, revisar as regras de retenção, anonimização/exclusão e dependências entre módulos com base nas fontes normativas. Se houver lacuna ou ambiguidade, solicitar decisão; não inferir política legal.

Escopo após validação:
- Exigir senha e confirmação explícita.
- Coordenar os módulos envolvidos pela camada `application`.
- Preservar registros sujeitos à retenção legal e aplicar as regras aprovadas.
- Garantir atomicidade das alterações de domínio.
- Invalidar a sessão após conclusão.
- Solicitar e-mail de confirmação após a conclusão.
- Manter o fluxo acessível mesmo com aceite legal pendente, conforme SPEC.
- Testar autorização, isolamento, rollback, estado final e efeitos de sessão/notificação.

**Critério de conclusão:** encerramento consistente e atômico, com retenções respeitadas, sessão invalidada e notificação solicitada; testes e revisão de segurança aprovados.

### 2.8 — Regressão e fechamento da Fase 2

Atividades:
- Reexecutar testes unitários e de integração com PostgreSQL 17.11/Testcontainers.
- Revisar fluxos de professor, conta/e-mail, página pública, analytics e exportação/encerramento.
- Validar autorização, isolamento entre professores, transações, rollback, concorrência e erros.
- Validar OpenAPI, schemas, exemplos e execução da validação de contrato.
- Revisar migrations sem alterar migrations já aplicadas.
- Atualizar `IMPLEMENTATION-STATUS.md`, README e SPECs afetadas.
- Registrar pendências que pertençam às fases seguintes, sem antecipar escopo de Docker/CD/deploy.

**Critério de conclusão:** todas as funcionalidades da Fase 2 previstas para o MVP implementadas e validadas; CI aprovada; documentação fiel ao código; pendências remanescentes explicitamente classificadas.

## 5. Ordem resumida

| Ordem | Etapa | Entrega |
|---|---|---|
| 1 | 2.0 | Preparação e delimitação |
| 2 | 2.1 | `PATCH /professor` |
| 3 | 2.2 | E-mail transacional real |
| 4 | 2.3.1 | Consulta administrativa da página |
| 5 | 2.3.2 | Publicação transacional |
| 6 | 2.3.3 | Revisão de consistência |
| 7 | 2.4 | Consulta pública por slug |
| 8 | 2.5 | Analytics |
| 9 | 2.6 | Exportação da conta |
| 10 | 2.7 | Encerramento da conta |
| 11 | 2.8 | Regressão e fechamento |

A sequência acima é a ordem de foco individual proposta para este plano. Dependências técnicas descobertas na etapa 2.0 podem justificar reordenamento, desde que a mudança seja registrada e não contrarie decisões aprovadas.

## 6. Controle de progresso

Manter este quadro atualizado ao final de cada etapa:

| Etapa | Estado | Evidência/PR/commit | Pendências |
|---|---|---|---|
| 2.0 | Concluída | Auditoria em 21/11/2026; main `1722b35074104085a88e2083cd8a45f13cbc0b7d` | Divergência documental A14/SPEC/OpenAPI sobre CNPJ registrada; não afeta o escopo do PATCH. |
| 2.1 | Concluída | [PR #28](https://github.com/IsaqueCarlos28/Compasso/pull/28); HEAD validado `23c7b9e4d6b9afaecb709164c3dc1f4aedda89ad` | QA técnico aprovado; 207 testes, 0 falhas/erros; CI #142 aprovada (Backend PostgreSQL 17.11/Testcontainers e validação OpenAPI). Permanecem 8 warnings `tag-description` preexistentes no OpenAPI, não bloqueantes. Merge autorizado em 22/11/2026. |
| 2.2 | Em análise | Decisões da subetapa 2.2.1 registradas nesta branch em 22/11/2026; integração escolhida: Resend via Spring RestClient. | Implementação local ainda não iniciada; envio real externo depende de domínio próprio verificado. |
| 2.3.1 | Não iniciada | — | — |
| 2.3.2 | Não iniciada | — | — |
| 2.3.3 | Não iniciada | — | — |
| 2.4 | Não iniciada | — | — |
| 2.5 | Não iniciada | — | — |
| 2.6 | Não iniciada | — | — |
| 2.7 | Não iniciada | — | — |
| 2.8 | Não iniciada | — | — |

Estados permitidos: **Não iniciada**, **Em análise**, **Em implementação**, **Em QA**, **Aguardando decisão**, **Concluída** e **Bloqueada**.

Ao concluir uma etapa, registrar pelo menos:
- data;
- PR e commit integrado (quando aplicável);
- arquivos/documentos atualizados;
- testes executados e resultado;
- checks de CI do SHA validado;
- ressalvas conhecidas;
- próxima etapa autorizada.

## 7. Limites e relação com as fases seguintes

Este roteiro cobre a conclusão funcional do Backend. Não antecipa:
- hardening transversal de segurança e configuração de produção além do necessário para cada funcionalidade;
- migration V5 aplicada ao banco compartilhado sem autorização;
- Docker/Compose;
- pipeline de CD, registry e publicação;
- primeira implantação hospedada.

Esses itens permanecem no planejamento de preparação/deploy do Backend e serão tratados nas fases próprias já registradas na documentação do projeto.

A primeira implantação hospedada do Backend poderá ocorrer quando estiver implementado, testado, preparado e autorizado, independentemente da conclusão do Frontend. Isso não define infraestrutura permanente nem altera o trabalho paralelo dos demais integrantes.

## 8. Como uma IA deve retomar este plano

Ao retomar o trabalho em outra conversa ou ferramenta:

1. Ler este arquivo integralmente.
2. Ler `docs/development/IMPLEMENTATION-STATUS.md` e conferir o estado real de `main`/PRs; este quadro pode estar desatualizado.
3. Identificar a primeira etapa não concluída e conferir se existe trabalho/PR em andamento.
4. Não assumir que uma etapa está concluída apenas porque o texto diz isso; exigir evidência no código, testes e CI.
5. Trabalhar somente na etapa ativa, salvo autorização explícita para ampliar o escopo.
6. Consultar as fontes normativas e decisões anteriores antes de propor alteração de comportamento.
7. Nunca aplicar migrations no banco compartilhado, fazer merge, publicar ou alterar infraestrutura sem autorização explícita.
8. Atualizar este roteiro e o inventário técnico ao encerrar cada etapa.

**Próximo passo registrado:** a subetapa **2.2.1 — Seleção e configuração** está concluída quanto às decisões de provedor e cliente HTTP: Resend via API REST com Spring `RestClient`, chave em `RESEND_API_KEY` e remetente em `RESEND_FROM`. A equipe ainda não possui domínio próprio; portanto, o desenvolvimento e os testes simulados podem começar, mas a comprovação de entrega real a destinatários externos dependerá da verificação futura de um domínio. O próximo foco é **2.2.2 — Adaptador Resend**. Nenhum código foi implementado nesta branch. A implementação continuará sendo feita localmente pelo usuário e sua equipe, com análise e QA assistidos.
