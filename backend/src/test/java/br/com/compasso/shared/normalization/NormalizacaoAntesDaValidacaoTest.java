package br.com.compasso.shared.normalization;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.Email;

/**
 * Comprova a estratégia documentada: quando o DTO normaliza durante o binding
 * (construtor compacto de record ou setter), o Bean Validation enxerga o valor
 * já normalizado. Nenhum DTO de produção é alterado nesta PR.
 */
class NormalizacaoAntesDaValidacaoTest {

    private static final Validator VALIDADOR = Validation.buildDefaultValidatorFactory().getValidator();

    private record EmailNormalizadoNoConstrutor(@Email String email) {
        EmailNormalizadoNoConstrutor {
            email = EmailNormalizer.normalizar(email);
        }
    }

    private record EmailSemNormalizacao(@Email String email) {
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
}
