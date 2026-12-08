package br.com.compasso.professor.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** Normalização do PATCH de professor antes do Bean Validation. */
class ProfessorPatchNormalizationTest {

    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    void normalizaNomeERazaoSocial() throws Exception {
        ProfessorPatchRequest patch = MAPPER.readValue(
                "{\"nome\":\"  Ana  Maria  \",\"razaoSocial\":\"  Estúdio  \"}",
                ProfessorPatchRequest.class);

        assertThat(patch.getNome()).isEqualTo("Ana  Maria");
        assertThat(patch.getRazaoSocial()).isEqualTo("Estúdio");
        assertThat(patch.possui("nome")).isTrue();
        assertThat(patch.possui("razaoSocial")).isTrue();
    }

    @Test
    void mantemNuloExplicitoERegistraPresenca() throws Exception {
        ProfessorPatchRequest patch = MAPPER.readValue("{\"nome\":null}", ProfessorPatchRequest.class);

        assertThat(patch.getNome()).isNull();
        assertThat(patch.possui("nome")).isTrue();
        assertThat(patch.possui("razaoSocial")).isFalse();
    }

    @Test
    void preservaAcentosUnicodeEEmojis() throws Exception {
        ProfessorPatchRequest patch = MAPPER.readValue(
                "{\"nome\":\"  José D’Ávila 🎸  \"}", ProfessorPatchRequest.class);

        assertThat(patch.getNome()).isEqualTo("José D’Ávila 🎸");
    }
}
