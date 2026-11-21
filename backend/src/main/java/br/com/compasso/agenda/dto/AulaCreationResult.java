package br.com.compasso.agenda.dto;

import java.util.List;

/** Resultado da criação efetiva de uma aula ou série. */
public record AulaCreationResult(
        List<AulaResponse> aulas,
        int totalCriadas,
        int totalCobrancasPrevistas) {
}
