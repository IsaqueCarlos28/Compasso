package br.com.compasso.aluno.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import br.com.compasso.aluno.dto.PendenciasResumoResponse;
import br.com.compasso.aluno.dto.PlanoResumoResponse;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;

@Repository
public class AlunoListagemResumoRepository {

    private final EntityManager entityManager;

    public AlunoListagemResumoRepository(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    public Map<UUID, List<PlanoResumoResponse>> buscarPlanosResumo(UUID professorId, List<UUID> alunoIds) {
        Map<UUID, List<PlanoResumoResponse>> resultado = new HashMap<>();
        if (alunoIds == null || alunoIds.isEmpty()) return resultado;

        Query query = entityManager.createNativeQuery("""
                SELECT p.id_plano,
                       p.aluno_id,
                       p.modalidade_id,
                       m.nome AS modalidade_nome,
                       p.frequencia_cobranca,
                       p.valor,
                       CASE WHEN p.encerrado_em IS NULL THEN 'ATIVO' ELSE 'ENCERRADO' END AS status,
                       p.encerrado_em
                  FROM plano_pagamento p
                  JOIN modalidade_aula m
                    ON m.id_modalidade = p.modalidade_id
                   AND m.professor_id = p.professor_id
                 WHERE p.professor_id = :professorId
                   AND p.aluno_id IN (:alunoIds)
                 ORDER BY p.aluno_id ASC,
                          CASE WHEN p.encerrado_em IS NULL THEN 0 ELSE 1 END ASC,
                          CASE WHEN p.encerrado_em IS NULL THEN m.nome END ASC NULLS LAST,
                          p.encerrado_em DESC NULLS LAST,
                          m.nome ASC,
                          p.id_plano ASC
                """);
        query.setParameter("professorId", professorId);
        query.setParameter("alunoIds", alunoIds);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = query.getResultList();
        for (Object[] row : rows) {
            UUID alunoId = (UUID) row[1];
            resultado.computeIfAbsent(alunoId, k -> new ArrayList<>()).add(new PlanoResumoResponse(
                    (UUID) row[0],
                    (UUID) row[2],
                    (String) row[3],
                    (String) row[4],
                    toBigDecimal(row[5]),
                    (String) row[6],
                    toLocalDate(row[7])));
        }
        return resultado;
    }

    public Map<UUID, PendenciasResumoResponse> buscarPendenciasResumo(UUID professorId, List<UUID> alunoIds, LocalDate hoje) {
        Map<UUID, PendenciasResumoResponse> resultado = new HashMap<>();
        if (alunoIds == null || alunoIds.isEmpty()) return resultado;

        Query query = entityManager.createNativeQuery("""
                SELECT c.aluno_id,
                       COALESCE(SUM(CASE WHEN c.status = 'pendente' AND c.vencimento_em < :hoje THEN 1 ELSE 0 END), 0) AS qtd_em_atraso,
                       COALESCE(SUM(CASE WHEN c.status = 'pendente' AND c.vencimento_em >= :hoje THEN 1 ELSE 0 END), 0) AS qtd_pendentes
                  FROM pagamento c
                 WHERE c.professor_id = :professorId
                   AND c.aluno_id IN (:alunoIds)
                   AND c.status = 'pendente'
                 GROUP BY c.aluno_id
                """);
        query.setParameter("professorId", professorId);
        query.setParameter("alunoIds", alunoIds);
        query.setParameter("hoje", hoje);

        @SuppressWarnings("unchecked")
        List<Object[]> rows = query.getResultList();
        for (Object[] row : rows) {
            UUID alunoId = (UUID) row[0];
            long qtdEmAtraso = ((Number) row[1]).longValue();
            long qtdPendentes = ((Number) row[2]).longValue();
            resultado.put(alunoId, new PendenciasResumoResponse(qtdEmAtraso, qtdPendentes));
        }
        return resultado;
    }

    private static BigDecimal toBigDecimal(Object value) {
        if (value == null) return null;
        if (value instanceof BigDecimal bd) return bd;
        if (value instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return new BigDecimal(value.toString());
    }

    private static LocalDate toLocalDate(Object value) {
        if (value == null) return null;
        if (value instanceof LocalDate d) return d;
        if (value instanceof java.sql.Date d) return d.toLocalDate();
        return LocalDate.parse(value.toString());
    }
}
