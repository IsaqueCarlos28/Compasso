package br.com.compasso.shared.normalization;

/**
 * Remove a formatação visual de números de telefone sem validar o conteúdo.
 *
 * <p>Para entradas válidas, a representação canônica continua sendo dígitos
 * ASCII com um único {@code +} inicial quando o código internacional é
 * declarado. Entretanto, este normalizador não "corrige" entradas inválidas:
 * letras, sinais de mais extras ou em posição inesperada e demais caracteres
 * desconhecidos são preservados para que a validação os rejeite.</p>
 *
 * <p>Nenhum código de país é inferido ou adicionado. Este normalizador não
 * deve ser aplicado a campos de contato livre, como o contato do responsável
 * legal, que aceitam telefone, WhatsApp ou outras informações.</p>
 */
public final class TelefoneNormalizer {

    private TelefoneNormalizer() {
    }

    /**
     * Remove apenas a formatação visual reconhecida: espaços Unicode,
     * parênteses, hífen ASCII e ponto.
     *
     * <p>Dígitos, letras, sinais de mais e qualquer outro caractere são
     * preservados na ordem original. Assim, {@code "abc11999999999"} permanece
     * inválido e visível, em vez de se tornar um telefone aparentemente
     * válido.</p>
     *
     * <p>{@code null} permanece {@code null}; uma sequência apenas de
     * formatação resulta em string vazia. A validação do campo é responsável
     * por aceitar ou rejeitar o resultado.</p>
     */
    public static String normalizar(String valor) {
        if (valor == null) {
            return null;
        }
        StringBuilder resultado = new StringBuilder(valor.length());
        for (int i = 0; i < valor.length(); ) {
            int codigo = valor.codePointAt(i);
            if (!ehFormatacaoVisual(codigo)) {
                resultado.appendCodePoint(codigo);
            }
            i += Character.charCount(codigo);
        }
        return resultado.toString();
    }

    private static boolean ehFormatacaoVisual(int codigo) {
        return codigo == '(' || codigo == ')' || codigo == '-' || codigo == '.'
                || Character.isWhitespace(codigo) || Character.isSpaceChar(codigo);
    }
}
