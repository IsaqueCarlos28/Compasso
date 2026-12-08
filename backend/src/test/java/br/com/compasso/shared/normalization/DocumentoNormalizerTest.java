package br.com.compasso.shared.normalization;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import br.com.compasso.professor.service.CnpjValidator;

class DocumentoNormalizerTest {

    @Test
    void mantemNulo() {
        assertThat(DocumentoNormalizer.cnpj(null)).isNull();
        assertThat(DocumentoNormalizer.cpf(null)).isNull();
    }

    @Test
    void normalizaCnpjNumericoFormatado() {
        assertThat(DocumentoNormalizer.cnpj(" 11.222.333/0001-81 ")).isEqualTo("11222333000181");
    }

    @Test
    void normalizaCnpjAlfanumericoFormatadoEConverteParaMaiusculas() {
        assertThat(DocumentoNormalizer.cnpj("12.abc.345/01de-35")).isEqualTo("12ABC34501DE35");
    }

    @Test
    void cnpjNormalizadoContinuaValidoParaOValidadorAtual() {
        String normalizado = DocumentoNormalizer.cnpj("12.ABC.345/01DE-35");

        assertThat(normalizado).isEqualTo("12ABC34501DE35");
        assertThat(CnpjValidator.valido(normalizado)).isTrue();
    }

    @Test
    void naoTruncaCorrigeOuDescartaConteudoInvalido() {
        assertThat(DocumentoNormalizer.cnpj("123")).isEqualTo("123");
        assertThat(DocumentoNormalizer.cnpj("12ABC34501DE3")).isEqualTo("12ABC34501DE3");
        assertThat(DocumentoNormalizer.cnpj("12.ABC.345/01DE-3!")).isEqualTo("12ABC34501DE3!");
    }

    @Test
    void preservaCaracteresUnicodeQueNaoSaoFormatacao() {
        assertThat(DocumentoNormalizer.cnpj("12ÁBC34501DE35")).isEqualTo("12ÁBC34501DE35");
        assertThat(DocumentoNormalizer.cnpj("12 ABC 345 01DE 35")).isEqualTo("12ABC34501DE35");
    }

    @Test
    void normalizaCpfFormatadoSemValidar() {
        assertThat(DocumentoNormalizer.cpf(" 123.456.789-09 ")).isEqualTo("12345678909");
        assertThat(DocumentoNormalizer.cpf("12345678909")).isEqualTo("12345678909");
        assertThat(DocumentoNormalizer.cpf("123.456.789-0A")).isEqualTo("1234567890A");
        assertThat(DocumentoNormalizer.cpf("123")).isEqualTo("123");
    }

    @Test
    void stringVaziaPermaneceVazia() {
        assertThat(DocumentoNormalizer.cnpj("")).isEmpty();
        assertThat(DocumentoNormalizer.cnpj("   ")).isEmpty();
        assertThat(DocumentoNormalizer.cpf("")).isEmpty();
    }

    @Test
    void normalizacaoEhIdempotente() {
        String cnpj = DocumentoNormalizer.cnpj("12.abc.345/01de-35");
        String cpf = DocumentoNormalizer.cpf("123.456.789-09");

        assertThat(DocumentoNormalizer.cnpj(cnpj)).isEqualTo(cnpj);
        assertThat(DocumentoNormalizer.cpf(cpf)).isEqualTo(cpf);
    }
}
