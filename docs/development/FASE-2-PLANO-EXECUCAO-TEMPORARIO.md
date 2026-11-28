# Plano temporário de execução — Fase 2 do Backend

> **Registro histórico — não é plano ativo de execução.** Este roteiro documenta a sequência e as evidências das fases anteriores do Backend/Docker/CD. O Backend MVP e as Fases 1–5 de infraestrutura já foram integrados; não retome etapas deste arquivo automaticamente. Para o estado atual, consulte o [README raiz](../../README.md), as [SPECs](../specs/README.md), a [arquitetura](../architecture/BACKEND-ARCHITECTURE.md), o [CI-SETUP](CI-SETUP.md) e o [plano de infraestrutura](DEPLOYMENT-DOCKER-CD.md). O arquivo permanece preservado enquanto seu conteúdo histórico é avaliado.

> **Status:** planejamento operacional temporário  
> **Data de referência:** 23/11/2026  
> **Base:** `origin/main` após os merges das PRs #33 (Fase 2.5 — Analytics) e #32 (Fase 2.6 — RF44), incluindo PRs #28, #29 e #30
> **Escopo:** trilha individual de desenvolvimento do Backend. Este documento **não define a ordem de trabalho da equipe**.

## 1. Objetivo

Registrar a decomposição da Fase 2 em entregas pequenas, verificáveis e com foco único, para preservar a continuidade do trabalho entre sessões e ferramentas de IA.

A Fase 2 trata da conclusão das funcionalidades de Backend que ainda constam como pendentes no inventário técnico, considerando as entregas integradas até a PR #32, mantendo a base já registrada anteriormente. A implementação deve seguir as SPECs, a A14 v3.4, as decisões aprovadas e o contrato OpenAPI vigente.

Este arquivo é um **roteiro temporário de execução**, não uma nova fonte de requisitos. Em caso de divergência, não inventar comportamento: interromper o trecho afetado, localizar a fonte normativa (SPEC, A14, decisão registrada e/ou OpenAPI) e solicitar decisão quando necessário.

## 1.1. Sequência individual de foco do projeto

Esta sequência organiza o foco individual do desenvolvimento; não determina a ordem de trabalho da equipe.

1. **Concluir funcionalmente o Backend:** revisar o estado integrado e concluir as operações pendentes, incluindo os fluxos de conta/e-mail, perfil do professor e página pública.
2. **Fechamento técnico e integração:** revisar OpenAPI e SPECs; validar CORS, CSRF, cookies e sessões; resolver a migration V5 no Supabase Dev somente após conferência e autorização explícita; executar testes integrados, regressão e verificações de segurança aplicáveis.
3. **Docker e conteinerização:** preparar Dockerfiles, Docker Compose, configuração por ambiente e validar a aplicação conteinerizada.
4. **CD e preparação do deploy:** preparar build e publicação de artefatos versionados, pipeline, secrets/variáveis, health checks, smoke tests e procedimento de rollback.
5. **Deploy de produção:** realizar somente na preparação para a apresentação e entrega do PI, conforme a SDA-010, mediante aprovação/acionamento explícito.
Esta trilha cobre exclusivamente o Backend. O desenvolvimento funcional do Frontend não é uma etapa deste plano; UX/UI, protótipos e planejamento visual podem continuar em paralelo, sem alterar a sequência técnica do Backend.

Backend pronto para consumo pelo Frontend não significa publicação em produção; Docker e CD são preparados nas etapas próprias, e o deploy de produção permanece reservado à janela definida pela SDA-010.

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
8. **Sincronização documental:** atualizar o README, SPECs e documentos operacionais diretamente afetados quando o estado real mudar.
9. **Passagem de contexto:** registrar conclusão, commit/PR, testes, pendências e a próxima etapa autorizada.

Se a análise encontrar requisito contraditório, migration inesperada, dependência arquitetural não prevista ou necessidade de alterar contrato, a implementação daquela parte deve aguardar a resolução. Não resolver silenciosamente por conveniência.

## 4. Sequência de entregas

### 2.0 — Preparação e delimitação da Fase 2

**Natureza:** análise e planejamento; não é uma etapa de implementação funcional.

Atividades:
- Confirmar o estado atual de `main` após as PRs #25–#30.
- Conferir README raiz/Backend, SPECs relevantes, A14 vigente, migrations e `docs/api/openapi.yaml`.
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

**Objetivo:** substituir o adaptador temporário de envio NoOp por uma implementação real usando a API REST do Resend, preservando a abstração interna, os fluxos de conta e o comportamento transacional já existente. O Compasso continuará sendo um monólito modular; o Resend é um provedor externo, não um microsserviço da aplicação.

#### 2.2.1 — Estratégia e configuração

**Concluída.**

- Resend escolhido como provedor inicial, acessado via API REST HTTPS (`POST https://api.resend.com/emails`) com Spring `RestClient`; sem SMTP e sem SDK específico do Resend.
- Configuração por `EMAIL_PROVIDER`, `EMAIL_FROM` e `RESEND_API_KEY`.
- Seleção explícita do provedor: `EMAIL_PROVIDER` obrigatório; `resend` exige `RESEND_API_KEY` e `EMAIL_FROM` válidos; `noop` apenas quando selecionado explicitamente.
- Ausência de fallback silencioso para NoOp e sem fallback silencioso de remetente.
- Abstração interna preservada: `EmailSender` permanece como contrato do Compasso; `EmailDispatcher` preserva envio após commit.

#### 2.2.2 — Adaptador Resend

**Concluída.**

- `ResendEmailSender` implementado como adaptador de `EmailSender`, utilizando Spring `RestClient`.
- Contrato interno `EmailSender` preservado; fluxos de domínio/conta não dependem de detalhes HTTP do provedor.
- Envio de conteúdo em texto (`text`), com mapeamento de remetente (`EMAIL_FROM`), destinatário, assunto e corpo a partir do modelo interno existente.
- Interpretação da resposta do provedor e captura do identificador do e-mail enviado, sem expor detalhes desnecessários às camadas superiores.

#### 2.2.3 — Erros, timeouts e segurança

**Concluída.**

- Timeouts HTTP explícitos configurados no `ResendEmailConfig` (conexão 5s, leitura 10s).
- Tratamento de erros HTTP e falhas de comunicação (400, 401, 403, 429, 5xx, timeout/indisponibilidade e erro inesperado) com `EmailSendException` segura.
- Mensagens de erro sanitizadas: sem encadeamento de corpo bruto HTTP do Resend, sem exposição de credenciais, tokens, links, destinatários sensíveis ou conteúdo sensível.
- `EmailDispatcher` preserva envio após commit e captura `RuntimeException`, sem reverter operação já confirmada.
- Testes automatizados correspondentes cobrindo adapter, seleção/configuração e comportamento transacional do dispatcher.

#### 2.2.4 — Integração com fluxos de conta

**Concluída.**

- Fluxos exercitados na aplicação em execução:
  - Cadastro e envio de verificação de e-mail.
  - Solicitação de recuperação de senha.
  - Reenvio de verificação.
  - Confirmação de verificação utilizando o token recebido por e-mail.
- A entrega real foi confirmada pelo usuário na caixa de entrada autorizada da conta Resend.
- Aceitação da operação de negócio (HTTP 202/204 conforme fluxo) foi diferenciada da confirmação de entrega pelo provedor/caixa autorizada.
- Importante: a confirmação de redefinição de senha com um token novo não foi executada nesta rodada. Não declarar esse cenário como validado ponta a ponta.

#### 2.2.5 — Ambientes e documentação

**Parcialmente concluída.**

- Configuração local validada com Resend (aplicação em execução com configuração efetiva de provedor real).
- Variáveis de ambiente documentadas (`EMAIL_PROVIDER`, `EMAIL_FROM`, `RESEND_API_KEY`) em `.env.example` e `backend/README.md`; chave real não versionada.
- Teste local realizado com remetente `onboarding@resend.dev`.
- Configuração do ambiente hospedado e seus secrets ainda pendente (nenhum deploy realizado nesta rodada).
- O remetente de teste `onboarding@resend.dev` possui restrições de destinatários: entrega real limitada ao endereço autorizado pela conta Resend.
- O envio para destinatários arbitrários depende de domínio próprio verificado no Resend. A compra/configuração de domínio não é requisito para concluir a implementação local.

#### 2.2.6 — QA e validação final

**Parcialmente concluída.**

#### Testes automatizados

- Testes específicos de e-mail: **21 testes, 0 falhas, 0 erros, 0 ignorados**.
- Suíte completa: **228 testes, 0 falhas, 0 erros, 0 ignorados**.
- Banco utilizado: PostgreSQL 17.11 via Testcontainers.
- Cobertura automatizada relevante: adapter Resend com `MockRestServiceServer` (sucesso, headers, payload, ID, 400/401/403/429/5xx, timeout/indisponibilidade), seleção/configuração com propriedades reais de `application.properties`, e `EmailDispatcher` (após commit, rollback, falha de provedor após commit sem reverter transação, envio sem transação ativa).

#### Smoke test HTTP

- Aplicação executada localmente: `http://localhost:8080` (health check: HTTP 200).
- Banco utilizado: Supabase de desenvolvimento.
- Fluxos exercitados e aprovados: autenticação e sessão; aceite de termos e políticas; consulta e atualização do professor; cadastro, consulta e atualização de alunos; criação, consulta e atualização de planos; consulta e exportação de cobranças; listagem de aulas e histórico; prévia, inativação e reativação de alunos; prévia de anonimização e exportação de dados; logout e proteção de sessão após logout.
- Os endpoints e resultados HTTP estão registrados no relatório desta rodada; este documento mantém apenas o resumo operacional relevante.

#### Entrega real de e-mails

- Cadastro: HTTP 202 (aceitação da operação de negócio).
- Recuperação de senha: HTTP 202.
- Reenvio de verificação: HTTP 202.
- Confirmação de verificação: HTTP 204 (token recebido por e-mail).
- Usuário confirmou recebimento real do e-mail na caixa autorizada da conta Resend.
- Diferença registrada: aceitação da operação de negócio não equivale, por si só, à confirmação de entrega pelo provedor; nesta rodada houve confirmação de recebimento pelo usuário na caixa autorizada.

#### Limitações do smoke test

1. Criação, edição, prévia, remarcação, alteração de status e cancelamento de aulas não foram exercitados integralmente via HTTP, pois o backend não expõe endpoint de modalidade necessário para criar uma aula.
2. A confirmação de recuperação de senha com token novo não foi executada.
3. Alguns estados específicos de cobrança não foram preparados para validar baixa/cancelamento ponta a ponta.
4. Os fluxos administrativos/públicos ainda não implementados não foram considerados parte desta rodada.

Esses pontos não são classificados como falhas da implementação.

**Critério geral de conclusão da 2.2:** adaptador Resend REST funcional e seguro; abstração interna e envio após commit preservados; configuração local/hospedada documentada; testes automatizados e CI aprovados; teste real de entrega registrado dentro das limitações do remetente de teste. Envio para destinatários arbitrários permanece condicionado à verificação de domínio próprio.

### 2.3 — Administração e publicação da página pública

Esta frente deve ser dividida para evitar misturar consulta, publicação transacional e validações.

#### 2.3.0 — Garantia do perfil inicial

**Estado:** concluída.

- Garantir a criação do perfil público inicial no cadastro do professor e backfill para professores existentes, conforme migrations e serviços da Fase 2.3.0.
- Preservar atomicidade do cadastro e idempotência do backfill.

**Critério de conclusão:** perfil público inicial criado de forma consistente para professores novos e existentes; testes e regressão aprovados.

#### 2.3.1 — Consulta autenticada da configuração: `GET /publico/perfil`

**Estado:** concluída.

- Consultar a configuração editorial e modalidades do professor autenticado.
- Compor a resposta com os canais públicos de contato mantidos no módulo `professor`, conforme a SPEC.
- Respeitar allowlist de campos e isolamento.
- Não serializar entidades diretamente.

**Critério de conclusão:** resposta administrativa correta para o titular, sem dados de outros professores ou campos internos, com testes de autorização e contrato.

#### 2.3.2 — Publicação do snapshot: `POST /publico/perfil/publicacao`

**Estado:** Concluída.

- Implementação da publicação realizada na branch `feature/backend-perfil-publico-inicial`.
- Correções da primeira rodada de QA implementadas; commits `9a68cdc`, `e366726` e `c13fab3` registram as correções e a atualização documental.
- A implementação e as correções passaram pela revisão técnica.
- A entrega foi integrada à `main` pela PR #30 (merge commit `a049a30c90a0eebc16020bbe1f09efcd261e6728`).

- Receber o snapshot completo aprovado pelo usuário.
- Validar perfil, modalidades e canais públicos.
- Coordenar a persistência em `pagina_publica` e `professor` pela camada `application`.
- Executar a operação como uma única transação.
- Preservar modalidades omitidas como despublicadas, não excluídas fisicamente, conforme SPEC.
- Não introduzir endpoint de rascunho, tabela de versões ou salvamento de prévia.

**Critério de conclusão:** publicação completa e atômica; qualquer falha reverte todas as alterações; testes de sucesso, validação, isolamento e rollback.

#### 2.3.3 — Revisão de consistência da administração

**Estado:** Concluída.

- Revisão transversal realizada; inconsistências identificadas e corrigidas em rodada própria.
- Correção bloqueadora: publicação com `mostrarValores=false` preserva `valor` e `valorAtualizadoEm` persistidos; resposta/GET continuam ocultando por `null`.
- Correções importantes: colisão de slug tratada explicitamente (checagem preventiva + identificação da constraint `uq_perfil_slug`), GET administrativo com perfil ausente mantém 500 e OpenAPI documenta `500` Problem Details, validação de `valor` com `@Digits(integer=8,fraction=2)` para `NUMERIC(10,2)`.
- Ajustes secundários: código de validação para ID duplicado de modalidade padronizado como `DUPLICATE_VALUE`; `existsBySlug` removido em favor de `findBySlug`; pré-condição documentada em `ProfessorService.atualizarCanaisPublicos`.
- Validação: testes `pagina_publica` 40/0/0/0; suíte completa backend 271/0/0/0 (PostgreSQL 17.11/Testcontainers); OpenAPI lint válido (8 warnings preexistentes).

**Critério de conclusão:** fluxo administrativo completo consistente com as decisões aprovadas e coberto por testes.

**Decisão aprovada após a revisão transversal — separação de visibilidade administrativa e pública:**

- O GET autenticado `GET /publico/perfil` deve retornar os valores e as datas de atualização efetivamente persistidos para todas as modalidades do professor, independentemente de `mostrarValores`. A resposta alimenta o editor e permite reconstruir o snapshot completo após recarregar a página.
- A consulta pública `GET /publico/{slug}` continua respeitando `mostrarValores`: quando falso, deve retornar `valor=null` e `valorAtualizadoEm=null` (ou a representação pública equivalente já definida no contrato), sem disponibilizar os preços ao visitante.
- A regra `mostrarValores` controla a exposição pública, não a capacidade do titular autenticado de consultar e administrar seus próprios dados.
- A publicação continua preservando os preços persistidos quando `mostrarValores=false`; não apagar nem sobrescrever esses valores apenas por estarem ocultos publicamente.
- Esta decisão não altera banco, migrations, payload de publicação ou persistência. Antes de implementar a consulta pública da Fase 2.4, atualizar a SPEC `docs/specs/pagina-publica.md` e o OpenAPI para separar explicitamente os DTOs/ schemas administrativo e público. Não reutilizar um schema de modalidade com semânticas diferentes sem documentar a distinção.
- O comportamento anterior da resposta administrativa, que ocultava preços quando `mostrarValores=false`, fica substituído por esta decisão.

**Nota de responsabilidade:** a prévia é estado temporário no Frontend. Esta trilha de Backend não deve criar persistência ou endpoint para prévia.

### 2.4 — Consulta pública por slug: `GET /publico/{slug}`

**Estado:** Concluída e integrada à `main` pela PR #30 (merge commit `a049a30c90a0eebc16020bbe1f09efcd261e6728`).

**Objetivo:** disponibilizar a página publicada sem autenticação, exclusivamente com dados públicos permitidos.

Escopo:
- Compor DTO a partir de dados públicos do professor, perfil e modalidades publicadas.
- Retornar somente conteúdo efetivamente publicado.
- Respeitar `mostrar_valores` exclusivamente na representação pública: quando falso, não disponibilizar `valor` nem `valor_atualizado_em` ao visitante. O GET administrativo autenticado mantém acesso aos valores persistidos para edição.
- Expor apenas campos explicitamente permitidos; nunca dados de alunos, responsáveis, agenda, pagamentos, credenciais ou atributos internos.
- Validar slug inexistente/não publicado, URLs e conteúdo conforme SPEC.
- Testar isolamento entre professores e ausência de vazamento de dados.

**Critério de conclusão:** consulta pública anônima e segura, com DTO allowlist, regras de visibilidade e testes de contrato/segurança aprovados.

### 2.5 — Analytics anônimo da página pública

**Objetivo:** registrar eventos permitidos e fornecer indicadores agregados, preservando anonimato.

Escopo geral:
- Implementar registro de visita e clique no CTA em `POST /publico/{slug}/eventos`.
- Implementar consulta autenticada de totais em `GET /publico/indicadores`.
- Persistir somente tipo e momento do evento, associados ao perfil/professor conforme modelo aprovado.
- Não registrar IP, cookies, fingerprint ou identificador do visitante.
- Exibir totais e conversão sem filtros temporais, conforme SPEC.
- Garantir que falha de analytics não prejudique a renderização/consulta da página pública.

#### 2.5.0 — Auditoria e consolidação documental

- Revisão da SPEC `docs/specs/pagina-publica.md`.
- Revisão do OpenAPI `docs/api/openapi.yaml`.
- Revisão deste plano.
- Compatibilidade com A14 e migration V1 existente (tabela `evento_analytics`).

**Critério de conclusão:** documentação coerente com as decisões aprovadas; esta etapa é apenas documental e não deve ser considerada concluída antes da revisão da alteração.

#### 2.5.1 — Persistência de Analytics

- Entidade/mapeamento conforme arquitetura existente.
- Persistência dos dois tipos de evento.
- Associação correta a professor e perfil.
- Mapeamento dos enums (`VISITA`/`CLIQUE_WHATSAPP` → `visualizacao`/`clique_whatsapp`).
- Testes de persistência e anonimato.

**Fora do escopo:** nova migration, coluna ou tabela.

#### 2.5.2 — Registro público de eventos

- `POST /api/v1/publico/{slug}/eventos`.
- Validação de slug e perfil publicado.
- Validação do tipo de evento.
- Obtenção de professor e perfil a partir do próprio perfil (`PerfilPublicoService.consultarPorSlug()`).
- Segurança, CSRF e filtros transversais (matcher genérico de GET, `LegalAcceptanceFilter`).
- Testes de API.

#### 2.5.3 — Consulta de indicadores

- `GET /api/v1/publico/indicadores`.
- Autorização por professor autenticado.
- Consulta agregada no PostgreSQL.
- Cálculo da taxa de conversão: `(totalCliques / totalVisitas) * 100`, duas casas decimais, `0.00` sem visitas, sem limite de 100%.
- Testes de isolamento e cálculos.

#### 2.5.4 — Revisão transversal e QA

- Testes de regressão.
- Revisão de anonimato.
- Revisão de segurança.
- Verificação OpenAPI.
- Revisão de arquitetura.
- Validação final antes de PR.

**Testes previstos (PostgreSQL via Testcontainers; não utilizar H2):**
- Persistência de visita e clique; associação correta de professor e perfil; mapeamento API/banco; restrições de integridade.
- Slug inexistente ou não publicado; tipos inválidos.
- Requisição anônima com CSRF válido; requisição sem CSRF.
- Usuário autenticado com aceite legal pendente.
- Indicadores sem eventos; taxa normal; taxa com cliques superiores a visitas; taxa com zero visitas.
- Isolamento entre professores; acesso anônimo aos indicadores.
- Falhas de persistência; independência da renderização da página em relação ao Analytics.

**Observações arquiteturais a preservar:**
- `PerfilPublicoService.consultarPorSlug()` já localiza perfis públicos publicados; o perfil contém `professorId`.
- Não acessar diretamente repositórios de outros módulos; usar Services públicos (`ProfessorService` é a interface pública do módulo de professor).
- O endpoint de indicadores deve resolver o professor autenticado pelo serviço apropriado.
- A consulta de indicadores deve ser agregada no PostgreSQL, sem carregar todos os eventos em memória.
- A consulta pública da página não deve depender do sucesso do Analytics.
- Segurança transversal (SecurityConfig): o matcher genérico `GET /api/v1/publico/*` utiliza `permitAll()`; requisito obrigatório: `GET /api/v1/publico/indicadores` deve exigir autenticação, com regra específica antes do matcher genérico; `POST /api/v1/publico/{slug}/eventos` deve permitir usuário anônimo mantendo CSRF; não liberar genericamente todas as rotas públicas.
- Segurança transversal (LegalAcceptanceFilter): a página pública e o registro público de eventos devem possuir exceções específicas, permitindo funcionamento mesmo com sessão autenticada e aceite legal pendente; `GET /api/v1/publico/indicadores` deve continuar sujeito às regras de autenticação e aceite legal; não criar exceção genérica para `/api/v1/publico/**`. O filtro atual bloqueia usuários autenticados com aceite pendente em praticamente todas as rotas `/api/`, o que pode bloquear `GET /api/v1/publico/{slug}` e `POST /api/v1/publico/{slug}/eventos`.

**Critério de conclusão:** eventos e indicadores correspondem às regras de anonimato e agregação, com testes de persistência, autorização e falha isolada.

### 2.6 — Exportação dos dados da conta: POST /account/exportacao

**Objetivo:** permitir ao titular exportar, antes do encerramento, os dados essenciais da conta e da operação no MVP, sem produzir um backup integral do sistema.

**Escopo aprovado:**
- Professor/conta.
- Alunos.
- Planos de pagamento.
- Financeiro (registros de cobrança do titular, conforme o mapeamento fechado na etapa 2.6.1).

**Fora do escopo:**
- Agenda como conjunto independente de dados.
- Página pública.
- Analytics, inclusive eventos ou indicadores agregados.
- Aceites legais.
- Credenciais, hashes de senha, tokens, cookies, sessões e controles internos de segurança.

**Decisões já consolidadas:**
- Um único arquivo CSV; não gerar ZIP nem arquivos separados.
- Identificar o tipo de registro e preservar IDs/referências relacionais quando aplicável.
- Operação exclusivamente read-only: não alterar dados, encerrar conta ou invalidar sessão.
- Exigir nova autenticação por senha conforme o contrato existente.
- Avaliar transação REPEATABLE_READ para consistência do conjunto exportado; validar a estratégia com PostgreSQL e duração da coleta antes de fixá-la.
- Não alterar o endpoint nem o formato de autenticação já publicados no OpenAPI.
- A exportação deve permanecer acessível com aceite legal pendente, conforme RF35/RF44.

**Especificação consolidada:** o mapeamento de campos, os quatro tipos de registro, os estados históricos, as referências financeiras a aulas, o cabeçalho/ordem de colunas, nulos, datas, encoding/BOM, delimitador, CRLF, precisão monetária, escaping RFC 4180 e critérios de neutralização de CSV Injection foram definidos em `docs/specs/usuario.md` e refletidos no OpenAPI quando aplicável. A exportação mensal financeira (RF42) não define os filtros da exportação da conta (RF44). A compatibilidade visual e comportamental do arquivo ainda depende da validação manual em Excel e LibreOffice.

#### 2.6.0 — Análise e decisões
- Confirmar as fontes normativas e os Services públicos existentes nos módulos usuario, professor, aluno e financeiro.
- Mapear os dados e relações exportáveis sem presumir acesso a Repositories de outros módulos.
- Identificar o tratamento de alunos inativos/anonimizados, planos encerrados e cobranças pagas, pendentes ou canceladas, sem inventar filtros.
- Correção transversal do RF40 (pré-requisito atendido): anonimização limpa `AULA.observacoes` e `PAGAMENTO.descricao`, além dos dados pessoais do aluno, preservando aulas, planos e cobranças.
- Revisar reautenticação, isolamento por professor, transação read-only e consistência do snapshot.
- Registrar riscos de CSV Injection e compatibilidade com planilhas.
- Não depender da implementação da Fase 2.5; a análise da 2.6 pode avançar em paralelo.

**Status (23/11/2026): concluída.** Fontes, Services, relações, lacunas e riscos foram mapeados; o pré-requisito transversal RF40 foi implementado e validado antes da RF44.

**Pré-requisito técnico obrigatório — correção do RF40 (atendida):** a anonimização transversal foi implementada e testada antes da implementação da exportação RF44. O caso de uso é coordenado em `application`, com operações próprias em `aluno`, `agenda` e `financeiro`, em uma única transação, respeitando a ordem de locks existente. Limpa `AULA.observacoes` e `PAGAMENTO.descricao`, preservando os registros históricos e seus vínculos, inclusive cobranças canceladas por exceção controlada no banco (V7). Cobertura inclui atomicidade/rollback, isolamento por professor e repetição da operação. Não confundir com a implementação do RF44.

#### 2.6.1 — Especificação documental do CSV
- Definir o catálogo de tipos de registro e o mapeamento de campos de cada categoria aprovada.
- Definir IDs e referências relacionais necessários para interpretar os registros.
- Definir regras para estados históricos, registros anonimizados e dados financeiros relacionados a aulas.
- `PAGAMENTO.descricao` pode ser incluída na especificação/implementação da exportação, pois a correção transversal do RF40 já está implementada e coberta por testes.
- Fixar convenções de serialização e segurança: cabeçalho, ordem, delimitador, encoding/BOM, CRLF, datas, valores monetários, nulos, escaping RFC 4180 e neutralização de fórmulas.
- Atualizar SPEC e OpenAPI somente no necessário, preservando o contrato HTTP existente.

**Decisões consolidadas (23/11/2026, aprovadas pelo responsável):**
- **Titular/conta:** incluir dados cadastrais de `PROFESSOR` e e-mail de acesso de `USUARIO`; distinguir dados cadastrais do titular, e-mail de acesso, canais de contato do professor e conteúdo editorial da página pública (excluído). Não exportar `senha_hash`, tentativas de login, bloqueio, tokens, sessões, controles internos de segurança. Campos `USUARIO.ativo`, `emailVerificadoEm`, `ultimoAcessoEm`, `encerramentoSolicitadoEm`, `encerradaEm` permanecem fora do CSV (operacionais/ciclo de vida/segurança; não necessários ao escopo RF44; RF44 não altera estado da conta).
- **Estados históricos:** exportar registros independentemente do estado atual — alunos ativos/inativos/anonimizados; planos ativos/encerrados; cobranças pendentes/pagas/canceladas. Não reutilizar filtros de telas administrativas/RF42. Para cobrança, exportar status persistido, não situação derivada de atraso.
- **Referência de aula:** preservar `PAGAMENTO.aulaId` quando existir; não exportar `AULA` como categoria independente nem criar quinta categoria.
- **Estrutura:** CSV único, cabeçalho único, coluna discriminadora `tipoRegistro` com valores `PROFESSOR_CONTA`, `ALUNO`, `PLANO_PAGAMENTO`, `PAGAMENTO`. Campos não aplicáveis ficam vazios.
- **Serialização:** UTF-8 com BOM; vírgula; CRLF; RFC 4180; datas civis `YYYY-MM-DD`; instantes `timestamptz` normalizados para UTC em ISO 8601 com fração de segundo opcional quando necessária para preservar a precisão (`YYYY-MM-DDTHH:mm:ss[.fração]Z`, sufixo `Z`; sem arredondar/truncar frações; offset original não preservado); monetário decimal com ponto e duas casas; nulos como campo vazio; cabeçalhos `camelCase` em ordem fixa.
- **Enums:** nomes canônicos dos enums Java em maiúsculas, confirmados nas declarações atuais (`PeriodicidadePlano`: `MENSAL`, `POR_AULA`; `CobrancaStatus`: `PENDENTE`, `PAGO`, `CANCELADO`). O CSV representa valor canônico de domínio, não necessariamente convenção textual do SQL.
- **Nome do arquivo:** `compasso-exportacao-conta-AAAAMMDD.csv`, data civil em `America/Sao_Paulo`, sem horário no MVP.
- **CSV Injection:** neutralização defensiva apenas na representação exportada, antes do escaping RFC 4180, sem alterar dados persistidos. Critérios obrigatórios: inspecionar texto considerando espaços/controles iniciais; avaliar `=`, `+`, `-`, `@`, tabulação, quebras de linha e controles Unicode relevantes; preservar campos canônicos tipados (UUID, booleano, data, instante UTC, enum, monetário) no formato canônico; testes automatizados (maliciosos/legítimos) e validação manual Excel/LibreOffice na implementação. Sem garantia universal; apóstrofo/prefixo não é proteção absoluta.
- **Consistência:** transação `REPEATABLE_READ`, read-only, mesma transação física/snapshot para todos os Services. Sem `REQUIRES_NEW`, conexão independente ou async que quebre snapshot. CSV integralmente coletado/serializado antes do início da resposta HTTP; falhas de coleta/serialização impedem o início do download; interrupções de transporte podem resultar em download incompleto no cliente.

**Status (23/11/2026): concluída.** Contrato do conteúdo CSV consolidado em `docs/specs/usuario.md`, com reflexo no OpenAPI e neste plano. A decisão de incluir alunos já anonimizados foi reconciliada com a A09: o registro permanece no CSV apenas com identificadores, estado e timestamps remanescentes; campos pessoais removidos ficam vazios, sem reversão ou alteração da anonimização. O exemplo CSV foi validado programaticamente.

#### 2.6.2 — Reautenticação e orquestração
- Implementar o caso de uso transversal em application.
- Revalidar a senha usando o mecanismo existente, sem criar fluxo paralelo de autenticação.
- Identificar o titular exclusivamente pela sessão.
- Consultar os módulos pelos Services públicos, sem acesso cruzado a Repositories.
- Garantir operação read-only e avaliar/implementar a estratégia transacional aprovada.
- Não iniciar resposta HTTP com CSV parcialmente produzido; falhas de coleta/serialização devem impedir o início do download. Interrupções de transporte após o início da resposta podem resultar em download incompleto no cliente.

**Status (23/11/2026): implementação aprovada.** Reautenticação, identificação do titular pela sessão, consultas por Services públicos, isolamento por professor e coleta coordenada foram implementados e cobertos por testes de integração. A transação `REPEATABLE_READ`, read-only e o snapshot compartilhado foram comprovados com PostgreSQL 17.11/Testcontainers.

#### 2.6.3 — Serialização CSV
- Gerar um único CSV conforme a especificação aprovada.
- Aplicar escaping e neutralização de CSV Injection apenas na representação exportada, sem modificar dados persistidos.
- Preservar acentos, precisão monetária, datas e referências relacionais.
- Definir nome e metadados HTTP do arquivo conforme o contrato.

**Status (23/11/2026): implementação aprovada e validação manual concluída.** CSV único com 39 colunas, BOM UTF-8, delimitador vírgula, CRLF e escaping RFC 4180; neutralização de CSV Injection aplicada apenas à representação exportada. Round-trip automatizado com Apache Commons CSV, incluindo preservação de Unicode, caracteres de controle, aspas, vírgulas e quebras de linha. Validação manual em Excel concluída e aprovada pelo responsável pelo projeto. Validação manual em LibreOffice concluída e aprovada pelo responsável pelo projeto. Não foram anexados prints ou relatórios visuais dessa validação manual.

#### 2.6.4 — Testes e auditoria
- Cobrir senha válida/inválida, sessão ausente, aceite pendente e preservação da sessão.
- Cobrir isolamento entre professores e ausência de vazamento de categorias excluídas.
- Cobrir contas sem dados, estados históricos e relações entre registros.
- Confirmar que descrições de cobranças associadas a alunos anonimizados já foram limpas pelo RF40, sem perda dos registros financeiros.
- Cobrir acentos, aspas, delimitadores, quebras de linha, nulos, valores monetários e CSV Injection.
- Comprovar ausência de escrita no banco e comportamento em falha/rollback.
- Validar consistência transacional e concorrência com PostgreSQL 17.11/Testcontainers.

**Status (23/11/2026): suíte automatizada final aprovada.** Execução completa no commit `e806b4498a0cda857be360279d0ea13d6edddd6a`: 30 classes, 326 testes aprovados, 0 falhas, 0 erros e 0 ignorados (`BUILD SUCCESS`). A execução foi repetida no mesmo código imediatamente antes e depois do commit documental, com o mesmo resultado. Evidências anteriores: suíte 2.6.2.1 com 30 classes/325 testes; após as correções dos estados históricos, testes direcionados do caso de uso (3), API HTTP (6) e serializer (10), todos aprovados; após a correção HTTP 406, `ExportarContaApiIntegrationTest` com 7/7 aprovados, incluindo `acceptIncompativel_retorna406ProblemDetail` (406, `application/problem+json`, `status` e `code=NOT_ACCEPTABLE`). A validação manual do CSV em Excel e LibreOffice foi concluída e aprovada pelo responsável pelo projeto.

#### 2.6.5 — Revisão e integração

- Revisar diff, SPEC, OpenAPI, arquitetura modular e critérios de aceite.
- Executar suíte completa e CI no SHA exato.
- Registrar evidências, limitações e documentação final.
- Integrar somente após revisão e autorização explícita.

**Status (23/11/2026): concluída e integrada.** PR #32 — [feat(account): implementar exportação de dados da conta (RF44)](https://github.com/IsaqueCarlos28/Compasso/pull/32) — foi mergeada na `main` em 23/11/2026. Merge commit: `ee59d0c116791fa7ebdb33eed0ffafa887d120fc`. A branch RF44 foi previamente integrada à base pós-Fase 2.5 pelo merge commit `5ae07cbae1cff7b7119e884a9a3e43f68832e4a2`.

**Evidências de validação:**
- Suíte completa local no HEAD integrado: 31 classes, 350 testes aprovados, 0 falhas, 0 erros e 0 ignorados (`BUILD SUCCESS`).
- CI do HEAD integrado: Backend CI #156, com validação OpenAPI e build/testes em PostgreSQL 17.11 aprovados.
- CI pós-merge na `main`: execução [#45272458363](https://github.com/IsaqueCarlos28/Compasso/actions/runs/45272458363), com `Validate OpenAPI contract` e `Build and test backend (PostgreSQL 17.11)` aprovados.
- Validação E2E do CSV real e validação manual em Excel e LibreOffice aprovadas pelo responsável pelo projeto.
- Revisão técnica da RF44 e compatibilidade com a Fase 2.5 registradas na PR #32.

**Ressalvas preservadas:** o CSV E2E real continha apenas cobranças pendentes; cobranças pagas e canceladas foram cobertas por testes automatizados. A validação manual em Excel/LibreOffice não possui prints anexados. Interrupções de transporte após o início da resposta HTTP ainda podem produzir download incompleto no cliente.

**Resultado:** Fase 2.6 encerrada. A Fase 2.7 permanece não iniciada e depende da revisão prévia das regras de retenção, anonimização/exclusão e dependências entre módulos.

### 2.7 — Encerramento da conta: `POST /account/encerramento`

**Objetivo:** implementar o encerramento coordenado da conta, respeitando retenção e obrigações legais.

**Pré-condição documental:** concluída em 23/11/2026. As regras de retenção, anonimização e dependências foram revisadas; as decisões pendentes foram respondidas pelo responsável pelo projeto e devem ser refletidas nas fontes normativas. Não reabrir essas decisões durante a implementação sem evidência de conflito técnico ou nova autorização.

**Decisões funcionais consolidadas (23/11/2026; D-016):**
- Exigir senha e confirmação explícita; oferecer a exportação CSV antes da confirmação.
- Encerrar a conta por operação transversal coordenada na camada `application`, sem exclusão física simplista.
- Anonimizar imediatamente todos os alunos ainda identificáveis, ativos ou inativos, após a exportação e a confirmação do encerramento.
- Para alunos ativos, aplicar primeiro os efeitos do RF15: cancelar aulas futuras, cancelar cobranças pendentes vinculadas a essas aulas e encerrar o plano; preservar cobranças pagas e demais cobranças conforme RF15.
- Para alunos já inativos, não repetir efeitos de inativação; alunos já anonimizados permanecem assim.
- Remover dados pessoais e textos livres identificáveis dos alunos; preservar somente registros históricos/financeiros mínimos e referências necessárias, sem identificação.
- O prazo de 2 anos é limite máximo de conservação de dados cadastrais/histórico identificáveis, não obrigação de manter PII por todo o período. A anonimização pode ocorrer antes.
- Preservar registros financeiros mínimos sem identificação por 5 anos: cobrança paga, a partir da confirmação efetiva do pagamento; cobrança cancelada, a partir do cancelamento, quando a conservação ainda for justificada; cobrança pendente, sem iniciar automaticamente o prazo enquanto permanecer pendente, preservando apenas o necessário para representar a obrigação. Ao ser liquidada ou cancelada, aplica-se o marco correspondente. Os prazos são política do produto, não afirmação de obrigação legal universal.
- Despublicar/remover o perfil público, remover tokens de conta e invalidar todas as sessões ativas.
- Garantir atomicidade das alterações de domínio; solicitar e-mail de confirmação após o commit, sem reverter o encerramento se o provedor falhar.
- Manter o fluxo acessível mesmo com aceite legal pendente, conforme RF35/RF44.
- Não implementar RF46 (automação/avisos de anonimização), Redis/Spring Session distribuído ou qualquer etapa funcional do Frontend nesta fase.

**Escopo técnico a validar durante a implementação:**
- Reutilizar Services públicos dos módulos e respeitar a ordem de locks/integridade já adotada pelo RF40; não acessar Repositories de outros módulos.
- Implementar registro e invalidação de todas as sessões autenticadas com SessionRegistry integrado ao ciclo de autenticação do Spring Security; invalidar também a sessão atual e expirar o cookie da resposta corrente. A solução em memória atende a uma única instância; não adicionar Redis/Spring Session distribuído no MVP. Se houver múltiplas instâncias, reabrir a decisão arquitetural antes do deploy.
- Anonimizar/remover imediatamente os dados cadastrais do professor (nome, razão social, CNPJ, telefone e demais PII); capturar o endereço de e-mail original em memória antes da anonimização. Substituir o e-mail persistido por um endereço técnico anonimizado dentro da transação principal, antes do commit. Após o commit, tentar enviar a confirmação ao endereço capturado em memória. A tentativa de envio deve ser independente da invalidação das sessões: falha em uma ação pós-commit não pode impedir a tentativa da outra. O e-mail original não deve permanecer no banco durante o callback pós-commit; falhas de invalidação ou de envio não revertem o encerramento. Remover também hash de senha e demais credenciais. Manter o registro técnico mínimo da conta apenas quando necessário às referências internas, bloqueado definitivamente para autenticação.
- Preservar dos aceites somente evidência mínima não identificável: versão do documento e data/hora do aceite, sem IP, user-agent ou outro identificador pessoal/técnico não justificado. Remover tokens e dados do perfil público.
- Testar autorização, isolamento, rollback, estado final, concorrência, integridade referencial, sessões e falhas de notificação.

**Critério de conclusão:** encerramento consistente e atômico, com retenções respeitadas, sessão invalidada e notificação solicitada; testes e revisão de segurança aprovados.

### 2.8 — Regressão e fechamento da Fase 2

Atividades:
- Reexecutar testes unitários e de integração com PostgreSQL 17.11/Testcontainers.
- Revisar fluxos de professor, conta/e-mail, página pública, analytics e exportação/encerramento.
- Validar autorização, isolamento entre professores, transações, rollback, concorrência e erros.
- Validar OpenAPI, schemas, exemplos e execução da validação de contrato.
- Revisar migrations sem alterar migrations já aplicadas.
- Atualizar README, SPECs e documentos operacionais afetados.
- Registrar pendências que pertençam às fases seguintes, sem antecipar escopo de Docker/CD/deploy.

**Critério de conclusão:** todas as funcionalidades da Fase 2 previstas para o MVP implementadas e validadas; CI aprovada; documentação fiel ao código; pendências remanescentes explicitamente classificadas.

## 5. Ordem resumida

| Ordem | Etapa | Entrega |
|---|---|---|
| 1 | 2.0 | Preparação e delimitação |
| 2 | 2.1 | `PATCH /professor` |
| 3 | 2.2 | E-mail transacional real |
| 4 | 2.3.0 | Garantia do perfil inicial |
| 5 | 2.3.1 | Consulta administrativa da página |
| 6 | 2.3.2 | Publicação transacional |
| 7 | 2.3.3 | Revisão de consistência |
| 8 | 2.4 | Consulta pública por slug |
| 9 | 2.5 | Analytics anônimo (concluída e integrada pela PR #33) |
| 10 | 2.6 | Exportação da conta (RF44; concluída e integrada pela PR #32) |
| 11 | 2.7 | Encerramento da conta |
| 12 | 2.8 | Regressão e fechamento |

A sequência acima é a ordem de foco individual proposta para este plano. Dependências técnicas descobertas na etapa 2.0 podem justificar reordenamento, desde que a mudança seja registrada e não contrarie decisões aprovadas.

## 6. Controle de progresso

Manter este quadro atualizado ao final de cada etapa:

| Etapa | Estado | Evidência/PR/commit | Pendências |
|---|---|---|---|
| 2.0 | Concluída | Auditoria em 21/11/2026; main `1722b35074104085a88e2083cd8a45f13cbc0b7d` | Divergência documental A14/SPEC/OpenAPI sobre CNPJ registrada; não afeta o escopo do PATCH. |
| 2.1 | Concluída | [PR #28](https://github.com/IsaqueCarlos28/Compasso/pull/28); HEAD validado `23c7b9e4d6b9afaecb709164c3dc1f4aedda89ad` | QA técnico aprovado; 207 testes, 0 falhas/erros; CI #142 aprovada (Backend PostgreSQL 17.11/Testcontainers e validação OpenAPI). Permanecem 8 warnings `tag-description` preexistentes no OpenAPI, não bloqueantes. Merge autorizado em 22/11/2026. |
| 2.2 | Em QA | 2.2.1–2.2.4 concluídas; 2.2.5–2.2.6 parcialmente concluídas na branch `feature/backend-resend-email` (testes automatizados 21/0/0/0 e 228/0/0/0 em PostgreSQL 17.11/Testcontainers; smoke HTTP local aprovado; entrega real Resend confirmada pelo usuário na caixa autorizada, com verificação 204). | Pendentes: configurar secrets no ambiente hospedado; validar CI no SHA final; revisar/integrar por PR; validar no ambiente hospedado quando configurado; validar cenários não exercitados integralmente via HTTP quando houver condições; limitação `onboarding@resend.dev` até domínio verificado. Não declarar Fase 2.2 integralmente concluída. |
| 2.3.0 | Concluída | Entrega integrada à `main` pela PR #30 (merge commit `a049a30c90a0eebc16020bbe1f09efcd261e6728`). | — |
| 2.3.1 | Concluída | Entrega integrada à `main` pela PR #30 (merge commit `a049a30c90a0eebc16020bbe1f09efcd261e6728`). | — |
| 2.3.2 | Concluída | Implementação e correções integradas à `main` pela PR #30 (merge commit `a049a30c90a0eebc16020bbe1f09efcd261e6728`). | — |
| 2.3.3 | Concluída | Revisão transversal e correções integradas à `main` pela PR #30 (merge commit `a049a30c90a0eebc16020bbe1f09efcd261e6728`). | — |
| 2.4 | Concluída | PR #30 — consulta e publicação de perfil público; merge commit `a049a30c90a0eebc16020bbe1f09efcd261e6728`. | — |
| 2.5 | Concluída | Integrada à `main` pela PR #33 (merge commit `0014fd754c77d93c7c2ec21811327a7ecc1234be`); CI Backend #152 aprovado antes da integração. | — |
| 2.6 | Concluída | RF40 pré-requisito aprovado; RF44 integrada à `main` pela PR #32 (merge commit `ee59d0c116791fa7ebdb33eed0ffafa887d120fc`). Suíte completa local no HEAD integrado `5ae07cbae1cff7b7119e884a9a3e43f68832e4a2`: 31 classes, 350 testes aprovados, 0 falhas/erros/ignorados. CI Backend #156 aprovada no HEAD integrado; CI pós-merge no commit da `main`: execução #45272458363, OpenAPI e Backend PostgreSQL 17.11 aprovados. Validação E2E e manual Excel/LibreOffice concluída; limitações conhecidas permanecem registradas na PR #32. | — |
| 2.7 | Em análise | Consolidação documental e decisões funcionais aprovadas em 23/11/2026; branch `docs/backend-fase-2-7-politica-encerramento`. | Iniciar implementação backend após concluir a sincronização das SPECs e revisar os pontos técnicos ainda abertos. |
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

O deploy de produção do Backend fica reservado à preparação da apresentação e entrega do PI, conforme a SDA-010. A conclusão técnica do Backend deve deixá-lo funcional, integrado, testado e preparado para consumo pelo Frontend, mas não autoriza publicação antecipada em produção. Docker e CD serão preparados nas etapas próprias; a publicação final dependerá de aprovação/acionamento explícito na janela de entrega.

## Parte 3 — Docker e conteinerização

**Estado:** planejada; não iniciada.

**Objetivo:** preparar o Backend e o Frontend para execução conteinerizada, com configuração reproduzível por ambiente, comunicação entre serviços e persistência local de desenvolvimento. Esta parte é uma continuação da trilha individual do projeto, não uma nova etapa da Fase 2.

### 3.1 — Auditoria e delimitação

- Conferir o estado real do repositório e identificar Dockerfiles, arquivos Compose, scripts, workflows e documentação já existentes.
- Reutilizar configurações válidas; não criar arquivos ou serviços duplicados.
- Identificar requisitos de execução do Backend e do Frontend, portas, comandos de inicialização, variáveis de ambiente, dependências e diretórios persistentes.
- Distinguir configuração local de desenvolvimento, configuração de CI e configuração futura de hospedagem.
- Registrar decisões e lacunas antes de implementar.

**Critério de conclusão:** inventário dos artefatos existentes, arquitetura de execução proposta e escopo de cada entrega aprovados.

### 3.2 — Dockerização do Backend

- Criar ou ajustar Dockerfile multi-stage, aproveitando o processo de build já adotado pelo projeto.
- Executar a aplicação com usuário não-root e imagem/runtime compatível com a versão Java do Backend.
- Manter configuração externa por variáveis de ambiente; não incluir credenciais, tokens ou arquivos .env com segredos na imagem.
- Definir tratamento adequado de sinais e encerramento gracioso.
- Configurar health check de acordo com os endpoints de saúde existentes, sem confundir liveness com readiness.
- Avaliar tamanho da imagem, camadas e arquivos desnecessários sem introduzir otimizações complexas sem benefício demonstrável.
- Validar build, inicialização, logs, health checks e encerramento localmente.

**Critério de conclusão:** imagem do Backend construída e executada localmente, sem privilégios de root e sem segredos embutidos; comportamento de saúde e encerramento validado.

### 3.3 — Dockerização do Frontend

- Auditar a tecnologia e o processo de build/execução efetivamente usados pelo Frontend antes de escolher a estratégia de imagem.
- Criar ou ajustar Dockerfile adequado ao modo de entrega do Frontend, preferencialmente multi-stage quando aplicável.
- Configurar endpoint/base URL da API de forma compatível com os ambientes, sem fixar endereço local de desenvolvimento na imagem de produção.
- Evitar incluir dependências e arquivos de desenvolvimento desnecessários na imagem final.
- Validar build e execução local, incluindo acesso às rotas e comunicação com o Backend.

**Critério de conclusão:** imagem do Frontend construída e executada localmente, com configuração de API externalizada e navegação básica validada.

### 3.4 — Ambiente local com Docker Compose

- Criar ou ajustar um Compose para orquestrar Frontend, Backend e PostgreSQL local.
- Definir rede, portas, variáveis e dependências entre serviços de forma explícita.
- Usar health checks e condições de prontidão quando necessários; não depender apenas da ordem de inicialização dos containers.
- Configurar volume nomeado para persistência do PostgreSQL local.
- Documentar inicialização, parada, reconstrução, consulta de logs e remoção do ambiente.
- Separar claramente dados locais descartáveis dos bancos compartilhados do projeto.
- Não apontar o Compose para o Supabase compartilhado por padrão e não executar migrations nesse ambiente sem autorização específica.

**Critério de conclusão:** ambiente local sobe de forma reproduzível, os serviços se comunicam, o PostgreSQL persiste dados no volume e o procedimento de operação está documentado.

### 3.5 — Validação integrada e documentação

- Testar o fluxo Frontend → Backend → PostgreSQL no ambiente conteinerizado.
- Validar autenticação, sessão, CORS/CSRF e cookies dentro dos limites da topologia local.
- Verificar logs, health checks, reinicialização e comportamento quando uma dependência fica indisponível.
- Atualizar README e documentação operacional com pré-requisitos, comandos, variáveis e limitações.
- Registrar problemas que dependam da topologia de hospedagem real, sem simular como resolvidos.

**Critério de conclusão da Parte 3:** Backend e Frontend conteinerizados; ambiente Compose local reproduzível; persistência local validada; documentação atualizada; testes e revisão aprovados.

**Fora do escopo da Parte 3:** publicação em registry, deploy hospedado ou de produção, alteração do Supabase compartilhado, introdução de Redis/Spring Session distribuído e mudanças funcionais nos módulos. A solução atual de sessões e limitadores em memória pressupõe uma única instância; qualquer implantação com múltiplas instâncias exige reavaliação arquitetural antes de ser considerada suportada.

## Parte 4 — CD e preparação do deploy

**Estado:** planejada; depende da conclusão e validação da Parte 3.

**Objetivo:** preparar um processo controlado e reproduzível de integração/publicação dos artefatos e de implantação em ambiente de validação, mantendo a publicação de produção reservada à janela de entrega do PI, conforme a SDA-010.

### 4.1 — Estratégia de artefatos e ambientes

- Definir quais imagens/artefatos serão produzidos, como serão identificados e versionados e como relacioná-los ao commit de origem.
- Definir os ambientes necessários (CI, validação/homologação e produção) e as diferenças de configuração entre eles.
- Escolher registry e estratégia de armazenamento/publicação compatíveis com as restrições de custo e com a infraestrutura disponível; não assumir contratação de serviço pago.
- Definir política de retenção e rastreabilidade de versões sem introduzir infraestrutura desnecessária.

**Critério de conclusão:** estratégia de artefatos, versionamento, ambientes e custos documentada e aprovada antes de automatizar publicação.

### 4.2 — Pipeline de CI para imagens

- Integrar a construção das imagens aos workflows existentes sem remover ou enfraquecer os checks atuais de Backend, Frontend e OpenAPI.
- Executar validações de build e inicialização das imagens.
- Aplicar verificações básicas de configuração e segurança compatíveis com ferramentas gratuitas/disponíveis.
- Evitar publicar imagens de produção automaticamente a cada merge.
- Garantir que falhas de build/teste bloqueiem a etapa dependente de publicação.

**Critério de conclusão:** CI valida os artefatos conteinerizados no commit exato e mantém os checks existentes como requisitos.

### 4.3 — Publicação controlada e configuração

- Automatizar publicação somente após a estratégia de registry e credenciais ser aprovada.
- Armazenar secrets exclusivamente nos mecanismos próprios do ambiente de CI/hospedagem, nunca no repositório, logs ou imagens.
- Separar variáveis não sensíveis de secrets e documentar sua finalidade por ambiente.
- Exigir acionamento manual ou aprovação explícita para publicação/implantação em ambiente hospedado.
- Não executar deploy de produção como consequência automática de merge.

**Critério de conclusão:** publicação de artefatos rastreável, protegida por secrets e com controle explícito de acionamento.

### 4.4 — Implantação em ambiente de validação

- Preparar procedimento de implantação em ambiente não produtivo.
- Validar conectividade com PostgreSQL, configuração de e-mail, domínio, HTTPS/proxy, CORS, CSRF e cookies conforme a topologia escolhida.
- Confirmar health checks, logs, reinicialização e smoke tests.
- Verificar compatibilidade entre a versão implantada do Backend e a versão do Frontend.
- Não alterar o Supabase compartilhado nem aplicar migrations sem autorização explícita e conferência prévia.

**Critério de conclusão:** ambiente de validação implantado e aprovado em smoke tests, com configuração e limitações registradas.

### 4.5 — Rollback e procedimento operacional

- Definir como identificar a versão anterior estável e restaurar os artefatos correspondentes.
- Documentar sequência de rollback, critérios de acionamento e verificações pós-rollback.
- Distinguir rollback de aplicação de eventual rollback de banco; não presumir que migrations são reversíveis.
- Registrar responsáveis, aprovações necessárias e evidências mínimas de cada implantação.

**Critério de conclusão da Parte 4:** pipeline e procedimento de publicação controlada documentados e validados em ambiente não produtivo; smoke tests e rollback ensaiados; produção continua bloqueada até autorização específica na janela da SDA-010.

**Fora do escopo da Parte 4 nesta etapa:** deploy de produção, migração ou alteração não autorizada do banco compartilhado, compra de domínio/serviços ou adoção de infraestrutura paga sem decisão explícita.

## 8. Como uma IA deve retomar este plano

Ao retomar o trabalho em outra conversa ou ferramenta:

1. Ler este arquivo integralmente.
2. Conferir o estado atual de `main`/PRs no GitHub e consultar README, SPECs, CI-SETUP e DEPLOYMENT-DOCKER-CD; este roteiro é histórico e não substitui essas fontes.
3. Identificar a primeira etapa não concluída e conferir se existe trabalho/PR em andamento.
4. Não assumir que uma etapa está concluída apenas porque o texto diz isso; exigir evidência no código, testes e CI.
5. Trabalhar somente na etapa ativa, salvo autorização explícita para ampliar o escopo.
6. Consultar as fontes normativas e decisões anteriores antes de propor alteração de comportamento.
7. Nunca aplicar migrations no banco compartilhado, fazer merge, publicar ou alterar infraestrutura sem autorização explícita.
8. Atualizar este roteiro e o inventário técnico ao encerrar cada etapa.

**Etapa 2.2.1 concluída (análise e decisões):** o módulo existente foi inspecionado, incluindo `EmailSender`, `EmailMessage`, `EmailDispatcher`, `NoOpEmailSender`, `EmailsDeConta`, os fluxos de conta, a configuração, o `.env.example`, o `pom.xml` e a infraestrutura de testes. Foram confirmados o envio após commit, o uso de texto puro e a disponibilidade do Spring `RestClient`. Decisões: Resend via API REST; `RESEND_API_KEY`; `EMAIL_PROVIDER=resend`; reutilização de `EMAIL_FROM` (sem `RESEND_FROM`); payload com `text`; preservação dos contratos e fluxos existentes. Testes automatizados usarão mock HTTP e não dependerão de internet ou credenciais reais. O teste real de entrega ficará limitado ao endereço autorizado pela conta Resend enquanto não houver domínio verificado.

**Próximo passo registrado:** concluir pendências externas/de validação da Fase 2.2. A implementação Resend, os testes automatizados (21/0/0/0 e 228/0/0/0), o smoke HTTP local e a entrega real na caixa autorizada da conta Resend foram validados nesta rodada. Faltam: configurar secrets no ambiente hospedado escolhido; validar a CI no SHA final da branch; revisar e integrar a branch por PR; realizar validação no ambiente hospedado quando configurado; validar cenários funcionais não exercitados integralmente via HTTP quando houver condições adequadas (modalidade para aulas, confirmação de recuperação com token novo, estados específicos de cobrança). O envio para destinatários arbitrários permanece condicionado a domínio próprio verificado no Resend. Não declarar a Fase 2.2 integralmente concluída.
