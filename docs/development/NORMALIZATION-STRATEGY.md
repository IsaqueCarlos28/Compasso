# Estratégia de normalização de entradas no Backend

**Status:** infraestrutura compartilhada implementada na PR 1 e aplicada aos DTOs de entrada na PR 2; o PATCH de modalidade passou a usar DTO tipado na PR-A (seção 14).
**Escopo:** Backend Java 21 / Spring Boot do Compasso.
**Código:** `br.com.compasso.shared.normalization`.

## 1. Princípios

Normalização, validação e sanitização são responsabilidades distintas:

- **Normalização** ajusta a representação de um valor conhecido (espaços externos, pontuação de documento, formatação de telefone) sem alterar o significado legítimo.
- **Validação** decide se o valor é aceitável (`@Email`, `@Pattern`, tamanho, dígitos verificadores, regras de negócio).
- **Sanitização** remove ou neutraliza conteúdo perigoso no ponto de uso (por exemplo, escape de saída ou neutralização de CSV Injection). Não é feita apagando caracteres legítimos na entrada.

Regras obrigatórias:

1. Preservar acentos, Unicode, emojis, nomes próprios e pontuação legítima.
2. Nunca normalizar senhas (`senha`, `novaSenha`, `confirmarSenha`).
3. Não alterar o conteúdo interno de textos livres; quando muito, aparar as extremidades.
4. Não usar normalização como substituta de validação.
5. Não remover caracteres indiscriminadamente.
6. Não inferir dados que o cliente não enviou (por exemplo, código de país).
7. Manter compatibilidade com os formatos que o Compasso já aceita.

## 2. Infraestrutura disponível

| Classe | Responsabilidade |
|---|---|
| `TextoNormalizer` | `aparar` (remove espaços Unicode das extremidades), `opcional` (apara e devolve `null` se vazio) e `colapsarEspacos` (explícito, para campos em que espaços repetidos não têm significado). |
| `EmailNormalizer` | Apara e converte para minúsculas com `Locale.ROOT`. Não valida formato nem altera a estrutura. |
| `DocumentoNormalizer` | `cnpj` e `cpf`: removem apenas ponto, barra, hífen e espaços; o CNPJ converte letras ASCII minúsculas em maiúsculas. Não valida, não trunca e não completa. |
| `TelefoneNormalizer` | Remove somente formatação visual reconhecida (espaços Unicode, parênteses, hífen ASCII e ponto); preserva dígitos, letras, sinais `+` e demais caracteres na ordem original para que a validação rejeite entradas inválidas. Não adiciona código de país. |

Todos os métodos aceitam `null` e devolvem `null`. São funções puras, estáticas e idempotentes.

## 3. Integração com Bean Validation

A ordem desejada é:

```
JSON → Jackson → normalização no binding do DTO → Bean Validation → Service → JPA
```

O Bean Validation é executado pelo Spring depois que o DTO foi construído. Portanto, a normalização precisa acontecer **durante a construção do DTO**, nunca depois da validação:

- **Records:** usar o construtor compacto. Ele roda quando o Jackson desserializa, antes de `@Valid`/`@Email`/`@Pattern`.
- **Classes com setters (`@JsonSetter`, usadas nos PATCHs):** normalizar dentro do próprio setter, antes de registrar o campo como presente.
- **Alternativa pontual:** `@JsonDeserialize(using = ...)` em um campo específico, quando o DTO não permitir construtor compacto ou setter adequado. É o padrão já usado por `StrictStringDeserializer`.

Exemplo ilustrativo (não aplicado nesta PR):

```java
public record EmailRequest(
        @NotBlank
        @Email
        @Size(max = 254)
        String email) {

    public EmailRequest {
        email = EmailNormalizer.normalizar(email);
    }
}
```

Exemplo para PATCH:

```java
@JsonSetter("cnpj")
public void setCnpj(String cnpj) {
    this.cnpj = DocumentoNormalizer.cnpj(cnpj);
    camposPresentes.add("cnpj");
}
```

### O que foi deliberadamente rejeitado

- **Deserializer global para todas as `String`:** normalizaria campos que não devem ser tocados (senhas, tokens, textos livres) e misturaria responsabilidades. A rejeição de coerção de tipo já é tratada por `StrictStringDeserializer` onde aplicável.
- **Normalizar no Service:** a validação do DTO já terá falhado antes, como acontece hoje com e-mail contendo espaços e CNPJ pontuado.
- **Normalizar em `@PrePersist`:** seria tarde demais para o Bean Validation e esconderia a regra da fronteira da API.
- **Usar normalização para “corrigir” entrada inválida:** o valor inválido deve permanecer reconhecível para a validação.

## 4. Formato canônico de telefone

**Decisão desta versão:** para entradas válidas, dígitos ASCII com um único `+` inicial quando o valor original o declarar. A normalização remove **somente formatação visual reconhecida** (espaços Unicode, parênteses, hífen ASCII e ponto); todo o restante é preservado.

Justificativa:

- O contrato atual aceita até 30 caracteres, sem `pattern`, e o banco usa `VARCHAR(30)`. Não há formato canônico estabelecido.
- Remover a formatação visual é seguro e reversível para exibição; preservar o `+` mantém a informação de código internacional sem inventá-la.
- Não adicionar `+55` evita alterar números nacionais e internacionais de forma incorreta.
- Letras, sinais de mais extras ou em posição inesperada e demais caracteres desconhecidos **não** são apagados: a entrada inválida permanece visível para que a validação a rejeite, em vez de se transformar em um telefone aparentemente válido.
- Sinais `+` são tratados de forma conservadora: nenhum é removido. Um único `+` inicial é a forma canônica; `++5511...` e `11+999...` permanecem malformados.
- Caracteres ambíguos entre formatação e conteúdo (por exemplo, en dash `–`) são preservados.
- A exibição formatada (`(11) 99999-9999`) é responsabilidade do frontend.

Exemplos:

| Entrada | Saída | Comentário |
|---|---|---|
| `(11) 99999-9999` | `11999999999` | |
| `+55 (11) 99999-9999` | `+5511999999999` | |
| `55 11 99999-9999` | `5511999999999` | sem invenção de DDI |
| `+1 (415) 555-2671` | `+14155552671` | |
| `0055 11 99999-9999` | `005511999999999` | prefixo preservado |
| `abc11999999999` | `abc11999999999` | letras preservadas |
| `telefone: 11999999999` | `telefone:11999999999` | conteúdo inesperado preservado |
| `ramal 22` | `ramal22` | não vira `22` |
| `+` | `+` | não é telefone válido |
| `++5511999999999` | `++5511999999999` | não corrigido silenciosamente |
| `11+999999999` | `11+999999999` | não corrigido silenciosamente |
| `()+()-.` | `+` | o sinal `+` é preservado; não é telefone válido |

Limitações conhecidas:

- Ramais não são interpretados: `ramal 22` vira `ramal22`, que a validação deve rejeitar. Suportar ramais exige decisão específica em outra etapa.
- Sem validação de tamanho nacional/internacional nesta fase; a validação do campo decide o que aceitar.
- A normalização não transforma `abc11999999999` em `11999999999`; o consumidor precisa validar o formato.

**Não aplicar** `TelefoneNormalizer` ao contato do responsável legal: esse campo é livre e pode conter telefone, WhatsApp ou outras informações.

## 5. CNPJ alfanumérico

O formato oficial desde 31/07/2026 é `^[0-9A-Z]{12}[0-9]{2}$`: 12 posições alfanuméricas e 2 dígitos verificadores numéricos. `DocumentoNormalizer.cnpj`:

- remove somente `.`, `/`, `-` e espaços;
- converte apenas `a`–`z` ASCII para maiúsculas;
- preserva qualquer outro caractere, para que `@Pattern` e `CnpjValidator` rejeitem o valor;
- não trunca nem completa o documento.

Exemplo: `12.abc.345/01de-35` → `12ABC34501DE35`, aceito por `CnpjValidator`.

## 6. Textos livres

- Padrão: `TextoNormalizer.aparar` (ou `opcional` para campos opcionais).
- `colapsarEspacos` é opt-in e só deve ser usado onde espaços repetidos não têm significado (nome próprio, por exemplo).
- Observações, mensagens, descrições e apresentação **não** devem ser colapsadas.
- Acentos, emojis, quebras de linha internas e pontuação são preservados.

## 7. E-mail

- `EmailNormalizer.normalizar`: apara e aplica minúsculas com `Locale.ROOT`.
- Não remove espaços internos nem valida o formato: `@Email` continua sendo a validação.
- Campos de e-mail opcionais podem compor com `TextoNormalizer.opcional`.

## 8. Testes da infraestrutura

- Testes unitários dos quatro normalizadores em `backend/src/test/java/br/com/compasso/shared/normalization`, cobrindo nulos, vazios, espaços externos e repetidos, espaços Unicode, acentos, emojis, caracteres suplementares, documentos formatados, CNPJ alfanumérico, CPF, telefones nacionais e internacionais, entradas inválidas e idempotência.
- `NormalizacaoAntesDaValidacaoTest` cobre dois níveis: construção direta do record e **desserialização JSON com Jackson seguida de Bean Validation**. O teste usa um `JsonMapper` de teste que espelha a única configuração relevante do projeto (`FAIL_ON_UNKNOWN_PROPERTIES`), pois obter o `ObjectMapper` real exigiria subir um contexto Spring.
- O fluxo HTTP completo (controller, filtros, sessão, CSRF) **não** é exercitado por esses testes; isso permanece para a PR 2 e para os testes de integração por endpoint.
- Na PR 2 a aplicação aos DTOs foi coberta em dois níveis: testes de desserialização JSON + Bean Validation por DTO (`AuthRequestNormalizationTest`, `AlunoRequestNormalizationTest`, `ProfessorPatchNormalizationTest`, `CobrancaBaixaNormalizationTest`, `PublicacaoNormalizationTest`) e testes de integração HTTP nas classes `AuthApiTest`, `AlunoApiTest`, `PerfilPublicoPublicacaoApiTest`, `ModalidadeGestaoApiTest` e `FinanceiroApiTest`. A matriz da seção 10 indica o teste de cada campo.

## 9. Checklist da PR 2

- [x] Definir, por DTO, quais campos recebem qual normalizador (matriz da seção 10).
- [x] Aplicar normalização no construtor compacto (records) ou no setter (PATCHs).
- [x] Nunca aplicar a senhas e tokens.
- [x] Garantir `null`/ausente distinto de `null` explícito nos PATCHs.
- [x] Testar e-mail com espaços/maiúsculas, CNPJ pontuado/minúsculo, telefone formatado, WhatsApp formatado.
- [x] Testar Unicode, acentos, emojis e textos livres preservados.
- [x] Testar idempotência e entrada inválida (o valor inválido deve continuar sendo rejeitado).
- [x] Não alterar schema, migrations ou contrato OpenAPI.
- [x] Avaliar se `StrictStringDeserializer` deve cobrir mais DTOs em uma mudança específica e testada. Resultado na PR 4 (seção 13): 19 campos textuais em 9 DTOs foram protegidos; DTOs cuja coerção já é rejeitada por validação existente ou por deserializer próprio foram deliberadamente excluídos.

## 10. Aplicação aos DTOs (PR 2)

### 10.1 Convenções da matriz

- **Tipo:** texto, e-mail, documento, telefone, senha/token, data, valor, enum/token de contrato ou texto livre.
- **Normalização:** “apenas bordas” = `TextoNormalizer.aparar`; “livre” = conteúdo interno preservado; “nenhuma” = excluído deliberadamente.
- **Estratégia:** construtor compacto de record ou setter (`@JsonSetter`) para PATCHs. A normalização ocorre antes do Bean Validation.
- **Teste:** `N/DTO` = teste de desserialização + Bean Validation; `API` = teste de integração HTTP.

### 10.2 Conta e autenticação

| Campo | DTO/endpoint | Tipo | Normalização | Estratégia | Teste |
|---|---|---|---|---|---|
| email | `RegisterRequest` / `POST /auth/register` | E-mail | `EmailNormalizer` (trim + minúsculas) | Construtor compacto | `N/DTO` + `API` |
| nome | `RegisterRequest` | Texto | Apenas bordas | Construtor compacto | `N/DTO` + `API` |
| razaoSocial | `RegisterRequest` | Texto | Apenas bordas | Construtor compacto | `N/DTO` + `API` |
| cnpj | `RegisterRequest` | Documento | `DocumentoNormalizer.cnpj` (pontuação + maiúsculas) | Construtor compacto | `N/DTO` + `API` |
| emailContato | `RegisterRequest` | E-mail opcional | `EmailNormalizer` | Construtor compacto | `N/DTO` + `API` |
| telefoneContato | `RegisterRequest` | Telefone opcional | `TelefoneNormalizer` | Construtor compacto | `N/DTO` + `API` |
| senha | `RegisterRequest` | Senha | **Nenhuma** | — | `N/DTO` (preservada) |
| email | `LoginRequest` / `POST /auth/login` | E-mail | `EmailNormalizer` | Construtor compacto | `N/DTO` + `API` |
| senha | `LoginRequest` | Senha | **Nenhuma** | — | `N/DTO` (preservada) |
| email | `EmailRequest` / recuperação e reenvio | E-mail | `EmailNormalizer` | Construtor compacto | `N/DTO` |
| token / novaSenha | `PasswordRecoveryConfirmRequest` | Token/senha | **Nenhuma** | — | `N/DTO` |
| token | `VerifyEmailRequest` | Token | **Nenhuma** | — | `N/DTO` |
| termosVersao / politicaVersao | `LegalAcceptanceRequest` | Versão | **Nenhuma** (identificador de versão) | — | `N/DTO` |
| senha | `ExportacaoContaRequest`, `EncerramentoContaRequest` | Senha | **Nenhuma** | — | Suíte existente |

### 10.3 Alunos e responsável legal

| Campo | DTO/endpoint | Tipo | Normalização | Estratégia | Teste |
|---|---|---|---|---|---|
| nome | `AlunoCreateRequest` / `POST /alunos` | Texto | Apenas bordas | Construtor compacto | `N/DTO` + `API` |
| telefone | `AlunoCreateRequest` | Telefone | `TelefoneNormalizer` | Construtor compacto | `N/DTO` + `API` |
| email | `AlunoCreateRequest` | E-mail opcional | `EmailNormalizer` | Construtor compacto | `N/DTO` + `API` |
| observacoes | `AlunoCreateRequest` | Texto livre | **Nenhuma no DTO** (serviço já apara bordas) | — | `N/DTO` (preservado) |
| dataNascimento | `AlunoCreateRequest` | Data | **Nenhuma** | — | Suíte existente |
| nome | `ResponsavelLegalRequest` | Texto | Apenas bordas | Construtor compacto | `N/DTO` + `API` |
| contato | `ResponsavelLegalRequest` | Contato livre | **Nenhuma** (decisão aprovada) | — | `N/DTO` (preservado) |
| nome / telefone / email | `AlunoPatchRequest` / `PATCH /alunos/{id}` | Texto/telefone/e-mail | Normalizadores correspondentes | `@JsonSetter` | `N/DTO` + `API` |
| observacoes | `AlunoPatchRequest` | Texto livre | **Nenhuma** | — | `N/DTO` (preservado) |
| nome | `ResponsavelLegalPatchRequest` | Texto | Apenas bordas | `@JsonSetter` | `N/DTO` |
| contato | `ResponsavelLegalPatchRequest` | Contato livre | **Nenhuma** | — | `N/DTO` (preservado) |
| senha | `AlunoExportacaoRequest`, `AlunoAnonimizacaoRequest` | Senha | **Nenhuma** | — | Suíte existente |

### 10.4 Professor

| Campo | DTO/endpoint | Tipo | Normalização | Estratégia | Teste |
|---|---|---|---|---|---|
| nome / razaoSocial | `ProfessorPatchRequest` / `PATCH /professor` | Texto | Apenas bordas | `@JsonSetter` | `N/DTO` |

### 10.5 Agenda e aulas

| Campo | DTO/endpoint | Tipo | Normalização | Estratégia | Teste |
|---|---|---|---|---|---|
| observacoes | `AulaCreateRequest` / `POST /aulas` e prévia | Texto livre | **Nenhuma no DTO** (serviço já apara bordas) | — | Suíte existente |
| observacoes | `AulaPatchRequest` / `PATCH /aulas/{id}` | Texto livre | **Nenhuma no DTO** | — | Suíte existente |
| inicioEm / fimEm / ate / status | `AulaCreateRequest`, `AulaPatchRequest`, `RemarcacaoRequest`, `AulaStatusPatchRequest` | Data/hora/enum | **Nenhuma** | — | Suíte existente |

### 10.6 Financeiro

| Campo | DTO/endpoint | Tipo | Normalização | Estratégia | Teste |
|---|---|---|---|---|---|
| formaPagamento | `CobrancaBaixaRequest` / `POST /cobrancas/{id}/baixa` | Texto curto | Apenas bordas | Construtor compacto | `N/DTO` + `API` |
| frequenciaCobranca | `PlanoPatchRequest` | Enum/token | **Nenhuma** (contrato exige `MENSAL`/`POR_AULA`) | — | Suíte existente |
| mes | `CobrancaExportacaoRequest` | Token `YYYY-MM` | **Nenhuma** (formato contratual) | — | Suíte existente |
| senha | `CobrancaExportacaoRequest` | Senha | **Nenhuma** | — | Suíte existente |
| valor / datas / vencimentos | `PlanoCreateRequest`, `PlanoPatchRequest`, `CobrancaBaixaRequest` | Monetário/data | **Nenhuma** | — | Suíte existente |

### 10.7 Página pública

| Campo | DTO/endpoint | Tipo | Normalização | Estratégia | Teste |
|---|---|---|---|---|---|
| nome / descricao | `ModalidadeCreateRequest` / `POST /professor/modalidades` | Texto | Apenas bordas | Construtor compacto | `API` |
| frequenciaCobrancaPadrao | `ModalidadeCreateRequest` | Token | **Nenhuma** (serviço normaliza) | — | Suíte existente |
| nome / descricao | `ModalidadePublicacaoRequest` | Texto | Apenas bordas | Construtor compacto (executa mesmo com deserializer próprio) | `N/DTO` |
| formatosPublicos | `ModalidadePublicacaoRequest` | Lista de tokens | **Nenhuma** (serviço normaliza/valida) | — | Suíte existente |
| slug / titulo | `PublicProfilePublicationRequest` / `POST /publico/perfil/publicacao` | Texto | Apenas bordas (sem reescrever slug) | Construtor compacto | `N/DTO` + `API` |
| whatsappNumero / telefoneContato | `PublicProfilePublicationRequest` | Telefone | `TelefoneNormalizer` | Construtor compacto | `N/DTO` + `API` |
| emailContato | `PublicProfilePublicationRequest` | E-mail | `EmailNormalizer` | Construtor compacto | `N/DTO` + `API` |
| whatsappMensagem / instagramUrl | `PublicProfilePublicationRequest` | Texto/URL | Apenas bordas | Construtor compacto | `N/DTO` + `API` |
| apresentacao | `PublicProfilePublicationRequest` | Texto livre | **Nenhuma no DTO** (serviço já apara bordas) | — | `N/DTO` (preservada) |
| tipo | `RegistrarEventoRequest` | Enum | **Nenhuma** | — | Suíte existente |
| nome / descricao | `PATCH /professor/modalidades/{id}` (`JsonNode`) | Texto | Apenas bordas no serviço | `ModalidadeGestaoService` | `API` |

### 10.8 Resumo numérico

| Métrica | Valor |
|---|---|
| Tipos de entrada analisados | 27 DTOs tipados + 1 endpoint com `JsonNode` |
| Campos textuais identificados nos DTOs | 53 |
| Campos normalizados no binding do DTO | 30 |
| Campos excluídos no binding do DTO | 23 |
| Campos adicionais tratados no serviço (`JsonNode`) | 2 (`nome` já aparado; `descricao` agora aparado) |
| Domínios com normalização | conta/autenticação, aluno, professor, financeiro (baixa), página pública (catálogo e publicação) |
| Domínios analisados sem campos normalizáveis | agenda (apenas texto livre e datas) |

### 10.9 Campos excluídos e justificativa

- **Senhas (8 campos):** nunca normalizadas; espaços podem ser legítimos. A política de senha valida o valor original.
- **Tokens e versões legais (4 campos):** são identificadores opacos; qualquer transformação pode invalidar a verificação.
- **Textos livres (5 campos):** `observacoes` de aluno e de aula e `apresentacao` pública; apenas os serviços existentes aparam bordas. Não se colapsam espaços nem quebras de linha.
- **Contato do responsável legal (2 campos):** decisão aprovada de campo livre; pode conter telefone, WhatsApp ou outra informação.
- **Tokens de contrato/enum (4 campos):** `frequenciaCobranca`, `frequenciaCobrancaPadrao`, `formatosPublicos` e `mes`; têm formato contratual e já são validados/normalizados nas camadas próprias.

### 10.10 E-mails opcionais: vazio, espaços, `null` e omitido

Comportamento comprovado por testes de desserialização + Bean Validation e por testes HTTP:

| Campo | DTO | Obrigatoriedade | `""` | `"   "` | `null` | Omitido | Bean Validation | Serviço/API |
|---|---|---|---|---|---|---|---|---|
| `emailContato` | `RegisterRequest` | Opcional | `""` | `""` (após trim) | `null` | `null` | Válido nos quatro casos | `opcional()` → `null`; `202 Accepted` |
| `email` | `AlunoCreateRequest` | Opcional | `""` | `""` (após trim) | `null` | `null` | Válido nos quatro casos | `opcional()` → `null`; `201 Created` |
| `email` | `AlunoPatchRequest` | Opcional no PATCH | Presente, `""` | Presente, `""` | Presente, `null` | Ausente | Válido | Vazio/espaços/`null` limpam o campo; ausente preserva o valor atual |
| `emailContato` | `PublicProfilePublicationRequest` | Propriedade obrigatória, valor anulável | `""` | `""` (após trim) | `null` | `400 MALFORMED_JSON` (deserializer do contrato) | Válido para `""`, `"   "` e `null` | `normalizarOpcional()` → `null`; `200 OK` |

Observações:

- O Hibernate Validator 9.1.5 considera `@Email` válido para string vazia; `"   "` seria inválido, mas o `EmailNormalizer` apara os espaços antes da validação, resultando em `""`.
- E-mail válido com espaços externos e maiúsculas continua normalizado para minúsculas (`"  Usuario@Exemplo.COM  "` → `usuario@exemplo.com`).
- E-mail inválido (`"endereco-invalido"`) continua rejeitado pelo Bean Validation em todos os campos.
- Nenhum DTO converte string vazia em `null`: a conversão já existente ocorre nos serviços (`opcional`/`normalizarOpcional`), depois da validação. O PATCH mantém a distinção entre ausente, `null`, `""` e espaços por meio de `camposPresentes`.
- Esses resultados são documentados como comportamento observado; nenhuma regra de negócio foi alterada nesta complementação.

## 11. Limitações e etapas futuras

- Máscaras e formatação visual no frontend permanecem fora do escopo.
- Parâmetros de consulta: auditados na PR 3 (seção 12). Apenas os filtros textuais livres são normalizados; paginação, ordenação, datas, enums e identificadores permanecem intactos.
- `StrictStringDeserializer` foi ampliado na PR 4 para campos textuais persistidos de 9 DTOs (seção 13); senhas, tokens, e-mails validados e DTOs com deserializer próprio permanecem fora.
- O endpoint `PATCH /professor/modalidades/{id}` usa DTO tipado desde a PR-A (seção 14); campos numéricos e o booleano `ativa` permanecem como `JsonNode` por compatibilidade.
- Os `opcional()` privados dos serviços continuam existindo como defesa em profundidade para campos de corpo; os filtros de consulta textuais passaram a usar `TextoNormalizer.opcional` na PR 3.
- Dados legados gravados com formatação variada não foram migrados.
- Limites de tamanho para textos livres continuam ausentes; qualquer limite é mudança de contrato.

## 12. Parâmetros de consulta (PR 3)

### 12.1 Inventário

Seis endpoints recebem parâmetros de consulta: `GET /alunos`, `GET /aulas`, `GET /alunos/{alunoId}/historico-aulas`, `GET /planos/{planoId}/cobrancas-previstas`, `GET /cobrancas` e `GET /cobrancas/resumo`. São 24 ocorrências de parâmetros (12 nomes distintos). Apenas dois campos textuais livres foram normalizados.

### 12.2 Matriz

| Endpoint | Parâmetro | Tipo | Comportamento atual | Normalização proposta | Justificativa | Testes |
|---|---|---|---|---|---|---|
| `GET /alunos` | `nome` | texto | `trim()` ASCII no serviço; vazio/espaços → sem filtro | `TextoNormalizer.opcional` | filtro textual; espaços externos não têm significado, inclusive Unicode | `AlunoApiTest` |
| `GET /alunos` | `ativo` | booleano | padrão `true` | **Nenhuma** | booleano contratual | `AlunoApiTest` |
| `GET /alunos` | `page`, `size`, `sort` | paginação | `size` máx. 100; `sort` restrito a `id`, `nome`, `ativo`; desempate por `id` | **Nenhuma** | contrato D-API; normalizar alteraria a semântica | `AlunoApiTest` |
| `GET /aulas` | `inicio`, `fim` | data/hora | obrigatórios; `OffsetDateTime` | **Nenhuma** | data e período contratuais | `AgendaApiTest` |
| `GET /aulas` | `alunoId` | UUID | opcional | **Nenhuma** | identificador | `AgendaApiTest` |
| `GET /aulas` | `status` | enum | opcional; inválido → 400 | **Nenhuma** | token de contrato, sensível a caixa | `AgendaApiTest` |
| `GET /aulas` | `page`, `size`, `sort` | paginação | allowlist de ordenação | **Nenhuma** | contrato | `AgendaApiTest` |
| `GET /alunos/{alunoId}/historico-aulas` | `page`, `size`, `sort` | paginação | allowlist de ordenação | **Nenhuma** | contrato | Suíte existente |
| `GET /planos/{planoId}/cobrancas-previstas` | `quantidade` | inteiro | padrão 3; 1–12 validado no serviço | **Nenhuma** | numérico contratual | `FinanceiroApiTest` |
| `GET /cobrancas` | `mes` | texto `YYYY-MM` | padrão validado; inválido → 400 | **Nenhuma** | token de data; normalizar mudaria a semântica | `FinanceiroApiTest` |
| `GET /cobrancas` | `status` | enum | `valueOf` exato; inválido → 400 | **Nenhuma** | token de contrato, sensível a caixa | `FinanceiroApiTest` |
| `GET /cobrancas` | `alunoId` | UUID | opcional | **Nenhuma** | identificador | `FinanceiroApiTest` |
| `GET /cobrancas` | `alunoNome` | texto | `trim()` ASCII + `isBlank` → `null` | `TextoNormalizer.opcional` | filtro textual; espaços externos não têm significado, inclusive Unicode | `FinanceiroApiTest` |
| `GET /cobrancas` | `page`, `size`, `sort` | paginação | allowlist de ordenação | **Nenhuma** | contrato | `FinanceiroApiTest` |
| `GET /cobrancas/resumo` | `mes` | texto `YYYY-MM` | obrigatório; padrão validado | **Nenhuma** | token de data | `FinanceiroApiTest` |

### 12.3 Decisões

- Apenas filtros textuais livres recebem normalização. Os demais parâmetros são contratuais (UUID, datas, enums, booleanos, inteiros, paginação e ordenação) e qualquer transformação alteraria a semântica já documentada no OpenAPI.
- `TextoNormalizer.opcional` substitui o `trim()`/`isBlank()` manual: além dos espaços ASCII, trata espaços Unicode (por exemplo, NBSP) das extremidades. Espaços internos **não** são colapsados e acentos **não** são removidos.
- A normalização permanece na camada de serviço, onde já ocorria. Não há DTO nem Bean Validation para parâmetros de consulta, e nenhuma regra foi movida para controllers.
- O comportamento de parâmetro omitido, vazio, apenas espaços e inválido é preservado: `opcional` transforma vazio/espaços em ausência de filtro, como já acontecia para ASCII.
- A única mudança funcional é a aceitação de espaços Unicode nas extremidades dos dois filtros textuais. Nenhum endpoint, status ou formato de resposta mudou.

### 12.4 Testes

- `AlunoApiTest.buscaPorNomeTrataEspacosUnicodeDasExtremidadesEPreservaAcentosEEspacosInternos`: espaços ASCII e NBSP externos, espaço interno não colapsado, acentos preservados e filtro apenas com espaços.
- `FinanceiroApiTest.listarCobrancasRetornaCobrancasComFiltros`: casos equivalentes para `alunoNome`, incluindo NBSP externo e valor apenas com NBSP.
- Os testes usam MockMvc com `.param(...)` e valores Unicode reais. Valores percent-encoded em URL são mantidos literais pelo harness e não representam o comportamento HTTP; por isso não são usados.

### 12.5 Limitações e itens adiados

- Ordenação, direção, paginação, datas, enums e identificadores permanecem sem normalização por decisão.
- `paginacaoPermitida` está duplicado em quatro controllers (`AlunoController`, `AgendaController`, `AlunoAulasController`, `FinanceiroController`); a extração de um helper compartilhado é possível, mas é refatoração fora do escopo desta PR.
- `FinanceiroService` usa `alunoNome.toLowerCase()` com o locale padrão da JVM; não foi alterado nesta PR.
- Parâmetros repetidos continuam resolvidos como antes pelo Spring; a normalização não interfere nessa resolução.
- Nenhum dado legado foi migrado.

## 14. PATCH de modalidade tipado (PR-A)

**Status:** limitação registrada nas seções 11 e 13 resolvida. As descrições históricas das seções 10 e 13 permanecem como registro do estado anterior.

### 14.1 Mudança

- `PATCH /professor/modalidades/{id}` passou a receber `ModalidadePatchRequest` em vez de `JsonNode`.
- Campos textuais (`nome`, `descricao`, `frequenciaCobrancaPadrao`) usam `StrictStringDeserializer`: aceitam somente string JSON ou `null`.
- `valorReferencia`, `duracaoMinutos` e `ativa` permanecem como `JsonNode` no DTO. A tipagem direta (`BigDecimal`/`Integer`/`Boolean`) tornaria a entrada **mais permissiva**: o Jackson aceitaria string numérica, truncaria decimal em inteiro e aceitaria `"true"`/`1` como booleano. A validação existente no serviço foi mantida.
- `camposPresentes` preserva a distinção entre propriedade omitida e enviada como `null`.
- Propriedades desconhecidas passam a retornar `400 MALFORMED_JSON`, conforme `additionalProperties: false` do OpenAPI.

### 14.2 Matriz de comportamento

| Entrada | Antes | Depois |
|---|---|---|
| `nome` string | aceito | aceito |
| `nome: null` | 400 REQUIRED | 400 REQUIRED |
| `nome: 123` / `1.5` / `true` | persistido como `"123"` / `"1.5"` / `"true"` | **400 MALFORMED_JSON** |
| `nome: []` / `{}` | **500 INTERNAL_ERROR** | **400 MALFORMED_JSON** |
| `descricao: null` | limpa | limpa |
| `descricao: ""` | armazena vazio | armazena vazio |
| `valorReferencia: "100"` | 400 | 400 |
| `duracaoMinutos: 1.5` | 400 | 400 |
| `ativa: false` / `"true"` / `null` | 400 (VALIDATION_ERROR) | 400 (VALIDATION_ERROR) |
| `ativa: true` | 200 | 200 |
| Propriedade desconhecida | ignorada | **400 MALFORMED_JSON** |

### 14.3 Testes

- `ModalidadePatchRequestTest` (DTO): rejeição de escalares e containers nos campos textuais, `null`/omitido, presença, propriedade desconhecida e preservação dos campos `JsonNode`.
- `ModalidadeGestaoApiTest`: matriz HTTP acima, incluindo ausência de mutação parcial e preservação de campos omitidos.

### 14.4 Compatibilidade

- Sucesso (`200`), regras de negócio, autorização e mensagens de validação foram preservados.
- Mudanças intencionais: tipos não textuais em campos textuais e propriedades desconhecidas agora retornam `400 MALFORMED_JSON`; containers deixam de causar 500.
- O OpenAPI não precisou de alteração: o schema `ModalidadePatch` já declarava tipos, `additionalProperties: false` e resposta 400.

### 14.5 Limitações

- `ativa` mantém a regra própria (somente `true`); desativação continua sendo por `DELETE`.
- `valorReferencia`, `duracaoMinutos` e `ativa` seguem como `JsonNode` no DTO; tipos estritos próprios poderiam ser avaliados em etapa futura.

## 13. Coerção de tipos JSON em campos textuais (PR 4)

### 13.1 Comportamento do Jackson comprovado por teste

- Com a configuração do projeto, escalares JSON (`123`, `1.5`, `true`) são convertidos para `String` quando o campo Java é `String`.
- Objetos (`{}`) e arrays (`[]`) já são rejeitados pelo próprio Jackson quando o destino é `String`.
- `null` permanece `null`; propriedade omitida continua omitida (records ficam com `null`; PATCHs não marcam presença).
- `StrictStringDeserializer` aceita somente string textual ou `null`. Ele **não** apara, não colapsa espaços, não remove acentos e não altera o conteúdo.

### 13.2 DTOs auditados

27 DTOs de entrada (`@RequestBody`) e o endpoint `PATCH /professor/modalidades/{id}`, que recebe `JsonNode`.

### 13.3 Campos protegidos (19 campos em 9 DTOs)

| DTO | Campos protegidos | Endpoint principal |
|---|---|---|
| `RegisterRequest` | `nome`, `razaoSocial`, `cnpj`, `telefoneContato` | `POST /auth/register` |
| `AlunoCreateRequest` | `nome`, `telefone`, `observacoes` | `POST /alunos` |
| `ResponsavelLegalRequest` | `nome`, `contato` | aninhado em `POST /alunos` |
| `AlunoPatchRequest` | `nome`, `telefone`, `observacoes` | `PATCH /alunos/{id}` |
| `ResponsavelLegalPatchRequest` | `nome`, `contato` | aninhado em `PATCH /alunos/{id}` |
| `ModalidadeCreateRequest` | `nome`, `descricao` | `POST /professor/modalidades` |
| `CobrancaBaixaRequest` | `formaPagamento` | `POST /cobrancas/{id}/baixa` |
| `AulaCreateRequest` | `observacoes` | `POST /aulas` e `/aulas/previa` |
| `AulaPatchRequest` | `observacoes` | `PATCH /aulas/{id}` |

Critério de inclusão: campo textual exposto pela API, persistido como dado de domínio e sem validador existente que já rejeite o valor coercido.

### 13.4 Campos deliberadamente não protegidos

| Grupo | Campos / DTOs | Justificativa |
|---|---|---|
| Já protegido | `ProfessorPatchRequest.nome`, `razaoSocial` | Usa o deserializer desde a PR 1. |
| Deserializer próprio | `PublicProfilePublicationRequest`, `ModalidadePublicacaoRequest` | Os deserializers específicos já verificam `isString()` para cada campo e rejeitam número, booleano, objeto e array. |
| E-mails validados | `RegisterRequest.email`/`emailContato`, `LoginRequest.email`, `EmailRequest.email`, `AlunoCreateRequest.email`, `AlunoPatchRequest.email`, `PublicProfilePublicationRequest.emailContato` | A coerção nunca é aceita: `@Email` rejeita o resultado numérico. Proteger mudaria apenas o código do erro (`VALIDATION_ERROR` → `MALFORMED_JSON`), sem ganho de segurança. |
| Credenciais e tokens | `senha`, `novaSenha`, `token`, `termosVersao`, `politicaVersao` | Fora do escopo por decisão: o conteúdo nunca é transformado, e um número não produz credencial válida. |
| Tokens contratuais | `mes`, `status`, `frequenciaCobranca`, `frequenciaCobrancaPadrao`, `formatosPublicos` | Validados/normalizados em camada própria; valores numéricos não são aceitos como válidos. |
| Sem campos String | `RemarcacaoRequest`, `AulaStatusPatchRequest`, `PlanoCreateRequest`, `RegistrarEventoRequest` | Nada a proteger. |
| Sem DTO | `PATCH /professor/modalidades/{id}` | `textoOuNull` usa `asText()` e ainda converte número/booleano. Não é um DTO e exigiria mudança específica. **Resolvido na seção 14 (PR-A).** |

### 13.5 Comportamento anterior e posterior

- **Antes:** `{"nome":123}` era desserializado como `"123"` e podia ser persistido; `{"cnpj":11222333000181}` virava um CNPJ textual aparentemente válido.
- **Depois:** esses casos retornam `400` com `code: MALFORMED_JSON` em Problem Details.
- **Inalterado:** strings legítimas (incluindo acentos, emojis, Unicode e espaços internos) passam intactas pelo deserializer e seguem a normalização da PR #102; `null` e propriedade omitida mantêm a semântica; PATCHs continuam distinguindo ausente de `null`.

### 13.6 Decisões de compatibilidade

- Nenhum endpoint, nome/tipo de campo JSON, status de sucesso ou contrato OpenAPI foi alterado.
- A rejeição atinge apenas JSON estruturalmente incompatível (número, decimal, booleano em campo textual); objeto e array já eram rejeitados.
- O frontend envia strings; nenhum fluxo legítimo dependia da coerção.
- Não foi registrado deserializer global: cada campo protegido tem anotação explícita.

### 13.7 Testes adicionados

- `shared/jackson/StrictStringDeserializerTest`: matriz do mecanismo (string, `null`, omitido, inteiro, decimal, booleano, objeto, array) e comportamento padrão sem proteção.
- `AuthRequestNormalizationTest`, `AlunoRequestNormalizationTest`, `CobrancaBaixaNormalizationTest`, `PublicacaoNormalizationTest`: casos de coerção nos DTOs alterados.
- `AulaRequestNormalizationTest`: criação e PATCH de aula.
- HTTP: `AuthApiTest` (CNPJ numérico), `AlunoApiTest` (cadastro e PATCH), `ModalidadeGestaoApiTest` (nome numérico), `FinanceiroApiTest` (baixa) e `AgendaApiTest` (PATCH de observações).

### 13.8 Limitações remanescentes

- O `PATCH /professor/modalidades/{id}` aceitava número/booleano em campos textuais por usar `JsonNode`; resolvido na seção 14 (PR-A).
- Não há proteção global: novos DTOs e campos precisam ser avaliados a cada mudança.
- Campos de senha e token permanecem sem proteção de tipo por decisão de escopo.
- Não houve migração de dados legados nem alteração de schema, migrations ou OpenAPI.
