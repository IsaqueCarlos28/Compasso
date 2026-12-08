package br.com.compasso.shared.normalization;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TextoNormalizerTest {

    @Test
    void mantemNuloEmTodosOsMetodos() {
        assertThat(TextoNormalizer.aparar(null)).isNull();
        assertThat(TextoNormalizer.opcional(null)).isNull();
        assertThat(TextoNormalizer.colapsarEspacos(null)).isNull();
    }

    @Test
    void removeEspacosAsciiDasExtremidadesSemAlterarOMiolo() {
        assertThat(TextoNormalizer.aparar("   Ana  Maria   ")).isEqualTo("Ana  Maria");
    }

    @Test
    void removeEspacosUnicodeDasExtremidades() {
        assertThat(TextoNormalizer.aparar("\u00A0\tAna Maria\r\n")).isEqualTo("Ana Maria");
        assertThat(TextoNormalizer.aparar("\u2003Ana\u2003")).isEqualTo("Ana");
    }

    @Test
    void preservaAcentosUnicodeEmojisEPontuacaoLegitima() {
        assertThat(TextoNormalizer.aparar("  José D’Ávila 🎸 李  ")).isEqualTo("José D’Ávila 🎸 李");
        assertThat(TextoNormalizer.aparar("  Oração: “Pai Nosso”; 1º movimento…  "))
                .isEqualTo("Oração: “Pai Nosso”; 1º movimento…");
    }

    @Test
    void preservaCaractereSuplementarSemDividirParDeSurrogates() {
        String valor = "  🎼🎶  ";

        String aparado = TextoNormalizer.aparar(valor);

        assertThat(aparado).isEqualTo("🎼🎶");
        assertThat(aparado.codePoints()).containsExactly(0x1F3BC, 0x1F3B6);
    }

    @Test
    void stringVaziaOuSoEspacosResultaEmVazioAoAparar() {
        assertThat(TextoNormalizer.aparar("")).isEmpty();
        assertThat(TextoNormalizer.aparar("   ")).isEmpty();
        assertThat(TextoNormalizer.aparar("\u00A0\t\n")).isEmpty();
    }

    @Test
    void opcionalConverteEspacosEmNulo() {
        assertThat(TextoNormalizer.opcional("   ")).isNull();
        assertThat(TextoNormalizer.opcional("\u00A0\t")).isNull();
        assertThat(TextoNormalizer.opcional("  valor  ")).isEqualTo("valor");
    }

    @Test
    void colapsaEspacosRepetidosQuandoSolicitadoExplicitamente() {
        assertThat(TextoNormalizer.colapsarEspacos("  Ana \t\n Maria  ")).isEqualTo("Ana Maria");
        assertThat(TextoNormalizer.colapsarEspacos("Ana\u00A0\u00A0Maria")).isEqualTo("Ana Maria");
    }

    @Test
    void colapsarEspacosPreservaAcentosUnicodeEEmojis() {
        assertThat(TextoNormalizer.colapsarEspacos("  José   D’Ávila 🎸  ")).isEqualTo("José D’Ávila 🎸");
    }

    @Test
    void colapsarEspacosNaoAlteraCaracteresQueNaoSaoEspaco() {
        assertThat(TextoNormalizer.colapsarEspacos("Ana--Maria__Souza")).isEqualTo("Ana--Maria__Souza");
    }

    @Test
    void operacoesSaoIdempotentes() {
        String aparado = TextoNormalizer.aparar("  Ana  Maria  ");
        String colapsado = TextoNormalizer.colapsarEspacos("  Ana  Maria  ");

        assertThat(TextoNormalizer.aparar(aparado)).isEqualTo(aparado);
        assertThat(TextoNormalizer.colapsarEspacos(colapsado)).isEqualTo(colapsado);
        assertThat(TextoNormalizer.opcional(TextoNormalizer.opcional("  x  "))).isEqualTo("x");
    }
}
