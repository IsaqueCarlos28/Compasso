package br.com.compasso.aluno.dto;

public record PendenciasResumoResponse(long qtdEmAtraso, long qtdPendentes) {
    public static PendenciasResumoResponse zero() {
        return new PendenciasResumoResponse(0, 0);
    }
}
