# Estratégia de normalização de entradas no Backend

**Status:** infraestrutura compartilhada implementada na PR 1; aplicação aos DTOs e endpoints prevista para a PR 2.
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
| `TelefoneNormalizer` | Mantém dígitos ASCII e um único `+` inicial quando declarado. Não adiciona código de país. |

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

**Decisão desta versão:** dígitos ASCII, com um único `+` inicial quando o valor original o declarar.

Justificativa:

- O contrato atual aceita até 30 caracteres, sem `pattern`, e o banco usa `VARCHAR(30)`. Não há formato canônico estabelecido.
- Remover a formatação visual é seguro e reversível para exibição; preservar o `+` mantém a informação de código internacional sem inventá-la.
- Não adicionar `+55` evita alterar números nacionais e internacionais de forma incorreta.
- A exibição formatada (`(11) 99999-9999`) é responsabilidade do frontend.

Exemplos:

| Entrada | Saída |
|---|---|
| `(11) 99999-9999` | `11999999999` |
| `+55 (11) 99999-9999` | `+5511999999999` |
| `55 11 99999-9999` | `5511999999999` |
| `+1 (415) 555-2671` | `+14155552671` |
| `0055 11 99999-9999` | `005511999999999` |
| `abc` | `` (vazio) |

Limitações conhecidas:

- Ramais e anotações alfanuméricas são descartados junto com a formatação (ex.: `ramal 22` vira `22`). Se isso for relevante, o formato precisará de decisão específica.
- Sem validação de tamanho nacional/internacional nesta fase; a validação do campo decide o que aceitar.
- O sinal `+` só é mantido se houver ao menos um dígito.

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

## 8. Checklist para a PR 2

- [ ] Definir, por DTO, quais campos recebem qual normalizador.
- [ ] Aplicar normalização no construtor compacto (records) ou no setter (PATCHs).
- [ ] Nunca aplicar a senhas e tokens.
- [ ] Garantir `null`/ausente distinto de `null` explícito nos PATCHs.
- [ ] Testar e-mail com espaços/maiúsculas, CNPJ pontuado/minúsculo, telefone formatado, WhatsApp formatado.
- [ ] Testar Unicode, acentos, emojis e textos livres preservados.
- [ ] Testar idempotência e entrada inválida (o valor inválido deve continuar sendo rejeitado).
- [ ] Não alterar schema, migrations ou contrato OpenAPI.
- [ ] Avaliar se `StrictStringDeserializer` deve cobrir mais DTOs em uma mudança específica e testada.
