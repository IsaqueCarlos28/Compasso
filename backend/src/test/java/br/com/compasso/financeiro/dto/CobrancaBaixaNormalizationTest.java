package br.com.compasso.financeiro.dto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.json.JsonMapper;

/** Normalização da baixa de cobrança antes do Bean Validation. */
class CobrancaBaixaNormalizationTest {

    private static final Validator VALIDADOR = Validation.buildDefaultValidatorFactory().getValidator();
    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    void aparaFormaDePagamento() throws Exception {
        CobrancaBaixaRequest requisicao = MAPPER.readValue(
                "{\"recebidoEm\":\"2026-01-10\",\"formaPagamento\":\"  PIX  \"}",
                CobrancaBaixaRequest.class);

        assertThat(requisicao.formaPagamento()).isEqualTo("PIX");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void preservaEspacosInternosDoTextoLivre() throws Exception {
        CobrancaBaixaRequest requisicao = MAPPER.readValue(
                "{\"recebidoEm\":\"2026-01-10\",\"formaPagamento\":\"  Cartão  de crédito  \"}",
                CobrancaBaixaRequest.class);

        assertThat(requisicao.formaPagamento()).isEqualTo("Cartão  de crédito");
    }

    @Test
    void campoOpcionalVazioOuNuloContinuaAceito() throws Exception {
        CobrancaBaixaRequest vazio = MAPPER.readValue(
                "{\"recebidoEm\":\"2026-01-10\",\"formaPagamento\":\"   \"}",
                CobrancaBaixaRequest.class);
        CobrancaBaixaRequest nulo = MAPPER.readValue(
                "{\"recebidoEm\":\"2026-01-10\",\"formaPagamento\":null}",
                CobrancaBaixaRequest.class);

        assertThat(vazio.formaPagamento()).isEmpty();
        assertThat(nulo.formaPagamento()).isNull();
        assertThat(VALIDADOR.validate(vazio)).isEmpty();
        assertThat(VALIDADOR.validate(nulo)).isEmpty();
    }

    @Test
    void valorAcimaDoLimiteContinuaSendoRejeitado() throws Exception {
        String trintaEUm = "a".repeat(31);
        CobrancaBaixaRequest requisicao = MAPPER.readValue(
                "{\"recebidoEm\":\"2026-01-10\",\"formaPagamento\":\"" + trintaEUm + "\"}",
                CobrancaBaixaRequest.class);

        assertThat(VALIDADOR.validate(requisicao)).isNotEmpty();
    }

    @Test
    void rejeitaCoercaoDaFormaDePagamento() {
        for (String escalar : new String[] { "123", "1.5", "true" }) {
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"recebidoEm\":\"2026-01-10\",\"formaPagamento\":" + escalar + "}",
                    CobrancaBaixaRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }
        assertThatThrownBy(() -> MAPPER.readValue(
                "{\"recebidoEm\":\"2026-01-10\",\"formaPagamento\":{}}", CobrancaBaixaRequest.class))
                .isInstanceOf(MismatchedInputException.class);
    }
}
