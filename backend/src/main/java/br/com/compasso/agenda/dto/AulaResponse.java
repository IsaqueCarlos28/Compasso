package br.com.compasso.agenda.dto;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.UUID;

import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.agenda.entity.StatusAula;

/** Representação de aula conforme o schema {@code Aula} do contrato. */
public record AulaResponse(
        UUID id,
        UUID alunoId,
        UUID modalidadeId,
        OffsetDateTime inicioEm,
        OffsetDateTime fimEm,
        StatusAula status,
        String observacoes) {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");

    public static AulaResponse de(Aula aula) {
        return new AulaResponse(
                aula.getId(),
                aula.getAlunoId(),
                aula.getModalidadeId(),
                aula.getInicioEm() == null ? null : aula.getInicioEm().atZone(ZONA_CALENDARIO).toOffsetDateTime(),
                aula.getFimEm() == null ? null : aula.getFimEm().atZone(ZONA_CALENDARIO).toOffsetDateTime(),
                aula.getStatus(),
                aula.getObservacoes());
    }
}
