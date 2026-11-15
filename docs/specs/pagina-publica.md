# SPEC — Página pública

**Status:** primeira versão consolidada.  
**Módulo:** `pagina_publica`  
**Rastreabilidade:** RF04–RF10, RF26–RF34; RN31–RN36; D-012; A14; A09/A10/A11.

## 1. Objetivo e responsabilidade

Administrar conteúdo explicitamente destinado à divulgação pública do professor, publicação da página e analytics anônimo. Não é uma API de consulta irrestrita ao perfil interno do professor.

## 2. Funcionalidades do MVP

- Editar apresentação, modalidades, formatos, valores opcionais e canais de contato.
- Pré-visualizar alterações antes de publicar.
- Aprovar/publicar alterações; rejeitar ou sair mantém versão publicada.
- Consultar página pública por link/slug sem login.
- Registrar visitas e cliques no CTA de WhatsApp de forma anônima.
- Consultar totais agregados de visitas e cliques, sem filtro temporal.

## 3. Regras de negócio

- Página apresenta modalidades previstas: violão individual, técnica vocal individual, aulas em grupo e personalizadas (RN31).
- Valores são opcionais; chave mostrar valores desligada por padrão. Se desligada, não exibir valores nem data de atualização. Se ligada, mostrar valores e data de atualização (RN32).
- Exibir nome ou razão social, CNPJ e contato do professor conforme RN33/RF32.
- CTA abre conversa de WhatsApp com número e mensagem configurados pelo professor (RN34).
- Página pública não exige login e deve funcionar desde 320 px.
- Somente conteúdo efetivamente publicado é visível ao visitante. Prévia não altera a versão pública e não conta no analytics.
- Não publicar dados de alunos, responsáveis, menores, agenda, pagamentos, credenciais ou dados internos.
- Analytics não usa cookies nem IP e não identifica origem do visitante. Registrar apenas tipo e momento do evento; indicadores mostram totais e conversão sem filtro temporal (RN35–RN36).
- Sem upload de mídia, personalização livre de cores/fontes, rascunho/publicado avançado ou recursos fora do MVP.

## 4. Modelo e persistência

A14 v3.4:
- `PERFIL_PUBLICO`: conteúdo/configurações da página e slug.
- `MODALIDADE_AULA`: modalidades, formatos e valores.
- `EVENTO_ANALYTICS`: tipo e momento, associado ao professor/perfil, sem IP, cookies ou identificadores.
- A página publicada deve ser montada por DTO allowlist. Não serializar Entities.

## 5. API

Contrato inicial em `docs/api/openapi.yaml`:
- `GET /publico/perfil`: configuração administrativa autenticada.
- `PATCH /publico/perfil`: atualizar configuração para prévia/edição.
- `POST /publico/perfil/publicacao`: publicar alterações aprovadas.
- `GET /publico/{slug}`: consulta pública, sem sessão.
- `POST /publico/{slug}/eventos`: registrar visita ou clique anônimo.
- `GET /publico/indicadores`: totais autenticados.

As rotas de gerenciamento de modalidades podem ser desdobradas em endpoints próprios se a A14 e a experiência do editor exigirem; não criar CRUD genérico sem validar os fluxos RF05/RF06.

## 6. Validações e erros

- Slug único.
- Validar formato e tamanho de URLs, e-mail, telefone, mensagem e texto.
- Valores não negativos; publicação de valores somente quando mostrarValores=true.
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
- Atualização de conteúdo e publicação devem preservar separação entre dados editados e versão publicada conforme o modelo/fluxo aprovado.
- Registro de analytics é operação curta e independente da resposta da página; não bloquear renderização por falha de indicador além do comportamento definido na implementação.

## 9. Testes e critérios de aceite

- Página pública acessível sem sessão; administração exige sessão.
- Página contém apenas dados permitidos.
- Mostrar valores desligado oculta preço e data de atualização.
- Prévia não altera versão publicada nem gera evento.
- Publicar substitui conteúdo público pela versão aprovada.
- Eventos não persistem IP/cookies/identificador do visitante.
- Indicadores retornam totais agregados sem filtro temporal.
- Layout e contrato atendem às telas a partir de 320 px (validação visual no frontend).
- Testar isolamento entre professores e slug.

## 10. Pendências

- A14/migration precisam ser consultadas durante implementação para fechar campos exatos de perfil e modalidades.
- OpenAPI inicial mantém schemas de perfil como provisórios; substituir `additionalProperties: true` por schemas fechados antes de considerar o contrato pronto para geração de clientes.
- Confirmar se publicação armazena snapshot/versionamento ou promove campos atuais, respeitando modelo de dados aprovado; não criar tabela nova sem decisão.
