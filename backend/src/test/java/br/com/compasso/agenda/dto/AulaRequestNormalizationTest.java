package br.com.compasso.agenda.dto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.json.JsonMapper;

/** Coerção de tipos JSON nos campos textuais dos DTOs de aula. */
class AulaRequestNormalizationTest {

    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    void criacaoRejeitaCoercaoEmObservacoesEPreservaStringENulo() throws Exception {
        for (String valor : new String[] { "123", "1.5", "true", "{}", "[]" }) {
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"observacoes\":" + valor + "}", AulaCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }

        assertThat(MAPPER.readValue("{\"observacoes\":\"  texto  livre  \"}", AulaCreateRequest.class)
                .observacoes()).isEqualTo("  texto  livre  ");
        assertThat(MAPPER.readValue("{\"observacoes\":null}", AulaCreateRequest.class).observacoes()).isNull();
        assertThat(MAPPER.readValue("{}", AulaCreateRequest.class).observacoes()).isNull();
    }

    @Test
    void patchRejeitaCoercaoEMantemDistincaoEntreAusenteENulo() throws Exception {
        for (String valor : new String[] { "123", "1.5", "true", "{}", "[]" }) {
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"observacoes\":" + valor + "}", AulaPatchRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }

        AulaPatchRequest nulo = MAPPER.readValue("{\"observacoes\":null}", AulaPatchRequest.class);
        AulaPatchRequest ausente = MAPPER.readValue("{}", AulaPatchRequest.class);

        assertThat(nulo.possui("observacoes")).isTrue();
        assertThat(nulo.getObservacoes()).isNull();
        assertThat(ausente.possui("observacoes")).isFalse();
    }
}
