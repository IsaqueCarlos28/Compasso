package br.com.compasso.shared.normalization;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.Email;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/**
 * Comprova a estratégia documentada: quando o DTO normaliza durante o binding
 * (construtor compacto de record ou setter), o Bean Validation enxerga o valor
 * já normalizado. Nenhum DTO de produção é alterado nesta PR.
 */
class NormalizacaoAntesDaValidacaoTest {

    private static final Validator VALIDADOR = Validation.buildDefaultValidatorFactory().getValidator();

    /**
     * Equivalente à configuração relevante do {@code ObjectMapper} do projeto:
     * a única propriedade ajustada em {@code application.properties} é a
     * rejeição de propriedades desconhecidas. Obter o mapper real exigiria
     * subir um contexto Spring, pesado para um teste unitário.
     */
    private static final JsonMapper MAPPER = JsonMapper.builder()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    record EmailNormalizadoNoConstrutor(@Email String email) {
        EmailNormalizadoNoConstrutor {
            email = EmailNormalizer.normalizar(email);
        }
    }

    record EmailSemNormalizacao(@Email String email) {
    }

    @Test
    void normalizacaoNoConstrutorDoRecordOcorreAntesDoBeanValidation() {
        EmailNormalizadoNoConstrutor valor = new EmailNormalizadoNoConstrutor("  Usuario@Exemplo.COM  ");

        assertThat(valor.email()).isEqualTo("usuario@exemplo.com");
        assertThat(VALIDADOR.validate(valor)).isEmpty();
    }

    @Test
    void semNormalizacaoOMesmoValorSeriaRejeitadoPelaValidacao() {
        EmailSemNormalizacao valor = new EmailSemNormalizacao("  Usuario@Exemplo.COM  ");

        assertThat(VALIDADOR.validate(valor)).isNotEmpty();
    }

    @Test
    void normalizacaoNaoMascaraEmailRealmenteInvalido() {
        EmailNormalizadoNoConstrutor valor = new EmailNormalizadoNoConstrutor("  sem-arroba  ");

        assertThat(VALIDADOR.validate(valor)).isNotEmpty();
    }

    @Test
    void desserializacaoJacksonNormalizaAntesDoBeanValidation() throws Exception {
        EmailNormalizadoNoConstrutor valor = MAPPER.readValue(
                "{\"email\":\"  Usuario@Exemplo.COM  \"}", EmailNormalizadoNoConstrutor.class);

        // A desserialização foi concluída; a validação é verificada separadamente.
        assertThat(valor.email()).isEqualTo("usuario@exemplo.com");
        assertThat(VALIDADOR.validate(valor)).isEmpty();
    }

    @Test
    void desserializacaoSemNormalizacaoReproduzFalhaDeBeanValidation() throws Exception {
        EmailSemNormalizacao valor = MAPPER.readValue(
                "{\"email\":\"  Usuario@Exemplo.COM  \"}", EmailSemNormalizacao.class);

        // O valor com espaços externos chega intacto ao DTO e é rejeitado por @Email.
        assertThat(valor.email()).isEqualTo("  Usuario@Exemplo.COM  ");
        assertThat(VALIDADOR.validate(valor)).isNotEmpty();
    }

    @Test
    void desserializacaoDeEmailRealmenteInvalidoContinuaRejeitadaPelaValidacao() throws Exception {
        EmailNormalizadoNoConstrutor valor = MAPPER.readValue(
                "{\"email\":\"sem-arroba\"}", EmailNormalizadoNoConstrutor.class);

        // Não houve falha de desserialização: o valor é rejeitado pelo Bean Validation.
        assertThat(valor.email()).isEqualTo("sem-arroba");
        assertThat(VALIDADOR.validate(valor)).isNotEmpty();
    }
}
