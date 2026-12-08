package br.com.compasso.shared.normalization;

/**
 * Normaliza números de telefone para a representação canônica adotada nesta
 * versão: dígitos ASCII com um único {@code +} inicial quando o valor original
 * declarar o código internacional.
 *
 * <p>Nenhum código de país é inferido ou adicionado. A formatação visual
 * (espaços, parênteses, hífen, ponto etc.) é descartada. Este normalizador não
 * deve ser aplicado a campos de contato livre, como o contato do responsável
 * legal, que aceitam telefone, WhatsApp ou outras informações.</p>
 */
public final class TelefoneNormalizer {

    private TelefoneNormalizer() {
    }

    /**
     * Mantém apenas dígitos ASCII e, quando presente antes do primeiro dígito,
     * um único sinal de mais.
     *
     * <p>{@code null} permanece {@code null}. Valores sem dígitos resultam em
     * string vazia e devem ser tratados pela validação do campo. O sinal de
     * mais só é mantido quando existe ao menos um dígito, evitando um resultado
     * {@code "+"} sem telefone.</p>
     */
    public static String normalizar(String valor) {
        String aparado = TextoNormalizer.aparar(valor);
        if (aparado == null) {
            return null;
        }
        StringBuilder resultado = new StringBuilder(aparado.length());
        boolean maisPendente = false;
        boolean algumDigito = false;
        for (int i = 0; i < aparado.length(); i++) {
            char caractere = aparado.charAt(i);
            if (caractere >= '0' && caractere <= '9') {
                if (!algumDigito && maisPendente) {
                    resultado.append('+');
                }
                resultado.append(caractere);
                algumDigito = true;
            } else if (caractere == '+' && !algumDigito) {
                maisPendente = true;
            }
        }
        return resultado.toString();
    }
}
