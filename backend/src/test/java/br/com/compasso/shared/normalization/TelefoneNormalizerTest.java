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
    void preservaLetrasEConteudoInesperadoParaQueAValidacaoRejeite() {
        assertThat(TelefoneNormalizer.normalizar("abc11999999999")).isEqualTo("abc11999999999");
        assertThat(TelefoneNormalizer.normalizar("telefone: 11999999999")).isEqualTo("telefone:11999999999");
        assertThat(TelefoneNormalizer.normalizar("ramal 22")).isEqualTo("ramal22");
    }

    @Test
    void naoCorrigeSinaisDeMaisInvalidos() {
        assertThat(TelefoneNormalizer.normalizar("+")).isEqualTo("+");
        assertThat(TelefoneNormalizer.normalizar("++5511999999999")).isEqualTo("++5511999999999");
        assertThat(TelefoneNormalizer.normalizar("11+999999999")).isEqualTo("11+999999999");
    }

    @Test
    void removeEspacosUnicodeEPontuacaoVisualPreservandoCaracteresAmbiguos() {
        assertThat(TelefoneNormalizer.normalizar("\u00A011\u2003 99999-9999")).isEqualTo("11999999999");
        // En dash não é formatação reconhecida: preservado de propósito.
        assertThat(TelefoneNormalizer.normalizar("(11) 99999–9999")).isEqualTo("1199999–9999");
    }

    @Test
    void entradaApenasComFormatacaoResultaEmVazio() {
        assertThat(TelefoneNormalizer.normalizar("")).isEmpty();
        assertThat(TelefoneNormalizer.normalizar("   ")).isEmpty();
        assertThat(TelefoneNormalizer.normalizar("()-. ")).isEmpty();
        // O sinal de mais nunca é descartado, mesmo cercado de formatação.
        assertThat(TelefoneNormalizer.normalizar("()+()-.")).isEqualTo("+");
    }

    @Test
    void preservaOrdemDosCaracteres() {
        assertThat(TelefoneNormalizer.normalizar("9 8 7 6 5")).isEqualTo("98765");
        assertThat(TelefoneNormalizer.normalizar("a 1 b 2")).isEqualTo("a1b2");
    }

    @Test
    void normalizacaoEhIdempotente() {
        for (String entrada : new String[] {
                "+55 (11) 99999-9999",
                "abc11999999999",
                "++5511999999999",
                "11+999999999",
                "ramal 22",
                "()+-." }) {
            String umaVez = TelefoneNormalizer.normalizar(entrada);
            assertThat(TelefoneNormalizer.normalizar(umaVez)).isEqualTo(umaVez);
        }
    }
}
