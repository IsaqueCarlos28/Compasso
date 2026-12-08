package br.com.compasso.shared.normalization;

/**
 * Remove formatação visual de documentos sem validar o conteúdo.
 *
 * <p>Somente separadores conhecidos (ponto, barra, hífen e espaços Unicode) são
 * removidos. Qualquer outro caractere é preservado para que a validação possa
 * rejeitá-lo: um documento inválido nunca é corrigido, completado ou truncado
 * silenciosamente.</p>
 */
public final class DocumentoNormalizer {

    private DocumentoNormalizer() {
    }

    /**
     * Normaliza um CNPJ: remove a formatação visual e converte letras ASCII
     * minúsculas em maiúsculas, preservando o suporte ao CNPJ alfanumérico.
     *
     * <p>Não valida tamanho nem dígitos verificadores; isso continua sendo
     * responsabilidade de {@code CnpjValidator} e do contrato do DTO.</p>
     */
    public static String cnpj(String valor) {
        return removerFormatacao(valor, true);
    }

    /**
     * Normaliza um CPF removendo apenas a formatação visual. Não valida
     * tamanho nem dígitos verificadores.
     */
    public static String cpf(String valor) {
        return removerFormatacao(valor, false);
    }

    private static String removerFormatacao(String valor, boolean maiusculas) {
        String aparado = TextoNormalizer.aparar(valor);
        if (aparado == null) {
            return null;
        }
        StringBuilder resultado = new StringBuilder(aparado.length());
        for (int i = 0; i < aparado.length(); ) {
            int codigo = aparado.codePointAt(i);
            if (!ehFormatacao(codigo)) {
                if (maiusculas && codigo >= 'a' && codigo <= 'z') {
                    resultado.append((char) (codigo - ('a' - 'A')));
                } else {
                    resultado.appendCodePoint(codigo);
                }
            }
            i += Character.charCount(codigo);
        }
        return resultado.toString();
    }

    private static boolean ehFormatacao(int codigo) {
        return codigo == '.' || codigo == '/' || codigo == '-'
                || Character.isWhitespace(codigo) || Character.isSpaceChar(codigo);
    }
}
