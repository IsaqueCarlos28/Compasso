package br.com.compasso.pagina_publica.service;

import java.util.Locale;
import java.util.Set;

/**
 * Slugs reservados por conflitarem com rotas fixas sob /api/v1/publico.
 * Centraliza a regra para evitar que novas rotas fixas tornem páginas públicas inacessíveis.
 */
final class SlugsReservados {

    private static final Set<String> RESERVADOS = Set.of(
            "perfil"
    );

    private SlugsReservados() {
    }

    static boolean isReservado(String slug) {
        if (slug == null) {
            return false;
        }
        String normalizado = slug.trim().toLowerCase(Locale.ROOT);
        return RESERVADOS.contains(normalizado);
    }
}
