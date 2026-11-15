# Contrato da API — Compasso

**Versão do contrato:** 1.0.0 (primeira versão)  
**Status:** inicial; convenções globais aprovadas e cobertura de endpoints em construção.  
**Especificação formal:** [openapi.yaml](./openapi.yaml) — OpenAPI 3.1.0.

## 1. Fonte oficial e escopo

O arquivo `openapi.yaml` é a fonte oficial do contrato HTTP. Este documento explica as convenções que devem ser aplicadas na implementação e na revisão dos endpoints.

Esta primeira versão formaliza:
- Convenções globais de URL, JSON, identificadores, datas e respostas.
- Tratamento padronizado de erros.
- Paginação e ordenação.
- Autenticação por sessão, CSRF e isolamento por professor.
- O endpoint `GET /api/v1/auth/me`, cuja forma de resposta já foi aprovada.

Os demais endpoints serão adicionados após a especificação dos respectivos comportamentos e DTOs. Não considerar uma operação ausente deste arquivo como autorização para inventar seu contrato.

## 2. Convenções de URL e representação

| Tema | Convenção |
| --- | --- |
| Prefixo | Todos os endpoints ficam sob `/api/v1`. |
| Formato | JSON. Erros usam `application/problem+json`. |
| Recursos | Nomes no plural e em kebab-case quando houver mais de uma palavra, salvo convenção específica já aprovada. |
| Propriedades JSON | `camelCase`. |
| Identificadores | UUIDv7 gerado pelo backend; representado como UUID textual padrão. |
| Identificadores em rotas | UUID diretamente no parâmetro da rota. |
| Criação | O cliente não escolhe nem envia o ID do novo recurso. |
| DTOs | DTOs de entrada e saída separados das Entities JPA. Entities nunca são expostas diretamente. |
| Propriedades desconhecidas | Requisições com propriedades JSON não declaradas no contrato são rejeitadas com `400 Bad Request`. |

O uso de UUIDv7 é uma regra de geração interna. No contrato OpenAPI, os identificadores são descritos com `type: string` e `format: uuid`.

## 3. Respostas de sucesso

Os dados são retornados diretamente na raiz do JSON. Não existe envelope global `data`.

| Status | Uso |
| --- | --- |
| `200 OK` | Operação concluída com representação de resposta. |
| `201 Created` | Recurso criado. |
| `204 No Content` | Operação concluída sem representação; não enviar corpo. |

Coleções paginadas usam a estrutura própria descrita na seção 5. Isso não constitui um envelope global para respostas individuais.

Propriedades opcionais sem valor são representadas explicitamente como `null`, salvo quando o contrato de uma operação definir outra regra.

## 4. Erros

Todas as respostas de erro seguem RFC 9457 (Problem Details), com `Content-Type: application/problem+json` e a extensão obrigatória `code`, estável e legível por máquina.

Campos:
- `type`, `title`, `status`, `detail` e `instance`: campos padrão de Problem Details.
- `code`: código estável do erro. O frontend não deve interpretar `detail` para identificar o tipo de falha.
- `requestId`: identificador gerado pelo backend para correlação com os logs.
- `errors`: extensão usada em erros de validação, com `field`, `code` e `message` por campo.

Exemplo de validação:

```json
{
  "type": "about:blank",
  "title": "Erro de validação",
  "status": 400,
  "detail": "Um ou mais campos são inválidos.",
  "instance": "/api/v1/alunos",
  "code": "VALIDATION_ERROR",
  "requestId": "identificador-gerado-pelo-backend",
  "errors": [
    {
      "field": "email",
      "code": "INVALID_FORMAT",
      "message": "Informe um endereço de e-mail válido."
    }
  ]
}
```

O exemplo ilustra a estrutura; códigos específicos de cada regra serão definidos junto aos endpoints e às SPECs.

### Status HTTP padronizados

| Status | Significado |
| --- | --- |
| `400` | Requisição inválida, incluindo validação estrutural e propriedades desconhecidas. |
| `401` | Ausência de sessão autenticada ou sessão inválida/expirada. |
| `403` | Usuário autenticado sem permissão para a operação. |
| `404` | Recurso inexistente ou que não pode ser revelado no contexto do usuário. |
| `409` | Conflito com o estado atual do recurso ou com uma regra de negócio. |
| `429` | Limite de tentativas ou requisições excedido. |
| `500` | Falha inesperada, com mensagem genérica. |

O MVP não adota `422 Unprocessable Content`. Validações estruturais usam `400`; conflitos com o estado do domínio usam `409`.

O servidor gera um identificador por requisição e o devolve no header `X-Request-Id`. Respostas de erro também incluem o mesmo valor em `requestId`. O cliente não escolhe esse identificador.

Nunca retornar stack trace, SQL, nomes de classes, credenciais, tokens ou detalhes internos. Logs não devem registrar senhas, cookies, tokens nem dados pessoais desnecessários.

## 5. Paginação, ordenação e filtros

Aplicar paginação somente em coleções que possam crescer.

| Parâmetro | Regra |
| --- | --- |
| `page` | Índice iniciado em zero; padrão `0`. |
| `size` | Padrão `20`; mínimo `1`; máximo `100`. |
| `sort` | Formato `campo,direcao`, por exemplo `nome,asc`. |

A direção é `asc` ou `desc`. Cada endpoint deve declarar os campos permitidos para ordenação e seus filtros. Não criar uma linguagem genérica de filtros.

A ordenação deve ser determinística: quando o campo solicitado não for único, acrescentar o UUID do recurso como critério secundário, salvo quando o próprio ID já fizer parte da ordenação.

Formato comum de resposta paginada:

```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 45,
  "totalPages": 3,
  "first": true,
  "last": false
}
```

## 6. Datas e horários

| Tipo | Formato |
| --- | --- |
| Data sem horário | `YYYY-MM-DD` (`format: date`). |
| Data e horário | ISO 8601/RFC 3339 com offset (`format: date-time`). |

Clientes devem enviar o offset ao informar data e horário. Instantes são persistidos em UTC. Regras de negócio que dependem do calendário local utilizam o fuso `America/Sao_Paulo`.

Exemplo: `2026-11-14T14:00:00-03:00`. Uma data de nascimento, por outro lado, é apenas `2000-05-18`.

## 7. Métodos HTTP e atualização parcial

- `GET`: consulta sem alterar estado.
- `POST`: criação ou operação explícita de negócio.
- `PUT`: substituição integral.
- `PATCH`: atualização parcial.
- `DELETE`: remoção conforme a semântica do domínio; não implica necessariamente exclusão física.

Operações `PATCH` usam JSON Merge Patch (RFC 7396) e `Content-Type: application/merge-patch+json`:
- Propriedade ausente: manter o valor atual.
- Propriedade com `null`: limpar o valor somente quando permitido pelo contrato e pelas regras do domínio.
- Arrays: seguem a semântica de substituição do JSON Merge Patch.

Não usar `GET` para alterar estado. Operações de negócio que não sejam CRUD devem ter rotas explícitas. Não há idempotência genérica com `Idempotency-Key` no MVP.

## 8. Enums e valores padronizados

Enums são strings JSON em `UPPER_SNAKE_CASE`. Nunca expor ordinais numéricos ou depender dos nomes internos das constantes Java. Cada enum deve declarar no OpenAPI seus valores permitidos; esses valores fazem parte do contrato público.

## 9. Autenticação, autorização e CSRF

- A API usa sessão HTTP stateful gerenciada pelo Spring Security.
- A sessão é identificada pelo cookie `JSESSIONID`, com `HttpOnly`, e expira após 30 minutos de inatividade.
- Sessões ficam em memória; o MVP considera uma instância. Reiniciar a aplicação encerra as sessões.
- JWT, Redis e sessão compartilhada entre instâncias não fazem parte do MVP.
- Endpoints são protegidos por padrão; operações públicas devem ser explicitamente declaradas.
- A identidade do professor é obtida exclusivamente da sessão. Nunca confiar em `professor_id` enviado pelo frontend.
- Recursos pertencentes a outro professor retornam `404` para não revelar sua existência. `403` é usado quando a operação é proibida sem necessidade de ocultar o recurso.
- CSRF permanece habilitado: cookie `XSRF-TOKEN` e header `X-XSRF-TOKEN` em requisições que alteram estado.
- CORS usa origens explicitamente autorizadas, com credenciais e sem wildcard.
- O valor final de `SameSite`, origens permitidas e configuração de cookies depende da topologia de hospedagem do frontend/backend e será definido antes da integração final.
- HTTPS é obrigatório antes do lançamento público.

## 10. Limites de tentativas

O login é bloqueado após cinco tentativas malsucedidas por 15 minutos, com mensagem genérica. Outras operações sensíveis podem ter limites específicos, documentados em seus endpoints. Não existe limitador global nem infraestrutura externa de rate limiting aprovada para o MVP.

## 11. Endpoint especificado nesta versão

### Consultar sessão atual

`GET /api/v1/auth/me` retorna os dados básicos do usuário autenticado:
- `id`
- `email`
- `emailVerificado`
- `termosAceitos`

Não recebe ID de usuário. A identidade é derivada da sessão. Sem sessão válida, retorna `401`.

O contrato formal está em `openapi.yaml`. Os endpoints de cadastro, verificação de e-mail, login, logout e recuperação de senha serão adicionados após fechar seus detalhes de requisição, resposta, erros e fluxo nas SPECs.

## 12. Pendências para as próximas versões

Não são decisões em aberto sobre as convenções globais; são detalhes de operações ainda não especificadas:
- Rotas, DTOs, respostas e códigos de erro dos demais endpoints.
- Valores de enums específicos de cada domínio.
- Campos obrigatórios, opcionais e anuláveis por operação.
- Filtros e campos de ordenação permitidos por endpoint.
- Limites específicos de recuperação de senha e reenvio de verificação.
- Mecanismo pelo qual o frontend obtém o token CSRF na topologia final.
- Origens CORS e atributo `SameSite` após definição da hospedagem.

A especificação deve evoluir junto às SPECs dos módulos, preservando as convenções acima e sem ampliar o MVP.
