package br.com.compasso.shared.normalization;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TelefoneNormalizerTest {

    @Test
    void mantemNulo() {
        assertThat(TelefoneNormalizer.normalizar(null)).isNull();
    }

    @Test
    void removeFormatacaoDeTelefoneNacional() {
        assertThat(TelefoneNormalizer.normalizar("(11) 99999-9999")).isEqualTo("11999999999");
        assertThat(TelefoneNormalizer.normalizar("11 3333-4444")).isEqualTo("1133334444");
        assertThat(TelefoneNormalizer.normalizar("11.99999.9999")).isEqualTo("11999999999");
    }

    @Test
    void preservaTelefoneJaNormalizado() {
        assertThat(TelefoneNormalizer.normalizar("11999999999")).isEqualTo("11999999999");
        assertThat(TelefoneNormalizer.normalizar("1133334444")).isEqualTo("1133334444");
    }

    @Test
    void preservaCodigoInternacionalExplicitoSemInventarPais() {
        assertThat(TelefoneNormalizer.normalizar("+55 (11) 99999-9999")).isEqualTo("+5511999999999");
        assertThat(TelefoneNormalizer.normalizar("(+55) 11 99999-9999")).isEqualTo("+5511999999999");
        assertThat(TelefoneNormalizer.normalizar("+1 (415) 555-2671")).isEqualTo("+14155552671");
    }

    @Test
    void naoAdicionaCodigoDePaisQuandoAusente() {
        assertThat(TelefoneNormalizer.normalizar("55 11 99999-9999")).isEqualTo("5511999999999");
        assertThat(TelefoneNormalizer.normalizar("(11) 99999-9999")).isEqualTo("11999999999");
    }

    @Test
    void preservaZerosDePrefixoInternacionalSemInterpretar() {
        assertThat(TelefoneNormalizer.normalizar("0055 11 99999-9999")).isEqualTo("005511999999999");
    }

    @Test
    void aceitaUmUnicoMaisAntesDosDigitos() {
        assertThat(TelefoneNormalizer.normalizar("++55 11 99999-9999")).isEqualTo("+5511999999999");
        assertThat(TelefoneNormalizer.normalizar("11 + 99999-9999")).isEqualTo("11999999999");
    }

    @Test
    void semDigitosResultaEmVazioESemMaisOrfao() {
        assertThat(TelefoneNormalizer.normalizar("")).isEmpty();
        assertThat(TelefoneNormalizer.normalizar("   ")).isEmpty();
        assertThat(TelefoneNormalizer.normalizar("abc")).isEmpty();
        assertThat(TelefoneNormalizer.normalizar("+")).isEmpty();
        assertThat(TelefoneNormalizer.normalizar("()+()-")).isEmpty();
    }

    @Test
    void preservaOrdemDosDigitos() {
        assertThat(TelefoneNormalizer.normalizar("9 8 7 6 5")).isEqualTo("98765");
    }

    @Test
    void normalizacaoEhIdempotente() {
        String umaVez = TelefoneNormalizer.normalizar("+55 (11) 99999-9999");

        assertThat(TelefoneNormalizer.normalizar(umaVez)).isEqualTo(umaVez);
    }
}
