package br.com.compasso.shared.normalization;

/**
 * Normalizações textuais não destrutivas.
 *
 * <p>Por padrão apenas espaços das extremidades são removidos. O conteúdo
 * interno, os acentos, os caracteres Unicode, os emojis e a pontuação são
 * preservados. Os métodos adicionais são explícitos e devem ser escolhidos por
 * campo, nunca aplicados indiscriminadamente a textos livres.</p>
 */
public final class TextoNormalizer {

    private TextoNormalizer() {
    }

    /**
     * Remove espaços Unicode das extremidades. {@code null} permanece
     * {@code null}; uma sequência apenas de espaços resulta em string vazia.
     *
     * <p>Espaços internos não são alterados. Caracteres invisíveis que não são
     * espaços (por exemplo, zero-width space) também são preservados.</p>
     */
    public static String aparar(String valor) {
        if (valor == null) {
            return null;
        }
        int inicio = 0;
        int fim = valor.length();
        while (inicio < fim && ehEspaco(valor.charAt(inicio))) {
            inicio++;
        }
        while (fim > inicio && ehEspaco(valor.charAt(fim - 1))) {
            fim--;
        }
        return valor.substring(inicio, fim);
    }

    /**
     * Apara o valor e devolve {@code null} quando o resultado é vazio. Útil
     * para campos opcionais; não substitui a validação de campos obrigatórios.
     */
    public static String opcional(String valor) {
        String aparado = aparar(valor);
        return aparado == null || aparado.isEmpty() ? null : aparado;
    }

    /**
     * Apara o valor e substitui sequências de espaços internos por um único
     * espaço ASCII.
     *
     * <p>Uso explícito para campos em que espaços repetidos não têm significado
     * (por exemplo, nomes próprios). Não usar em observações, mensagens ou
     * outros textos livres, pois quebras de linha e espaçamento intencional
     * seriam perdidos.</p>
     */
    public static String colapsarEspacos(String valor) {
        if (valor == null) {
            return null;
        }
        StringBuilder resultado = new StringBuilder(valor.length());
        boolean espacoAnterior = false;
        for (int i = 0; i < valor.length(); ) {
            int codigo = valor.codePointAt(i);
            if (ehEspaco(codigo)) {
                if (!espacoAnterior) {
                    resultado.append(' ');
                }
                espacoAnterior = true;
            } else {
                resultado.appendCodePoint(codigo);
                espacoAnterior = false;
            }
            i += Character.charCount(codigo);
        }
        return aparar(resultado.toString());
    }

    private static boolean ehEspaco(char caractere) {
        return Character.isWhitespace(caractere) || Character.isSpaceChar(caractere);
    }

    private static boolean ehEspaco(int codigo) {
        return Character.isWhitespace(codigo) || Character.isSpaceChar(codigo);
    }
}
