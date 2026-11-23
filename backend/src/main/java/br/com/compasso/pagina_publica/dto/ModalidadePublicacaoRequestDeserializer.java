package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.exc.MismatchedInputException;

/** Valida presença das propriedades obrigatórias do item de modalidade. */
public class ModalidadePublicacaoRequestDeserializer extends ValueDeserializer<ModalidadePublicacaoRequest> {

    private static final Set<String> CAMPOS_OBRIGATORIOS = Set.of(
            "nome", "formato", "descricao", "valor", "duracaoMinutos", "publicada");
    private static final Set<String> CAMPOS_PERMITIDOS = Set.of(
            "id", "nome", "formato", "descricao", "valor", "duracaoMinutos", "publicada");

    @Override
    public ModalidadePublicacaoRequest deserialize(JsonParser p, DeserializationContext ctxt) {
        JsonNode node = p.readValueAsTree();
        if (node == null || !node.isObject()) {
            throw MismatchedInputException.from(p, ModalidadePublicacaoRequest.class,
                    "Espera-se um objeto JSON para a modalidade.");
        }

        node.properties().forEach(entry -> {
            if (!CAMPOS_PERMITIDOS.contains(entry.getKey())) {
                ctxt.reportInputMismatch(ModalidadePublicacaoRequest.class,
                        "Propriedade desconhecida: '%s'.", entry.getKey());
            }
        });

        for (String campo : CAMPOS_OBRIGATORIOS) {
            if (!node.has(campo)) {
                ctxt.reportInputMismatch(ModalidadePublicacaoRequest.class,
                        "A propriedade obrigatória '%s' está ausente.", campo);
            }
        }

        UUID id = lerUuid(node.get("id"), "id", p, ctxt);
        String nome = lerString(node.get("nome"), "nome", p, ctxt);
        String formato = lerString(node.get("formato"), "formato", p, ctxt);
        String descricao = lerString(node.get("descricao"), "descricao", p, ctxt);
        BigDecimal valor = lerBigDecimal(node.get("valor"), "valor", p, ctxt);
        Integer duracaoMinutos = lerInteger(node.get("duracaoMinutos"), "duracaoMinutos", p, ctxt);
        Boolean publicada = lerBoolean(node.get("publicada"), "publicada", p, ctxt);

        return new ModalidadePublicacaoRequest(id, nome, formato, descricao, valor, duracaoMinutos, publicada);
    }

    private UUID lerUuid(JsonNode node, String campo, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isString()) {
            return ctxt.reportInputMismatch(UUID.class, "O campo '%s' deve ser textual.", campo);
        }
        try {
            return UUID.fromString(node.asText());
        } catch (IllegalArgumentException ex) {
            throw MismatchedInputException.from(p, UUID.class,
                    String.format("O campo '%s' deve ser um UUID válido.", campo));
        }
    }

    private String lerString(JsonNode node, String campo, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isString()) {
            return ctxt.reportInputMismatch(String.class, "O campo '%s' deve ser textual.", campo);
        }
        return node.asText();
    }

    private BigDecimal lerBigDecimal(JsonNode node, String campo, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isNumber()) {
            return ctxt.reportInputMismatch(BigDecimal.class, "O campo '%s' deve ser numérico.", campo);
        }
        return node.decimalValue();
    }

    private Integer lerInteger(JsonNode node, String campo, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isIntegralNumber()) {
            return ctxt.reportInputMismatch(Integer.class, "O campo '%s' deve ser um inteiro.", campo);
        }
        long v = node.asLong();
        if (v < Integer.MIN_VALUE || v > Integer.MAX_VALUE) {
            return ctxt.reportInputMismatch(Integer.class, "O campo '%s' está fora do intervalo inteiro.", campo);
        }
        return (int) v;
    }

    private Boolean lerBoolean(JsonNode node, String campo, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isBoolean()) {
            return ctxt.reportInputMismatch(Boolean.class, "O campo '%s' deve ser booleano.", campo);
        }
        return node.asBoolean();
    }
}
