# Política de normalização e validação de entradas

Este documento descreve o comportamento vigente de normalização na fronteira da API do Backend. A implementação compartilhada está em `br.com.compasso.shared.normalization`; a rejeição de tipos JSON incompatíveis usa desserializadores específicos nos DTOs aplicáveis.

## Princípios

Normalização, validação e sanitização são responsabilidades diferentes:

- **Normalização** ajusta a representação de um valor conhecido sem alterar seu significado.
- **Validação** decide se o valor é aceitável segundo formato, tamanho, dígitos verificadores e regras de negócio.
- **Sanitização** neutraliza conteúdo perigoso no ponto de uso, como escape de saída ou neutralização de CSV Injection. Não significa apagar caracteres legítimos na entrada.

Regras gerais:

1. Preservar acentos, Unicode, emojis, nomes próprios e pontuação legítima.
2. Nunca normalizar senhas, tokens ou identificadores opacos.
3. Não alterar o conteúdo interno de textos livres; quando aplicável, aparar somente as extremidades.
4. Não usar normalização como substituta de validação.
5. Não remover caracteres indiscriminadamente para tentar transformar entrada inválida em válida.
6. Não inferir dados que o cliente não enviou, como código de país.
7. Manter compatibilidade com os formatos definidos no contrato atual.

## Normalizadores disponíveis

| Classe | Comportamento |
| --- | --- |
| `TextoNormalizer` | `aparar` remove espaços Unicode das extremidades; `opcional` também converte resultado vazio em `null`; `colapsarEspacos` reduz sequências internas somente quando chamado explicitamente. |
| `EmailNormalizer` | Apara e converte para minúsculas com `Locale.ROOT`. Não valida formato nem remove espaços internos. |
| `DocumentoNormalizer` | CPF/CNPJ: remove apenas pontuação e espaços reconhecidos. Para CNPJ, converte letras ASCII minúsculas em maiúsculas. Não valida, trunca ou completa o documento. |
| `TelefoneNormalizer` | Remove somente formatação visual reconhecida (espaços Unicode, parênteses, hífen ASCII e ponto). Preserva dígitos, letras, sinais `+` e demais caracteres para que a validação rejeite formatos inválidos. Não adiciona código de país. |

Os métodos são puros, estáticos, aceitam `null` e são idempotentes.

## Ordem de processamento

```text
JSON → Jackson → normalização no binding do DTO → Bean Validation → Service → persistência
```

A normalização que precisa influenciar Bean Validation ocorre durante a construção do DTO:
- Records usam construtor compacto.
- DTOs de PATCH com setters normalizam no próprio setter, antes de registrar a propriedade como presente.
- Desserializadores específicos são usados quando a estrutura do DTO exige tratamento pontual.

Não deslocar normalização para o Service quando isso fizer a validação do DTO ocorrer antes da transformação necessária. Não usar `@PrePersist` como substituto da normalização na fronteira da API.

## Regras por tipo de dado

### Texto e texto livre

- Campos textuais identificadores, como nomes, recebem aparo de extremidades conforme o DTO.
- `colapsarEspacos` é opt-in; não aplicar globalmente a nomes ou descrições sem decisão específica.
- Observações, mensagens, descrições e apresentação preservam espaços internos, quebras de linha, acentos, emojis e pontuação.
- O contato do responsável legal é campo livre: não aplicar normalização de telefone ou e-mail a ele.
- A normalização de nome usada para detectar possível duplicidade de serviço na Página pública é uma regra específica do editor: trim, colapso de espaços, Unicode NFC e comparação sem diferenciar maiúsculas/minúsculas com `Locale.ROOT`; acentos continuam significativos, sem transliteração ou NFKC. Isso não cria unicidade no backend nem impede duplicatas intencionais.

### E-mail

- Aplicar `EmailNormalizer` antes de Bean Validation.
- A validação de formato continua sendo responsabilidade de `@Email`.
- Campos opcionais podem compor o normalizador de e-mail com `TextoNormalizer.opcional`.
- Para os campos opcionais documentados nos DTOs, vazio e espaços externos resultam em valor vazio após aparo e são convertidos em `null` no serviço. Em PATCH, propriedade omitida preserva o valor; propriedade presente com vazio, espaços ou `null` limpa o campo quando assim definido pelo contrato.

### Telefone

A forma canônica para entradas válidas é composta por dígitos ASCII, com um único `+` inicial somente quando informado pelo cliente. O normalizador remove formatação visual reconhecida, mas preserva letras, sinais extras e caracteres ambíguos para que a validação rejeite entradas malformadas. Não adiciona `+55`, não interpreta ramais e não formata visualmente o valor; a apresentação é responsabilidade do Frontend.

Exemplos:

| Entrada | Resultado |
| --- | --- |
| `(11) 99999-9999` | `11999999999` |
| `+55 (11) 99999-9999` | `+5511999999999` |
| `+1 (415) 555-2671` | `+14155552671` |
| `abc11999999999` | `abc11999999999` (permanece inválido) |
| `++5511999999999` | `++5511999999999` (permanece inválido) |

### CPF e CNPJ

- Remover somente ponto, barra, hífen e espaços reconhecidos.
- Para CNPJ, converter somente letras ASCII `a`–`z` para maiúsculas.
- Não truncar, completar ou apagar caracteres inesperados; a validação de formato e dígitos verificadores permanece separada.
- O CNPJ alfanumérico segue o formato oficial `^[0-9A-Z]{12}[0-9]{2}$`.

### Senhas, tokens, datas e enums

- Senhas, tokens de verificação/recuperação e versões legais são preservados exatamente como enviados.
- Datas, valores monetários, UUIDs, enums, status, frequência de cobrança, mês `YYYY-MM`, paginação e ordenação não recebem normalização textual.
- Campos contratuais são validados pelas regras específicas do DTO, serviço ou OpenAPI.

## Tipos JSON em campos textuais

O Jackson pode converter escalares JSON numéricos e booleanos em texto quando o destino Java é `String`. Nos campos de domínio protegidos, `StrictStringDeserializer` aceita somente string JSON ou `null`; números, decimais, booleanos, arrays e objetos incompatíveis são rejeitados como `400 MALFORMED_JSON`.

- A proteção é explícita por campo; não existe desserializador global para todas as strings.
- DTOs com desserializadores próprios já validam os tipos textuais diretamente.
- E-mails e tokens contratuais mantêm suas validações específicas quando elas já rejeitam os valores coercidos.
- Novos DTOs/campos devem ser avaliados para decidir se precisam de proteção explícita.
- O desserializador estrito não apara, não colapsa espaços, não remove acentos e não transforma o conteúdo.

## Semântica de PATCH

A implementação preserva a diferença entre propriedade omitida e propriedade presente com `null`. A propriedade omitida não altera o valor atual. Para cada campo, o significado de `null` explícito segue o contrato do DTO e do serviço. Não substituir essa distinção por valores padrão durante desserialização.

## Cobertura de campos por domínio

| Domínio | Normalização aplicada | Conteúdo preservado / excluído |
| --- | --- | --- |
| Conta e autenticação | E-mails, nome, razão social, CNPJ e telefone de contato | Senhas, tokens e versões legais permanecem intactos. |
| Alunos | Nome, telefone, e-mail e nome do responsável | Observações e contato livre do responsável não recebem transformação interna. |
| Professor | Nome e razão social | Campos de credencial e identificadores não são normalizados. |
| Agenda | Nenhuma normalização de datas/status; observações preservadas | Textos livres de aula não têm espaços internos colapsados. |
| Financeiro | Aparo de `formaPagamento` e normalizadores nos campos aplicáveis de cadastro | Frequências, mês, valores, datas e senhas permanecem contratuais. |
| Página pública | Texto editorial, e-mail e telefone conforme os DTOs; comparação de duplicidade é regra local do editor | Mensagens e apresentação preservam conteúdo interno; cópias de serviço são dados independentes. |

## Testes e limites

A cobertura automatizada inclui testes unitários dos normalizadores, testes de desserialização/Bean Validation e testes HTTP nos domínios que recebem normalização. Os testes verificam Unicode, acentos, emojis, espaços, entradas inválidas, idempotência, distinção entre ausente e `null` e rejeição de coerção de tipos JSON.

Limites atuais:
- A normalização não migra dados legados já persistidos.
- Máscaras e formatação visual são responsabilidade do Frontend.
- Não há limite único adicional para todos os textos livres; limites são definidos pelos contratos e validadores de cada campo.
- A proteção de tipo JSON é explícita por campo, não global; campos novos precisam de avaliação.
