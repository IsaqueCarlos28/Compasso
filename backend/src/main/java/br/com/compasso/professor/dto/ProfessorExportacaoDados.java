package br.com.compasso.professor.dto;

import java.time.Instant;
import java.util.UUID;

/** Projeção de exportação RF44: dados cadastrais do professor/conta, sem entidade JPA. */
public record ProfessorExportacaoDados(
        UUID id,
        UUID idUsuario,
        String nome,
        String razaoSocial,
        String cnpj,
        String emailContato,
        String telefoneContato,
        String instagramUrl,
        Instant criadoEm,
        Instant atualizadoEm) {
}
