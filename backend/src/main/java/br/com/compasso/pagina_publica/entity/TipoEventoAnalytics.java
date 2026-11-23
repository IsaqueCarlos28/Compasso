package br.com.compasso.pagina_publica.entity;

/** Tipos de evento de Analytics expostos pela API e persistidos no banco. */
public enum TipoEventoAnalytics {
    VISITA("visualizacao"),
    CLIQUE_WHATSAPP("clique_whatsapp");

    private final String valorPersistido;

    TipoEventoAnalytics(String valorPersistido) {
        this.valorPersistido = valorPersistido;
    }

    public String valorPersistido() {
        return valorPersistido;
    }

    public static TipoEventoAnalytics deValorPersistido(String valor) {
        for (TipoEventoAnalytics tipo : values()) {
            if (tipo.valorPersistido.equals(valor)) {
                return tipo;
            }
        }
        throw new IllegalArgumentException("Tipo de evento desconhecido: " + valor);
    }
}