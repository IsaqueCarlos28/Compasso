package br.com.compasso.pagina_publica.dto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.json.JsonMapper;

/** Desserialização estrita do PATCH de modalidade e preservação da presença de campos. */
class ModalidadePatchRequestTest {

    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    void camposTextuaisRejeitamEscalaresEObjetos() {
        for (String campo : new String[] { "nome", "descricao", "frequenciaCobrancaPadrao" }) {
            for (String valor : new String[] { "123", "1.5", "true", "[]", "{}" }) {
                assertThatThrownBy(() -> MAPPER.readValue(
                        "{\"" + campo + "\":" + valor + "}", ModalidadePatchRequest.class))
                        .isInstanceOf(MismatchedInputException.class);
            }
        }
    }

    @Test
    void camposTextuaisPreservamStringENuloERegistramPresenca() throws Exception {
        ModalidadePatchRequest patch = MAPPER.readValue(
                "{\"nome\":\"  Piano  \",\"descricao\":null}", ModalidadePatchRequest.class);

        assertThat(patch.getNome()).isEqualTo("  Piano  ");
        assertThat(patch.getDescricao()).isNull();
        assertThat(patch.possui("nome")).isTrue();
        assertThat(patch.possui("descricao")).isTrue();
        assertThat(patch.possui("frequenciaCobrancaPadrao")).isFalse();
    }

    @Test
    void propriedadeOmitidaNaoEhRegistrada() throws Exception {
        ModalidadePatchRequest patch = MAPPER.readValue("{}", ModalidadePatchRequest.class);

        assertThat(patch.possui("nome")).isFalse();
        assertThat(patch.possui("descricao")).isFalse();
        assertThat(patch.possui("valorReferencia")).isFalse();
        assertThat(patch.possui("duracaoMinutos")).isFalse();
        assertThat(patch.possui("frequenciaCobrancaPadrao")).isFalse();
        assertThat(patch.possui("ativa")).isFalse();
    }

    @Test
    void propriedadeDesconhecidaEhRejeitada() {
        assertThatThrownBy(() -> MAPPER.readValue("{\"desconhecida\":\"x\"}", ModalidadePatchRequest.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void camposNumericosEBooleanoPreservamOsValoresJson() throws Exception {
        ModalidadePatchRequest patch = MAPPER.readValue(
                "{\"valorReferencia\":100.50,\"duracaoMinutos\":60,\"ativa\":true}",
                ModalidadePatchRequest.class);

        assertThat(patch.getValorReferencia().decimalValue()).isEqualByComparingTo("100.50");
        assertThat(patch.getDuracaoMinutos().asInt()).isEqualTo(60);
        assertThat(patch.getAtiva().asBoolean()).isTrue();
        assertThat(patch.possui("valorReferencia")).isTrue();
        assertThat(patch.possui("duracaoMinutos")).isTrue();
        assertThat(patch.possui("ativa")).isTrue();
    }

    @Test
    void tiposInvalidosDosCamposJsonPermanecemParaValidacaoDoServico() throws Exception {
        // O DTO não valida estes campos; o serviço mantém as regras existentes.
        ModalidadePatchRequest patch = MAPPER.readValue(
                "{\"valorReferencia\":\"100\",\"duracaoMinutos\":1.5,\"ativa\":\"true\"}",
                ModalidadePatchRequest.class);

        assertThat(patch.getValorReferencia().asText()).isEqualTo("100");
        assertThat(patch.getDuracaoMinutos().asText()).isEqualTo("1.5");
        assertThat(patch.getAtiva().asText()).isEqualTo("true");
    }
}
