package br.com.compasso.financeiro.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.financeiro.entity.Cobranca;

import jakarta.persistence.LockModeType;

public interface CobrancaRepository extends JpaRepository<Cobranca, UUID>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<Cobranca> {

    boolean existsByPlanoId(UUID planoId);

    boolean existsByPlanoIdAndPeriodoInicio(UUID planoId, LocalDate periodoInicio);

    /** Inícios de período das cobranças do plano dentro da faixa, para a previsão em uma única consulta. */
    @Query("""
            select c.periodoInicio from Cobranca c
            where c.planoId = :planoId
              and c.periodoInicio between :inicio and :fim
            """)
    List<LocalDate> findPeriodosInicioByPlanoIdAndPeriodoInicioBetween(@Param("planoId") UUID planoId,
            @Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);

    @Query("""
            select (count(c) > 0) from Cobranca c
            join PlanoPagamento p on p.id = c.planoId and p.professorId = c.professorId and p.alunoId = c.alunoId
            where c.professorId = :professorId
              and c.alunoId = :alunoId
              and p.modalidadeId = :modalidadeId
              and c.aulaId is null
              and c.periodoInicio <= :inicioEm
              and c.periodoFim >= :inicioEm
            """)
    boolean existsMensalCobradaNoPeriodo(@Param("professorId") UUID professorId,
            @Param("alunoId") UUID alunoId,
            @Param("modalidadeId") UUID modalidadeId,
            @Param("inicioEm") LocalDate inicioEm);

    boolean existsByAulaId(UUID aulaId);

    Optional<Cobranca> findByIdAndProfessorId(UUID id, UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Cobranca c where c.id = :id and c.professorId = :professorId")
    Optional<Cobranca> findByIdAndProfessorIdForUpdate(@Param("id") UUID id, @Param("professorId") UUID professorId);

    @Query("""
            select c from Cobranca c
            where c.aulaId = :aulaId
              and c.professorId = :professorId
              and c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PENDENTE
            """)
    Optional<Cobranca> findPendenteByAulaIdAndProfessorId(@Param("aulaId") UUID aulaId,
            @Param("professorId") UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select c from Cobranca c
            where c.aulaId = :aulaId
              and c.professorId = :professorId
              and c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PENDENTE
            """)
    Optional<Cobranca> findPendenteByAulaIdAndProfessorIdForUpdate(@Param("aulaId") UUID aulaId,
            @Param("professorId") UUID professorId);

    @Query("""
            select c from Cobranca c
            where c.aulaId = :aulaId
              and c.professorId = :professorId
              and c.status in (
                  br.com.compasso.financeiro.entity.CobrancaStatus.PENDENTE,
                  br.com.compasso.financeiro.entity.CobrancaStatus.PAGO
              )
            """)
    Optional<Cobranca> findAtivaByAulaIdAndProfessorId(@Param("aulaId") UUID aulaId,
            @Param("professorId") UUID professorId);

    @Query("""
            select c from Cobranca c
            where c.professorId = :professorId
              and c.aulaId in :aulaIds
              and c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PENDENTE
            order by c.id asc
            """)
    List<Cobranca> findPendentesByAulaIds(@Param("professorId") UUID professorId,
            @Param("aulaIds") List<UUID> aulaIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select c from Cobranca c
            where c.professorId = :professorId
              and c.aulaId in :aulaIds
              and c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PENDENTE
            order by c.id asc
            """)
    List<Cobranca> findPendentesByAulaIdsForUpdate(@Param("professorId") UUID professorId,
            @Param("aulaIds") List<UUID> aulaIds);

    @Query("""
            select c from Cobranca c
            where c.professorId = :professorId
              and c.aulaId in :aulaIds
              and c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PAGO
            order by c.id asc
            """)
    List<Cobranca> findPagasByAulaIds(@Param("professorId") UUID professorId,
            @Param("aulaIds") List<UUID> aulaIds);

    List<Cobranca> findByProfessorId(UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Cobranca c where c.professorId = :professorId")
    List<Cobranca> findByProfessorIdForUpdate(@Param("professorId") UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select c from Cobranca c
            where c.professorId = :professorId
              and c.alunoId = :alunoId
            order by c.id asc
            """)
    List<Cobranca> findByProfessorIdAndAlunoIdForUpdate(@Param("professorId") UUID professorId,
            @Param("alunoId") UUID alunoId);

    long countByProfessorIdAndAlunoId(UUID professorId, UUID alunoId);

    @Query(value = "SELECT c FROM Cobranca c WHERE c.professorId = :professorId AND c.status = :status")
    List<Cobranca> findByProfessorIdAndStatus(@Param("professorId") UUID professorId, @Param("status") String status);

    @Query("SELECT c FROM Cobranca c WHERE c.professorId = :professorId AND c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PAGO AND c.dataPagamento >= :inicioMes AND c.dataPagamento <= :fimMes")
    List<Cobranca> buscarPagasPorMes(@Param("professorId") UUID professorId, @Param("inicioMes") LocalDate inicioMes, @Param("fimMes") LocalDate fimMes);

    /** Exportação RF44: todas as cobranças do professor, qualquer status, ordem determinística. */
    @Query("""
            select new br.com.compasso.financeiro.dto.CobrancaExportacaoDados(
                c.id, c.professorId, c.alunoId, c.planoId, c.aulaId, c.valor,
                c.vencimentoEm, c.periodoInicio, c.periodoFim, c.dataPagamento,
                c.status, c.formaPagamento, c.descricao, c.criadoEm, c.atualizadoEm)
            from Cobranca c
            where c.professorId = :professorId
            order by c.id asc
            """)
    List<br.com.compasso.financeiro.dto.CobrancaExportacaoDados> listarDadosExportacaoPorProfessorId(
            @Param("professorId") UUID professorId);

    @Query(value = """
            select m.nome
            from pagamento c
            join plano_pagamento p on p.id_plano = c.plano_id
            join modalidade_aula m on m.id_modalidade = p.modalidade_id
            where c.id_pagamento = :cobrancaId
            """, nativeQuery = true)
    Optional<String> findModalidadeNomeByCobrancaId(@Param("cobrancaId") UUID cobrancaId);

    /**
     * Insere cobrança mensal de forma atômica e idempotente. Conflito de unicidade
     * (plano/período mensal) não aborta a transação.
     *
     * @return 1 se inseriu, 0 se já existia
     */
    @Modifying
    @Query(value = """
            INSERT INTO pagamento (
                id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor,
                vencimento_em, periodo_inicio, periodo_fim, data_pagamento, status,
                forma_pagamento, descricao, criado_em, atualizado_em
            ) VALUES (
                :id, :professorId, :alunoId, :planoId, NULL, :valor,
                :vencimentoEm, :periodoInicio, :periodoFim, NULL, :status,
                NULL, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
            )
            ON CONFLICT (plano_id, periodo_inicio) WHERE aula_id IS NULL DO NOTHING
            """, nativeQuery = true)
    int inserirMensalSeNaoExistir(@Param("id") UUID id,
            @Param("professorId") UUID professorId,
            @Param("alunoId") UUID alunoId,
            @Param("planoId") UUID planoId,
            @Param("valor") BigDecimal valor,
            @Param("vencimentoEm") LocalDate vencimentoEm,
            @Param("periodoInicio") LocalDate periodoInicio,
            @Param("periodoFim") LocalDate periodoFim,
            @Param("status") String status);

    /**
     * Insere cobrança por aula de forma atômica e idempotente. Conflito de unicidade
     * para a mesma aula ativa não aborta a transação.
     *
     * @return 1 se inseriu, 0 se já existia cobrança ativa para a aula
     */
    @Modifying
    @Query(value = """
            INSERT INTO pagamento (
                id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor,
                vencimento_em, periodo_inicio, periodo_fim, data_pagamento, status,
                forma_pagamento, descricao, criado_em, atualizado_em
            ) VALUES (
                :id, :professorId, :alunoId, :planoId, :aulaId, :valor,
                :vencimentoEm, :periodoInicio, :periodoFim, NULL, :status,
                NULL, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
            )
            ON CONFLICT (aula_id) WHERE aula_id IS NOT NULL AND status IN ('pendente', 'pago') DO NOTHING
            """, nativeQuery = true)
    int inserirPorAulaSeNaoExistir(@Param("id") UUID id,
            @Param("professorId") UUID professorId,
            @Param("alunoId") UUID alunoId,
            @Param("planoId") UUID planoId,
            @Param("aulaId") UUID aulaId,
            @Param("valor") BigDecimal valor,
            @Param("vencimentoEm") LocalDate vencimentoEm,
            @Param("periodoInicio") LocalDate periodoInicio,
            @Param("periodoFim") LocalDate periodoFim,
            @Param("status") String status);

    @Query("""
            select sum(c.valor) from Cobranca c
            where c.professorId = :professorId
              and c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PAGO
              and c.dataPagamento >= :inicioMes and c.dataPagamento <= :fimMes
            """)
    BigDecimal somarRecebidoPorMes(@Param("professorId") UUID professorId,
            @Param("inicioMes") LocalDate inicioMes,
            @Param("fimMes") LocalDate fimMes);

    @Query(value = """
            SELECT
                COALESCE(SUM(CASE WHEN status = 'pago' THEN 1 ELSE 0 END), 0) AS pagoQuantidade,
                COALESCE(SUM(CASE WHEN status = 'pago' THEN valor ELSE 0 END), 0) AS pagoValorTotal,
                COALESCE(SUM(CASE WHEN status = 'pendente' AND vencimento_em >= :hoje THEN 1 ELSE 0 END), 0) AS pendenteQuantidade,
                COALESCE(SUM(CASE WHEN status = 'pendente' AND vencimento_em >= :hoje THEN valor ELSE 0 END), 0) AS pendenteValorTotal,
                COALESCE(SUM(CASE WHEN status = 'pendente' AND vencimento_em < :hoje THEN 1 ELSE 0 END), 0) AS emAtrasoQuantidade,
                COALESCE(SUM(CASE WHEN status = 'pendente' AND vencimento_em < :hoje THEN valor ELSE 0 END), 0) AS emAtrasoValorTotal
            FROM pagamento
            WHERE professor_id = :professorId
              AND vencimento_em >= :inicioMes
              AND vencimento_em <= :fimMes
              AND status <> 'cancelado'
            """, nativeQuery = true)
    ResumoDistribuicaoVencimentoProjection resumirDistribuicaoVencimentoPorMes(
            @Param("professorId") UUID professorId,
            @Param("inicioMes") LocalDate inicioMes,
            @Param("fimMes") LocalDate fimMes,
            @Param("hoje") LocalDate hoje);

    @Query("""
            select count(c) from Cobranca c
            where c.professorId = :professorId
              and c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PENDENTE
              and c.vencimentoEm < :hoje
            """)
    long contarEmAtrasoAtuais(@Param("professorId") UUID professorId, @Param("hoje") LocalDate hoje);

    interface ResumoDistribuicaoVencimentoProjection {
        long getPagoQuantidade();
        BigDecimal getPagoValorTotal();
        long getPendenteQuantidade();
        BigDecimal getPendenteValorTotal();
        long getEmAtrasoQuantidade();
        BigDecimal getEmAtrasoValorTotal();
    }
}