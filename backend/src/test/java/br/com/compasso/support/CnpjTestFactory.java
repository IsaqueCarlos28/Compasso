package br.com.compasso.support;

/** Gera CNPJs fictícios válidos para testes, sem depender do validador de produção. */
public final class CnpjTestFactory {

    private static final int[] PESOS_PRIMEIRO = { 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 };
    private static final int[] PESOS_SEGUNDO = { 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2 };

    private CnpjTestFactory() {
    }

    public static String gerar(long semente) {
        String base = String.format("%08d0001", Math.abs(semente) % 100_000_000L);
        int primeiro = digito(base, PESOS_PRIMEIRO);
        int segundo = digito(base + primeiro, PESOS_SEGUNDO);
        return base + primeiro + segundo;
    }

    private static int digito(String numeros, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) {
            soma += (numeros.charAt(i) - '0') * pesos[i];
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
