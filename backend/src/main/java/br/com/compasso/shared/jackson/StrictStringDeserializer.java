package br.com.compasso.shared.jackson;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;

/**
 * Deserializa apenas valores JSON textuais ou null, rejeitando coerção de
 * escalares, arrays e objetos para String.
 */
public class StrictStringDeserializer extends ValueDeserializer<String> {

    @Override
    public String deserialize(JsonParser p, DeserializationContext ctxt) {
        JsonToken token = p.currentToken();
        if (token == JsonToken.VALUE_STRING) {
            return p.getString();
        }
        if (token == JsonToken.VALUE_NULL) {
            return null;
        }
        return ctxt.reportInputMismatch(String.class,
                "Espera-se um valor textual JSON, mas foi recebido %s.", token);
    }
}
