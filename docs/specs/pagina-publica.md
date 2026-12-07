# SPEC — Página pública

**Status:** fluxo atual consolidado e modelo de cópias independentes de serviços implementado na branch `feature/ui-restructuring`, integrado à `main` na branch de convergência (editor em seções, prévia local explícita usando o mesmo renderer da página publicada, publicação confirmada, serviços como cópias independentes com tipos `PARTICULAR`/`GRUPO`). A sequência de migrations vigente é V8 histórica (foto) + V8.1 estrutural + V9, validada pela suíte de backend com Testcontainers/PostgreSQL. Evidências em `docs/development/UI-RESTRUCTURING-QA-REMEDIATION.md` e `docs/development/GATE-2-INTEGRATION-PLAN-TEMPORARY.md`.
**Módulo:** `pagina_publica`  
**Rastreabilidade:** RF04–RF10, RF26–RF34; RN31–RN36; D-012; D-015; A14; A09/A10/A11.

## 1. Objetivo e responsabilidade

Administrar conteúdo explicitamente destinado à divulgação pública do professor, publicação da página e analytics anônimo. Não é uma API de consulta irrestrita ao perfil interno do professor.

## 2. Funcionalidades do MVP

- Editar apresentação e incluir na Página pública cópias independentes dos dados divulgáveis de serviços do catálogo interno, escolhendo para cada cópia um ou mais tipos (`PARTICULAR` e/ou `GRUPO`). Os canais gerais de contato são editados no módulo `professor`.
- Pré-visualizar alterações antes de publicar.
- Aprovar/publicar alterações; rejeitar ou sair mantém versão publicada.
- Consultar página pública por link/slug sem login.
- Registrar visitas e cliques no CTA de WhatsApp de forma anônima.
- Consultar totais agregados de visitas e cliques, sem filtro temporal.

## 3. Regras de negócio

- Modalidade interna representa o serviço, sem formato operacional. Ao incluir um serviço na Página pública, seus dados divulgáveis são copiados para registro independente; o professor escolhe `PARTICULAR`, `GRUPO` ou ambos. Cada cópia se relaciona somente com `PERFIL_PUBLICO`; não possui FK, `modalidade_id` nem outro vínculo com a modalidade interna. `GRUPO` é apenas rótulo de divulgação e não habilita aulas coletivas; Agenda continua criando aulas de um aluno. Os enums legados INDIVIDUAL/PERSONALIZADO não definem o domínio da modalidade.
- **Duplicidade sem vínculo de origem:** como não há FK/ID da modalidade interna, a prevenção de duplicidade é de UX, não de integridade relacional. Ao incluir um serviço, o editor compara o nome com as cópias já existentes na página após normalização aprovada: remove espaços em branco no início e no fim; colapsa sequências de espaços em branco consecutivos em um único espaço; aplica Unicode NFC; compara sem diferenciar letras maiúsculas e minúsculas com `Locale.ROOT`; e mantém acentos significativos, sem transliteração e sem NFKC. Assim, `Violão` e `violão` são possíveis duplicidades, mas `Violão` e `Violao` não são equivalentes. Se o nome normalizado coincidir com uma cópia existente, o editor avisa que já existe item com esse nome e pede confirmação explícita. Se o professor confirmar, outra cópia é criada com ID próprio; duplicatas intencionais são permitidas. A comparação por nome é apenas heurística para o aviso: não cria vínculo, não bloqueia a API e não impede a publicação. A API não tenta reconciliar cópias com o catálogo nem rejeitar duplicatas por origem.
- Remover uma cópia da página não desativa, exclui nem altera a modalidade interna; a publicação vigente só muda com ação explícita de publicação. Incluir novamente o mesmo serviço depois de removê-lo cria uma nova cópia independente.
- O valor de referência é opcional e, quando copiado, torna-se dado do próprio item publicado, sem leitura posterior do catálogo. `mostrarValores` controla sua exposição: desligado, a consulta pública retorna `valorReferencia=null`; ligado, retorna o valor armazenado na cópia. A consulta administrativa retorna o valor da cópia mesmo quando a exposição pública está desligada. O valor acordado em contratação pertence ao plano.
- A consulta administrativa autenticada (`GET /publico/perfil` e resposta de `POST /publico/perfil/publicacao`) retorna os preços persistidos e suas datas de atualização independentemente de `mostrarValores`. Desativar a exibição pública não apaga, não altera e não causa perda dos preços armazenados; o editor deve conseguir recuperá-los após recarregar a aplicação, sair da sessão ou acessar o sistema em outro dispositivo.
- Itens da publicação não publicados podem permanecer na representação administrativa, mas não aparecem na consulta pública. O editor administra as cópias armazenadas na própria Página pública, não o catálogo interno.
- Exibir nome ou razão social, CNPJ e canais de contato conforme RN33/RF32. `email_contato`, `telefone_contato` e `instagram_url` pertencem a `PROFESSOR` e são editados no módulo `professor`.
- CTA abre conversa de WhatsApp com `whatsapp_numero` e `whatsapp_mensagem` configurados em `PERFIL_PUBLICO` (RF07/RN34).
- Página pública não exige login e deve funcionar desde 320 px.
- Somente conteúdo efetivamente publicado é visível ao visitante. Prévia não altera a versão pública e não conta no analytics.
- Não publicar dados de alunos, responsáveis, menores, agenda, pagamentos, credenciais ou dados internos.
- Analytics não usa cookies nem IP e não identifica origem do visitante. Registrar apenas tipo e momento do evento; indicadores mostram totais e conversão sem filtro temporal (RN35–RN36).
- Sem upload de mídia, personalização livre de cores/fontes, rascunho/publicado avançado ou recursos fora do MVP.
- A foto de perfil está fora do escopo atual: o contrato não expõe nem aceita `fotoUrl` e o avatar usa iniciais. A coluna histórica `foto_url` pode existir em bancos que aplicaram a migration V8 da `main`, sem uso pela aplicação.

## 4. Modelo e persistência

A14 v3.5:
- `PROFESSOR`: `nome`, `razao_social`, `cnpj`, `email_contato`, `telefone_contato`, `instagram_url`. Os canais gerais de contato são mantidos pelo módulo `professor`; esta SPEC não duplica esses campos.
- `PERFIL_PUBLICO`: `slug`, `titulo`, `apresentacao`, `whatsapp_numero`, `whatsapp_mensagem`, `mostrar_valores`, `publicado`, `publicado_em`.
- `MODALIDADE_AULA`: serviço interno com `nome`, `descricao`, `valor` (referência), `duracao_minutos`, `frequencia_cobranca_padrao` e `ativa`. `formato` deixa de controlar o domínio; `publicada` não será vínculo com a Página pública.
- `PERFIL_PUBLICO_MODALIDADE` (nome lógico): cada registro pertence a `PERFIL_PUBLICO` e armazena cópia de `nome`, `descricao`, `valor_referencia`, `duracao_minutos` e estado de publicação. Não possui FK nem `modalidade_id` de origem. Seu próprio ID identifica exclusivamente a cópia pública.
- `PERFIL_PUBLICO_MODALIDADE_FORMATO` (nome lógico): tabela filha da cópia publicada, com FK para o item publicado e um valor por tipo (`PARTICULAR`/`GRUPO`). Não existe associação com a modalidade interna.
- `EVENTO_ANALYTICS`: `tipo_evento`, `data_hora`, associado ao professor/perfil, sem IP, cookies ou identificadores.
- Não existe entidade/tabela de rascunho no MVP. A prévia é estado temporário do frontend e não é persistida.
- A consulta pública é um DTO allowlist: dados públicos de `PROFESSOR` + conteúdo editorial de `PERFIL_PUBLICO` + cópias publicadas associadas ao perfil e seus tipos. Não consultar `MODALIDADE_AULA` para montar a página.
- A representação administrativa é um DTO allowlist do perfil, canais públicos e cópias publicadas/não publicadas armazenadas na própria Página pública.
## 5. API

Contrato oficial em `docs/api/openapi.yaml`:
- `GET /publico/perfil`: consulta autenticada da configuração editorial, das cópias de serviços mantidas na Página pública e dos canais públicos lidos de `PROFESSOR`. Retorna valores/durações das cópias independentemente de `mostrarValores`, incluindo itens publicados e não publicados. O frontend também consulta `GET /professor` para nome, razão social e CNPJ da prévia.
- `POST /publico/perfil/publicacao`: recebe o conteúdo completo aprovado (perfil, cópias dos serviços, tipos de divulgação e canais públicos), sem ID de modalidade interna nem resolução de origem, e persiste/publica tudo em uma única operação transacional coordenada por `application`.
- `PATCH /professor` não altera os canais públicos de contato; evita contornar a aprovação da página. `GET /professor` pode retorná-los para consulta, mas a escrita é feita pelo caso de uso de publicação.
- `GET /publico/{slug}`: consulta pública composta por allowlist: dados do professor, conteúdo editorial e serviços/tipos vindos exclusivamente das cópias publicadas associadas ao perfil. `mostrarValores` controla a exposição do valor armazenado na cópia. Nunca expõe valores acordados em planos, frequências internas/contratuais ou dados de cobrança.
- `POST /publico/{slug}/eventos`: registrar visita ou clique anônimo. Aceita apenas os tipos `VISITA` e `CLIQUE_WHATSAPP`, mapeados na persistência para `visualizacao` e `clique_whatsapp`. Endpoint público sem autenticação de usuário, mas sujeito à proteção CSRF global (cookie `XSRF-TOKEN` e cabeçalho `X-XSRF-TOKEN`).
- `GET /publico/indicadores`: totais autenticados do professor da sessão, sem parâmetro de professor e sem filtros temporais. Retorna `totalVisitas`, `totalCliques` e `taxaConversao`.

Não existe `PATCH /publico/perfil` nem endpoint de salvamento de rascunho. O corpo de publicação substitui a configuração editorial, a coleção de cópias de serviços/tipos e os canais públicos. Os itens enviados contêm os campos divulgáveis copiados. Itens já existentes podem enviar seu próprio ID de cópia para preservar a identidade do registro; itens novos omitem esse ID. Nunca há ID/FK da modalidade interna nem reconciliação com o catálogo. Itens omitidos deixam a publicação vigente, sem efeito no catálogo. Os canais gerais de contato ficam em `PROFESSOR` e só são alterados por esta operação. A API não bloqueia duas cópias com o mesmo nome; o aviso e a confirmação de duplicidade são responsabilidade do editor, que compara nomes normalizados apenas para orientar o professor.

## 6. Validações e erros

- Slug único. Os slugs `perfil` e `indicadores` são reservados por conflitar com rotas fixas sob `/api/v1/publico`; a comparação é feita após remoção de espaços nas extremidades e diferencia maiúsculas e minúsculas. A lista de slugs reservados é centralizada e extensível para novas rotas fixas.
- Validar formato e tamanho de URLs, e-mail, telefone, mensagem e texto.
- Limites técnicos confirmados no modelo/OpenAPI: `emailContato` até 254 caracteres; `telefoneContato` até 30; `instagramUrl` até 500 (URI HTTP/HTTPS válida); `duracaoMinutos` inteiro entre 1 e 32767 quando informado.
- No snapshot de publicação, propriedades obrigatórias do contrato devem estar presentes mesmo quando seus valores podem ser `null`, conforme `required` do OpenAPI.
- Valores de referência não negativos. A desativação da exibição pública (`mostrarValores=false`) não apaga nem modifica o valor de referência persistido; a consulta administrativa continua retornando esse valor e a consulta pública retorna `valorReferencia=null`. O valor acordado em contratação pertence ao vínculo aluno–modalidade e não é afetado por essa configuração.
- Rejeitar propriedades desconhecidas.
- Página não publicada/inexistente retorna 404.
- Analytics aceita somente tipos de evento previstos.
- 400 para entrada inválida; 401 para indicadores/admin sem sessão; 404 para página inexistente.
- Problem Details para erros.

## 7. Segurança e isolamento

- Edição, publicação e indicadores exigem sessão.
- Página pública permite acesso somente ao DTO público explicitamente aprovado.
- Sem dados pessoais de alunos ou menores.
- Analytics não registra IP, cookies, fingerprint ou identificador do visitante.
- Sanitizar conteúdo e evitar XSS; URLs de contato devem usar esquemas permitidos.

## 8. Transações e dependências

- Módulo pode consultar dados de professor via Service público.
- Não expor repositórios de professor.
- O frontend mantém localmente os valores editados e monta a prévia sem persistência. Rejeitar a prévia, cancelar a edição ou sair do editor descarta esse estado sem chamada de escrita.
- Os canais públicos (`email_contato`, `telefone_contato`, `instagram_url`) permanecem armazenados em `PROFESSOR`, mas são atualizados somente pela operação de publicação para não contornar RF09/RF10.
- Ao aprovar, o frontend envia o conteúdo completo do perfil, das cópias de serviços/tipos e dos canais públicos. `application` coordena em uma transação a persistência de `PERFIL_PUBLICO`, cópias/tipos em `pagina_publica` e canais públicos em `professor`; qualquer falha reverte tudo.
- Se a validação ou persistência falhar, a transação inteira é revertida e a versão pública anterior permanece disponível.
- Cópias removidas do conteúdo completo deixam de integrar a publicação vigente; isso não desativa, exclui nem modifica a modalidade interna. A cópia pública não tem vínculo com aulas.
- A prevenção de duplicidade é local ao editor: comparação por nome normalizado (seção 3, incluindo NFC e `Locale.ROOT`), aviso e confirmação. Não há transação, FK ou constraint que impeça duas cópias do mesmo serviço; duplicatas intencionais são permitidas e cada uma tem ID próprio.
- Remover uma cópia não desativa a modalidade interna e não impede que o mesmo serviço seja incluído novamente depois, criando outra cópia.
- Não existe histórico de versões nem restauração de publicação no MVP.
- Registro de analytics é operação curta e independente da resposta da página; não bloquear renderização por falha de indicador além do comportamento definido na implementação.

## 9. Testes e critérios de aceite

- Página pública acessível sem sessão; administração exige sessão.
- Página contém apenas dados permitidos.
- `mostrarValores` controla apenas a exposição pública do valor de referência: quando desligado, a consulta pública retorna `valorReferencia=null`; quando ligado, disponibiliza o valor de referência publicado. Não altera o valor acordado em contratações existentes.
- Prévia usa somente estado local do frontend: não chama endpoint de escrita, não altera o banco e não gera evento.
- Rejeitar/cancelar a prévia mantém intacta a configuração persistida e a página pública.
- A publicação envia conteúdo completo; sucesso persiste perfil, cópias independentes e tipos atomicamente.
- Alterar nome, descrição, valor, duração ou status da modalidade interna não altera a cópia pública.
- Editar a cópia no editor público altera somente a publicação.
- Ao incluir serviço com nome já existente na página após normalização aprovada (trim, colapso de espaços, NFC, comparação sem diferenciar maiúsculas/minúsculas com `Locale.ROOT`, acentos significativos e sem transliteração/NFKC), o editor avisa e exige confirmação; confirmar cria outra cópia independente; cancelar não cria nada. `Violão` e `violão` disparam o aviso; `Violão` e `Violao` não são equivalentes.
- Duplicatas intencionais são permitidas e cada cópia tem ID próprio; não existe FK/ID de origem nem rejeição da API por duplicidade.
- Remover uma cópia não desativa nem exclui a modalidade interna; incluir o mesmo serviço novamente cria nova cópia.
- Desativar a modalidade interna não remove nem altera a cópia já publicada.
- Aviso de divergência e atualização automática ficam fora desta entrega.
- Falha na publicação não deixa perfil e modalidades parcialmente atualizados.
- Eventos não persistem IP/cookies/identificador do visitante.
- Indicadores retornam totais agregados sem filtro temporal.
- Layout e contrato atendem às telas a partir de 320 px (validação visual no frontend).
- Testar isolamento entre professores e slug.
- D-015: professor cadastra preços e publica o perfil com `mostrarValores=true`; a consulta pública disponibiliza os preços conforme a configuração.
- D-015: professor desativa a exibição de preços (`mostrarValores=false`) e publica novamente; os preços continuam persistidos no banco.
- D-015: com `mostrarValores=false`, `GET /publico/perfil` e a resposta de `POST /publico/perfil/publicacao` continuam retornando os preços persistidos e suas datas de atualização.
- D-015: após recarregar o editor, sair da sessão ou acessar em outro dispositivo, os preços persistidos continuam disponíveis na consulta administrativa.
- D-015: com `mostrarValores=false`, `GET /publico/{slug}` retorna `valorReferencia=null` nas modalidades (campo presente) enquanto a opção estiver desligada.
- D-015: professor reativa a exibição (`mostrarValores=true`) sem precisar cadastrar novamente os preços; `GET /publico/{slug}` passa a disponibilizar os preços conforme a configuração.
- D-015: cópias não publicadas continuam disponíveis na representação administrativa e ausentes da consulta pública.

## 10. Analytics anônimo (Fase 2.5)

### 10.1 Escopo

Os indicadores de Analytics são estritamente limitados a três valores:

- Total de visitas à página pública.
- Total de cliques no CTA do WhatsApp.
- Taxa de conversão entre esses dois totais.

Não existem outras métricas, séries temporais, filtros ou dimensões.

### 10.2 Eventos contabilizados

Existem somente dois tipos de evento:

| Evento na API | Valor persistido no banco |
|---|---|
| `VISITA` | `visualizacao` |
| `CLIQUE_WHATSAPP` | `clique_whatsapp` |

Regras de contabilização:

- Cada visualização válida da página pública gera um evento de visita.
- Cada acionamento do CTA do WhatsApp gera um evento de clique.
- Atualizar ou recarregar a página gera uma nova visita.
- Cliques repetidos são contabilizados individualmente.
- Não existe deduplicação.
- Não existe identificação de visitante.
- Cliques em Instagram, e-mail ou outros elementos não são contabilizados.
- Um clique representa uma tentativa de contato, não uma conversa efetivamente concluída.
- Não existem filtros temporais: os indicadores representam o histórico completo.

### 10.3 Anonimato

Não registrar nem utilizar para identificação ou rastreamento:

- IP.
- Cookies de rastreamento.
- Identificadores de visitante.
- Identificadores de sessão destinados ao rastreamento.
- Fingerprinting.
- Origem ou referência de tráfego.
- Dados de localização ou dispositivo.

O UUID interno de cada evento (`id_evento`) é apenas o identificador do registro e não representa um visitante.

O cookie técnico de sessão/CSRF (`JSESSIONID`, `XSRF-TOKEN`) não é um identificador de visitante e não deve ser persistido no Analytics.

Registrar apenas `tipo_evento` e `data_hora`, associados ao professor e ao perfil conforme o modelo aprovado.

### 10.4 Taxa de conversão

Fórmula aprovada:

`(totalCliques / totalVisitas) * 100`

Regras:

- É uma relação entre eventos registrados, não entre visitantes únicos.
- Exibir duas casas decimais.
- Se não houver visitas, retornar `0.00`.
- Cliques podem superar visitas.
- Não limitar a taxa a 100%.
- Não aplicar filtros temporais.

Exemplos:

- Visitas: 100; cliques: 15; taxa: 15,00%.
- Visitas: 2; cliques: 5; taxa: 250,00%.

### 10.5 Falhas e independência da página pública

- A falha no registro de um evento não deve impedir a consulta ou a renderização da página pública.
- O endpoint de registro deve comunicar falha de persistência adequadamente, sem retornar sucesso quando o evento não tiver sido registrado.
- Não inventar política de retry, fila ou processamento assíncrono.

### 10.6 Modelo e persistência

- Utilizar a tabela `evento_analytics` existente na migration V1, sem nova migration, coluna ou tabela.
- Campos: `id_evento` (UUID), `professor_id` (UUID), `perfil_id` (UUID), `tipo_evento` (VARCHAR(30)), `data_hora` (TIMESTAMPTZ).
- FKs para professor e perfil, restrição de propriedade do perfil e CHECK `ck_evento_analytics_tipo` (`visualizacao`, `clique_whatsapp`) já existem.
- O mapeamento entre os enums da API (`VISITA`, `CLIQUE_WHATSAPP`) e os valores do banco (`visualizacao`, `clique_whatsapp`) é realizado na persistência.
- A consulta de indicadores deve ser agregada no PostgreSQL, sem carregar todos os eventos em memória.

### 10.7 Segurança e arquitetura

- `GET /publico/indicadores` exige sessão autenticada e resolve o professor pelo serviço apropriado, sem receber professor ID como parâmetro.
- `POST /publico/{slug}/eventos` é público para usuário anônimo e mantém a proteção CSRF.
- O perfil público já localizado por `PerfilPublicoService.consultarPorSlug()` fornece `professorId`; não acessar repositórios de outros módulos diretamente.
- A consulta pública da página não deve depender do sucesso do Analytics.
- Requisito obrigatório de segurança (SecurityConfig): o matcher genérico `GET /api/v1/publico/*` utiliza `permitAll()`. Portanto, `GET /api/v1/publico/indicadores` deve exigir autenticação, com regra específica posicionada antes desse matcher genérico; `POST /api/v1/publico/{slug}/eventos` deve permitir usuário anônimo mantendo CSRF; não liberar genericamente todas as rotas públicas.
- Requisito obrigatório de segurança (LegalAcceptanceFilter): a página pública e o registro público de eventos devem possuir exceções específicas, permitindo seu funcionamento mesmo quando existe sessão autenticada com aceite legal pendente; `GET /api/v1/publico/indicadores` deve continuar sujeito às regras de autenticação e aceite legal; não criar exceção genérica para `/api/v1/publico/**`.
- O `LegalAcceptanceFilter` atual possui exceções específicas para `GET /api/v1/publico/{slug}` e `POST /api/v1/publico/{slug}/eventos`, inclusive quando há sessão autenticada com aceite legal pendente. As exceções excluem explicitamente `perfil` e `indicadores`; não há liberação genérica de `/api/v1/publico/**`. A implementação está em `usuario/security/LegalAcceptanceFilter.java` e deve ser preservada por testes de regressão.

## 11. Modelagem e limites aprovados

- A14 v3.5 e migrations vigentes são as referências de modelagem; os campos e limites usados pela implementação devem permanecer alinhados a ambas.
- A A14 v3.4 já possui `whatsapp_numero` e `whatsapp_mensagem` em `PERFIL_PUBLICO`, além de `email_contato`, `telefone_contato` e `instagram_url` em `PROFESSOR`; não adicionar campos nem duplicar esses dados. A `MODALIDADE_AULA` terá `ativa` como estado interno; a publicação será representada por cópias próprias em tabelas associadas a `PERFIL_PUBLICO`, sem coluna `publicada` nem FK para a modalidade interna.
- A prévia temporária no frontend e a publicação transacional são decisões aprovadas para o MVP; não introduzir tabela de rascunho, versionamento ou endpoint de salvamento provisório sem nova decisão da equipe.

## 12. Evolução aprovada — cadastro independente de modalidades (01/12/2026)

**Status:** decisão de produto aprovada e implementada na reestruturação (V8/V9 + `ModalidadeGestaoController` + `/app/aulas/modalidades`). Esta seção permanece como registro histórico do destino aprovado; o contrato vigente está em `docs/api/openapi.yaml`.

- A entidade e a tabela `MODALIDADE_AULA` existentes serão reutilizadas. Não criar uma segunda entidade/tabela nem backfill duplicando os registros atuais.
- A migração ajustará o catálogo interno para armazenar `ativa`, frequência padrão, valor de referência e duração padrão. A coluna legada `formato` deixa de ser usada e pode ser removida. A publicação terá tabela própria de cópias vinculadas somente a `PERFIL_PUBLICO` e tabela filha para os tipos; nenhuma terá FK para `MODALIDADE_AULA`. Como os registros atuais serão descartados, não haverá backfill.
- `ativa` controla somente a disponibilidade interna para novas contratações/aulas. A existência/publicação da cópia pública é gerenciada exclusivamente pelas tabelas próprias da Página pública e não depende do estado `ativa` após a cópia.
- Os formatos de divulgação permitidos são `PARTICULAR` e `GRUPO`, selecionáveis em cada cópia da Página pública. Não pertencem ao schema da modalidade interna nem implicam suporte a turmas.
- A gestão ficará na seção Aulas do frontend, em `/app/aulas/modalidades`; a rota antiga proposta `/app/modalidades` será mantida apenas como redirect legado, se tiver sido publicada.
- Endpoints administrativos implementados: `GET /professor/modalidades`, `POST /professor/modalidades`, `PATCH /professor/modalidades/{id}` e `DELETE /professor/modalidades/{id}`. DELETE desativa logicamente; não exclui fisicamente.
- Criar, editar ou desativar modalidade não publica nem modifica a Página pública. Para incluir serviço, o editor copia os dados divulgáveis para um novo item independente e define seus tipos. Somente publicação explícita altera o conteúdo público vigente.
- Desativar modalidade impede novas contratações/aulas, mas não afeta cópias públicas já existentes. Reativar não cria nem atualiza itens da Página pública.
- A gestão das cópias independentes e o catálogo com defaults/contratação foram implementados na reestruturação; OpenAPI e SPECs refletem a separação. Testar ausência de FK/ID de origem, independência transacional e que mudanças/desativação do catálogo não modificam itens publicados.
- Como não há vínculo de origem, a duplicidade é tratada no editor por aviso e confirmação baseados no nome normalizado (seção 3, incluindo NFC e `Locale.ROOT`); não há constraint, FK ou regra de backend que impeça duplicatas. Duplicatas intencionais são permitidas e cada cópia mantém ID próprio.



## 13. Decisão aprovada — cópia independente de modalidade na Página pública (01/12/2026)

- Ao adicionar um serviço à Página pública, o editor copia os dados divulgáveis da modalidade interna para um item próprio da publicação. A cópia guarda nome, descrição, valor de referência e duração quando aplicáveis, além de um ou ambos os tipos `PARTICULAR` e `GRUPO`.
- A tabela de itens publicados terá FK somente para `PERFIL_PUBLICO`; uma tabela filha poderá registrar os tipos associados à cópia. Não haverá FK, `modalidade_id` nem identificador de origem apontando para `MODALIDADE_AULA`; o ID próprio do item publicado pode ser preservado nas atualizações.
- Depois da cópia, a publicação é independente: alterações no catálogo não propagam para a Página pública; editar a cópia não altera o catálogo; desativar a modalidade interna não remove nem altera a cópia publicada.
- A publicação completa substitui os itens e os dados editoriais de forma transacional. A consulta pública usa exclusivamente os dados copiados, sem consultar o catálogo interno.
- Futuramente poderá existir aviso de divergência e opção explícita de atualizar a cópia a partir do catálogo. Esse recurso não será implementado nem exigido nesta reestruturação.

## 14. Decisão aprovada — normalização de nomes na Página pública (02/12/2026)

**Status:** decisão de produto aprovada, normativa para o MVP e implementada no editor (`PublicEditorPage`, normalização com NFC, trim, colapso de espaços e comparação sem diferenciar maiúsculas/minúsculas). A regra é de interface e não altera o contrato OpenAPI.

A detecção de duplicidade no editor compara nomes normalizados com a seguinte regra:
- Remover espaços em branco no início e no fim.
- Colapsar sequências de espaços em branco consecutivos em um único espaço.
- Aplicar normalização Unicode NFC.
- Comparar sem diferenciar letras maiúsculas e minúsculas com `Locale.ROOT`.
- Tratar acentos como significativos: `Violão` e `Violao` são nomes diferentes e não disparam o aviso.
- Não aplicar transliteração, remoção de diacríticos nem normalização de compatibilidade (NFKC).

Exemplos:
- `Violão` e `violão`: possível duplicidade; o editor avisa e pede confirmação.
- `Violão` e `Violao`: não são equivalentes; não disparam o aviso.
- `  Violão  ` e `Violão`: equivalentes após remoção de espaços externos.
- `Violão   Acústico` e `Violão Acústico`: equivalentes após colapso de espaços consecutivos.

A detecção continua sendo apenas aviso/confirmação no editor: não cria FK ou vínculo com a modalidade interna, não bloqueia a publicação pela API e permite duplicatas intencionais. A API não valida nem rejeita nomes duplicados.

**Implementação:** a normalização deve ser aplicada de forma idêntica no editor e nos testes de UI; não é responsabilidade do backend. O contrato OpenAPI não precisa mudar.
