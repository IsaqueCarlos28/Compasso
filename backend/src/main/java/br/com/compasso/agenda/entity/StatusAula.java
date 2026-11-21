package br.com.compasso.agenda.entity;

/**
 * Estados de negócio da aula conforme a constraint {@code ck_aula_status} da
 * migration V1. O contrato HTTP expõe os mesmos nomes em {@code UPPER_SNAKE_CASE}.
 */
public enum StatusAula {

    AGENDADA("agendada"),
    DADA("dada"),
    FALTA("falta"),
    CANCELADA("cancelada");

    private final String valorBanco;

    StatusAula(String valorBanco) {
        this.valorBanco = valorBanco;
    }

    public String valorBanco() {
        return valorBanco;
    }

    public static StatusAula deValorBanco(String valor) {
        for (StatusAula status : values()) {
            if (status.valorBanco.equals(valor)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Status de aula desconhecido: " + valor);
    }
}
