package br.com.compasso.professor.service;

/**
 * Validação de CNPJ conforme A14: 14 dígitos normalizados e dígitos
 * verificadores conferidos.
 */
public final class CnpjValidator {

    private static final int[] PESOS_PRIMEIRO_DIGITO = { 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 };
    private static final int[] PESOS_SEGUNDO_DIGITO = { 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 };

    private CnpjValidator() {
    }

    public static boolean valido(String cnpj) {
        if (cnpj == null || cnpj.length() != 14 || !cnpj.chars().allMatch(Character::isDigit)) {
            return false;
        }

        if (cnpj.chars().distinct().count() == 1) {
            return false;
        }

        int primeiroDigito = digitoVerificador(cnpj, PESOS_PRIMEIRO_DIGITO);
        int segundoDigito = digitoVerificador(cnpj, PESOS_SEGUNDO_DIGITO);

        return cnpj.charAt(12) - '0' == primeiroDigito && cnpj.charAt(13) - '0' == segundoDigito;
    }

    private static int digitoVerificador(String cnpj, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) {
            soma += (cnpj.charAt(i) - '0') * pesos[i];
        }

        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
