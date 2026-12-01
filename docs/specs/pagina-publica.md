# SPEC — Página pública

**Status:** consolidada; revisar quando houver mudança aprovada de comportamento ou contrato.  
**Módulo:** `pagina_publica`  
**Rastreabilidade:** RF04–RF10, RF26–RF34; RN31–RN36; D-012; D-015; A14; A09/A10/A11.

## 1. Objetivo e responsabilidade

Administrar conteúdo explicitamente destinado à divulgação pública do professor, publicação da página e analytics anônimo. Não é uma API de consulta irrestrita ao perfil interno do professor.

## 2. Funcionalidades do MVP

- Editar apresentação e selecionar, para cada modalidade cadastrada internamente, os formatos de divulgação Particular e/ou Grupo, além dos dados específicos da página. Os canais gerais de contato (e-mail, telefone e Instagram) são editados no módulo `professor`.
- Pré-visualizar alterações antes de publicar.
- Aprovar/publicar alterações; rejeitar ou sair mantém versão publicada.
- Consultar página pública por link/slug sem login.
- Registrar visitas e cliques no CTA de WhatsApp de forma anônima.
- Consultar totais agregados de visitas e cliques, sem filtro temporal.

## 3. Regras de negócio

- Modalidade representa o serviço (ex.: Violão), sem formato operacional. Na configuração da Página pública, o professor pode marcar cada modalidade como Particular, Grupo ou ambos. GRUPO é um rótulo de divulgação e não representa suporte a aulas em grupo: no MVP, Agenda continua criando aulas vinculadas a um único aluno. Os enums legados INDIVIDUAL/PERSONALIZADO não devem continuar definindo o domínio da modalidade.
- O valor de referência da modalidade é opcional; `mostrarValores` é desligada por padrão e controla exclusivamente sua exposição pública (RN32, D-015): quando desligada, a consulta pública retorna `valorReferencia=null`; quando ligada, retorna o valor de referência publicado. A consulta administrativa continua retornando o valor configurado. Esse valor nunca substitui o preço acordado em uma contratação de aluno. A D-012 permanece válida, mas sua regra de ocultação aplica-se à exposição pública, não à consulta administrativa autenticada.
- A consulta administrativa autenticada (`GET /publico/perfil` e resposta de `POST /publico/perfil/publicacao`) retorna os preços persistidos e suas datas de atualização independentemente de `mostrarValores`. Desativar a exibição pública não apaga, não altera e não causa perda dos preços armazenados; o editor deve conseguir recuperá-los após recarregar a aplicação, sair da sessão ou acessar o sistema em outro dispositivo.
- Modalidades não publicadas continuam disponíveis na representação administrativa, mas não devem aparecer na página pública. A consulta pública disponibiliza somente modalidades publicadas.
- Exibir nome ou razão social, CNPJ e canais de contato conforme RN33/RF32. `email_contato`, `telefone_contato` e `instagram_url` pertencem a `PROFESSOR` e são editados no módulo `professor`.
- CTA abre conversa de WhatsApp com `whatsapp_numero` e `whatsapp_mensagem` configurados em `PERFIL_PUBLICO` (RF07/RN34).
- Página pública não exige login e deve funcionar desde 320 px.
- Somente conteúdo efetivamente publicado é visível ao visitante. Prévia não altera a versão pública e não conta no analytics.
- Não publicar dados de alunos, responsáveis, menores, agenda, pagamentos, credenciais ou dados internos.
- Analytics não usa cookies nem IP e não identifica origem do visitante. Registrar apenas tipo e momento do evento; indicadores mostram totais e conversão sem filtro temporal (RN35–RN36).
- Sem upload de mídia, personalização livre de cores/fontes, rascunho/publicado avançado ou recursos fora do MVP.

## 4. Modelo e persistência

A14 v3.5:
- `PROFESSOR`: `nome`, `razao_social`, `cnpj`, `email_contato`, `telefone_contato`, `instagram_url`. Os canais gerais de contato são mantidos pelo módulo `professor`; esta SPEC não duplica esses campos.
- `PERFIL_PUBLICO`: `slug`, `titulo`, `apresentacao`, `whatsapp_numero`, `whatsapp_mensagem`, `mostrar_valores`, `publicado`, `publicado_em`.
- `MODALIDADE_AULA`: serviço interno com `nome`, `descricao`, `valor` (valor de referência), `duracao_minutos`, `ativa` e `publicada`; `formato` é legado e não deve mais controlar regras do domínio. O cadastro também terá frequência de cobrança padrão. Os formatos de divulgação Particular/Grupo pertencem à configuração da publicação por modalidade, não à classificação operacional do serviço. A estratégia física de persistência (estrutura de associação ou equivalente) será definida junto da migration após inspeção do schema atual.
- `EVENTO_ANALYTICS`: `tipo_evento`, `data_hora`, associado ao professor/perfil, sem IP, cookies ou identificadores.
- Não existe entidade/tabela de rascunho no MVP. A prévia é estado temporário do frontend e não é persistida.
- A consulta pública é um DTO composto por allowlist: dados públicos de `PROFESSOR` + conteúdo de `PERFIL_PUBLICO` + modalidades publicadas de `MODALIDADE_AULA`. Não serializar Entities.
- A representação administrativa autenticada é um DTO composto por allowlist: conteúdo editorial de `PERFIL_PUBLICO` + canais públicos de `PROFESSOR` + modalidades publicadas e não publicadas de `MODALIDADE_AULA`, com preços persistidos e datas de atualização independentemente de `mostrarValores`.
## 5. API

Contrato oficial em `docs/api/openapi.yaml`:
- `GET /publico/perfil`: consulta autenticada da representação administrativa da configuração editorial, modalidades e canais públicos de contato lidos de `PROFESSOR`. Retorna os preços persistidos e suas datas de atualização independentemente de `mostrarValores`; preços inexistentes continuam sendo representados por `null`. Inclui modalidades publicadas e não publicadas, para que o editor consiga recuperar os preços após recarregar a aplicação, sair da sessão ou acessar o sistema em outro dispositivo. O frontend também consulta `GET /professor` para obter nome, razão social e CNPJ que compõem a prévia.
- `POST /publico/perfil/publicacao`: recebe o snapshot completo aprovado (perfil, modalidades e canais públicos de contato) e persiste/publica tudo em uma única operação transacional coordenada por `application`. A resposta retorna a representação administrativa atualizada, com os mesmos critérios de `GET /publico/perfil`, incluindo preços persistidos independentemente de `mostrarValores`.
- `PATCH /professor` não altera os canais públicos de contato; evita contornar a aprovação da página. `GET /professor` pode retorná-los para consulta, mas a escrita é feita pelo caso de uso de publicação.
- `GET /publico/{slug}`: consulta pública composta por allowlist: nome/razão social/CNPJ e canais gerais vêm de `PROFESSOR`; apresentação, slug e CTA de WhatsApp vêm de `PERFIL_PUBLICO`; modalidades publicadas e seus formatos de divulgação vêm da configuração pública associada. Quando `mostrarValores=true`, retorna `valorReferencia`; quando `mostrarValores=false`, retorna `valorReferencia=null`. Nunca expõe valor acordado de aluno, frequência contratual, dados de cobrança ou qualquer informação administrativa.
- `POST /publico/{slug}/eventos`: registrar visita ou clique anônimo. Aceita apenas os tipos `VISITA` e `CLIQUE_WHATSAPP`, mapeados na persistência para `visualizacao` e `clique_whatsapp`. Endpoint público sem autenticação de usuário, mas sujeito à proteção CSRF global (cookie `XSRF-TOKEN` e cabeçalho `X-XSRF-TOKEN`).
- `GET /publico/indicadores`: totais autenticados do professor da sessão, sem parâmetro de professor e sem filtros temporais. Retorna `totalVisitas`, `totalCliques` e `taxaConversao`.

Não existe `PATCH /publico/perfil` nem endpoint de salvamento de rascunho. O corpo de publicação substitui integralmente a configuração editorial e representa o snapshot completo das modalidades e dos canais públicos de contato gerenciados no editor. IDs informados identificam modalidades existentes do mesmo professor; modalidades sem ID são novas. Modalidades existentes omitidas do snapshot deixam de ser publicadas (`publicada=false`), sem exclusão física, pois podem estar referenciadas por aulas. Os canais gerais de contato ficam armazenados em `PROFESSOR`, mas só são alterados por esta operação de publicação.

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
- Ao aprovar, o frontend envia o snapshot completo de perfil, modalidades e canais públicos para `POST /publico/perfil/publicacao`. A camada `application` coordena, em uma única transação, a persistência do perfil e das modalidades no módulo `pagina_publica` e dos canais públicos no módulo `professor`. Se qualquer etapa falhar, tudo é revertido e a página anterior permanece disponível.
- Se a validação ou persistência falhar, a transação inteira é revertida e a versão pública anterior permanece disponível.
- Modalidades removidas do snapshot completo são despublicadas, não excluídas fisicamente, para preservar vínculos históricos com aulas.
- Não existe histórico de versões nem restauração de publicação no MVP.
- Registro de analytics é operação curta e independente da resposta da página; não bloquear renderização por falha de indicador além do comportamento definido na implementação.

## 9. Testes e critérios de aceite

- Página pública acessível sem sessão; administração exige sessão.
- Página contém apenas dados permitidos.
- `mostrarValores` controla apenas a exposição pública do valor de referência: quando desligado, a consulta pública retorna `valorReferencia=null`; quando ligado, disponibiliza o valor de referência publicado. Não altera o valor acordado em contratações existentes.
- Prévia usa somente estado local do frontend: não chama endpoint de escrita, não altera o banco e não gera evento.
- Rejeitar/cancelar a prévia mantém intacta a configuração persistida e a página pública.
- A publicação envia o snapshot completo; sucesso persiste perfil e modalidades atomicamente e substitui o conteúdo visível publicamente.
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
- D-015: modalidades não publicadas continuam disponíveis na representação administrativa e ausentes da consulta pública.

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
- A A14 v3.4 já possui `whatsapp_numero` e `whatsapp_mensagem` em `PERFIL_PUBLICO`, além de `email_contato`, `telefone_contato` e `instagram_url` em `PROFESSOR`; não adicionar campos nem duplicar esses dados. A `MODALIDADE_AULA` usa `publicada` e `valor_atualizado_em`; a evolução aprovada adicionará `ativa` como estado interno separado, sem substituir `publicada` nem permitir que o frontend defina a data de atualização do valor.
- A prévia temporária no frontend e a publicação transacional são decisões aprovadas para o MVP; não introduzir tabela de rascunho, versionamento ou endpoint de salvamento provisório sem nova decisão da equipe.

## 12. Evolução aprovada — cadastro independente de modalidades (01/12/2026)

**Status:** decisão de produto aprovada; contrato e implementação ainda pendentes da entrega vertical PR 9 da reestruturação. Esta seção registra o destino aprovado, não afirma que os endpoints já existam.

- A entidade e a tabela `MODALIDADE_AULA` existentes serão reutilizadas. Não criar uma segunda entidade/tabela nem backfill duplicando os registros atuais.
- A migração deverá adicionar/ajustar os dados necessários para o catálogo de serviços (incluindo `ativa` com default `true`, se confirmado pelo schema atual), armazenar a frequência padrão e persistir os formatos públicos selecionados por modalidade. A coluna legada `formato` deve deixar de ser usada pelo domínio; remoção física só após plano de compatibilidade e preservação dos dados históricos. Preservar IDs e vínculos com aulas.
- `ativa` controla disponibilidade para novas contratações/aulas; `publicada` controla presença na página pública vigente. Os estados são independentes.
- Os formatos de divulgação permitidos são `PARTICULAR` e `GRUPO`, selecionáveis por modalidade no editor público. Eles não pertencem ao schema da modalidade interna nem implicam suporte operacional a turmas.
- A gestão ficará na seção Aulas do frontend, em `/app/aulas/modalidades`; a rota antiga proposta `/app/modalidades` será mantida apenas como redirect legado, se tiver sido publicada.
- Endpoints administrativos planejados: `GET /professor/modalidades`, `POST /professor/modalidades`, `PATCH /professor/modalidades/{id}` e `DELETE /professor/modalidades/{id}`. DELETE desativa logicamente; não exclui fisicamente.
- Criar, editar ou desativar modalidade não publica nem modifica a página pública. O editor seleciona modalidades ativas e configura seus formatos públicos; somente a ação explícita de publicação altera o snapshot vigente e as opções de divulgação publicadas.
- Desativar impede novas associações e seleção para a próxima publicação, mas preserva registros históricos e aulas existentes. Reativar não republica automaticamente.
- A PR 9 deve formalizar este contrato no OpenAPI, atualizar esta SPEC e a SPEC da Agenda se necessário, implementar migração/backend/frontend e testar isolamento por professor, compatibilidade da publicação e preservação dos dados.

