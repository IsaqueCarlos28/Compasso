package br.com.compasso.professor.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class CnpjValidatorTest {

    @Test
    void aceitaCnpjComDigitosVerificadoresValidos() {
        assertThat(CnpjValidator.valido("11222333000181")).isTrue();
    }

    @Test
    void rejeitaDigitoVerificadorIncorreto() {
        assertThat(CnpjValidator.valido("11222333000182")).isFalse();
    }

    @Test
    void rejeitaCnpjComTodosOsDigitosIguais() {
        assertThat(CnpjValidator.valido("00000000000000")).isFalse();
        assertThat(CnpjValidator.valido("11111111111111")).isFalse();
    }

    @Test
    void rejeitaTamanhoOuCaracteresInvalidos() {
        assertThat(CnpjValidator.valido("1122233300018")).isFalse();
        assertThat(CnpjValidator.valido("112223330001811")).isFalse();
        assertThat(CnpjValidator.valido("1122233300018A")).isFalse();
        assertThat(CnpjValidator.valido(null)).isFalse();
    }
}
