package br.com.compasso.agenda.dto;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.UUID;

import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.agenda.entity.StatusAula;

/**
 * Representação de aula conforme o schema {@code Aula} do contrato.
 *
 * <p>{@code planoId} é o vínculo imutável com a contratação. {@code modalidadeNome}
 * é derivado da modalidade da contratação no momento da consulta (não é snapshot
 * histórico): acompanha renomeações do catálogo, como já ocorre em cobranças, e
 * permanece disponível após a desativação da modalidade ou anonimização do aluno.</p>
 */
public record AulaResponse(
        UUID id,
        UUID alunoId,
        UUID planoId,
        UUID modalidadeId,
        String modalidadeNome,
        OffsetDateTime inicioEm,
        OffsetDateTime fimEm,
        StatusAula status,
        String observacoes) {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");

    public static AulaResponse de(Aula aula, String modalidadeNome) {
        return new AulaResponse(
                aula.getId(),
                aula.getAlunoId(),
                aula.getPlanoId(),
                aula.getModalidadeId(),
                modalidadeNome,
                aula.getInicioEm() == null ? null : aula.getInicioEm().atZone(ZONA_CALENDARIO).toOffsetDateTime(),
                aula.getFimEm() == null ? null : aula.getFimEm().atZone(ZONA_CALENDARIO).toOffsetDateTime(),
                aula.getStatus(),
                aula.getObservacoes());
    }
}
