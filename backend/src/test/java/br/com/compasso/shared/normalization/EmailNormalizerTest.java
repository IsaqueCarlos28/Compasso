package br.com.compasso.shared.normalization;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class EmailNormalizerTest {

    @Test
    void mantemNulo() {
        assertThat(EmailNormalizer.normalizar(null)).isNull();
    }

    @Test
    void removeEspacosExternosEConverteParaMinusculas() {
        assertThat(EmailNormalizer.normalizar("  Usuario@Exemplo.COM  ")).isEqualTo("usuario@exemplo.com");
    }

    @Test
    void preservaAEstruturaDoEndereco() {
        assertThat(EmailNormalizer.normalizar("Ana+Teste@Exemplo.com")).isEqualTo("ana+teste@exemplo.com");
        assertThat(EmailNormalizer.normalizar("a.b-c_d@sub.exemplo.com")).isEqualTo("a.b-c_d@sub.exemplo.com");
    }

    @Test
    void naoRemoveEspacosInternosNemValidaFormato() {
        // A normalização não corrige um endereço inválido; a validação decidirá.
        assertThat(EmailNormalizer.normalizar(" usuario @ exemplo.com ")).isEqualTo("usuario @ exemplo.com");
        assertThat(EmailNormalizer.normalizar("sem-arroba")).isEqualTo("sem-arroba");
    }

    @Test
    void preservaAcentosEUnicode() {
        assertThat(EmailNormalizer.normalizar("José@Exemplo.COM")).isEqualTo("josé@exemplo.com");
        assertThat(EmailNormalizer.normalizar("用户@例子.公司")).isEqualTo("用户@例子.公司");
    }

    @Test
    void stringVaziaPermaneceVazia() {
        assertThat(EmailNormalizer.normalizar("")).isEmpty();
        assertThat(EmailNormalizer.normalizar("   ")).isEmpty();
    }

    @Test
    void normalizacaoEhIdempotente() {
        String umaVez = EmailNormalizer.normalizar("  Usuario@Exemplo.COM ");

        assertThat(EmailNormalizer.normalizar(umaVez)).isEqualTo(umaVez);
    }
}
