package br.com.compasso.shared.normalization;

import java.util.Locale;

/**
 * Normaliza endereços de e-mail sem validar o formato.
 *
 * <p>A regra de contas do Compasso é remover espaços externos e comparar o
 * endereço em minúsculas. A estrutura interna do endereço não é alterada.</p>
 */
public final class EmailNormalizer {

    private EmailNormalizer() {
    }

    /**
     * Remove espaços das extremidades e converte para minúsculas usando
     * {@link Locale#ROOT}.
     *
     * <p>Não remove espaços internos, não descarta caracteres e não verifica se
     * o endereço é válido: a validação de formato pertence ao Bean Validation
     * ({@code @Email}) ou à camada que a substituir.</p>
     */
    public static String normalizar(String email) {
        String aparado = TextoNormalizer.aparar(email);
        return aparado == null ? null : aparado.toLowerCase(Locale.ROOT);
    }
}
