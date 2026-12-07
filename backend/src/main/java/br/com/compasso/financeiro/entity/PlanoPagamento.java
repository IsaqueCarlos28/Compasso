package br.com.compasso.financeiro.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import br.com.compasso.shared.uuid.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Contratação aluno-modalidade (plano de pagamento), modelo V8. */
@Entity
@Table(name = "plano_pagamento")
public class PlanoPagamento {

    @Id
    @Column(name = "id_plano", nullable = false)
    private UUID id;

    @Column(name = "professor_id", nullable = false)
    private UUID professorId;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "modalidade_id", nullable = false)
    private UUID modalidadeId;

    @Column(name = "duracao_minutos", nullable = false)
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private Integer duracaoMinutos;

    @Convert(converter = PeriodicidadePlanoConverter.class)
    @Column(name = "frequencia_cobranca", nullable = false, length = 20)
    private PeriodicidadePlano frequenciaCobranca;

    @Column(name = "valor", nullable = false, precision = 10, scale = 2)
    private BigDecimal valor;

    @JdbcTypeCode(SqlTypes.SMALLINT)
    @Column(name = "dia_vencimento")
    private Integer diaVencimento;

    @JdbcTypeCode(SqlTypes.SMALLINT)
    @Column(name = "prazo_vencimento_dias")
    private Integer prazoVencimentoDias;

    @Column(name = "inicio_em", nullable = false)
    private LocalDate inicioEm;

    @Column(name = "encerrado_em")
    private LocalDate encerradoEm;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected PlanoPagamento() {
    }

    public PlanoPagamento(UUID professorId,
            UUID alunoId,
            UUID modalidadeId,
            Integer duracaoMinutos,
            PeriodicidadePlano frequenciaCobranca,
            BigDecimal valor,
            LocalDate inicioEm,
            Integer diaVencimento,
            Integer prazoVencimentoDias) {
        this.professorId = professorId;
        this.alunoId = alunoId;
        this.modalidadeId = modalidadeId;
        this.duracaoMinutos = duracaoMinutos;
        this.frequenciaCobranca = frequenciaCobranca;
        this.valor = valor;
        this.inicioEm = inicioEm;
        this.diaVencimento = diaVencimento;
        this.prazoVencimentoDias = prazoVencimentoDias;
    }

    public boolean isAtivo() {
        return encerradoEm == null;
    }

    public void encerrar(LocalDate encerradoEm) {
        this.encerradoEm = encerradoEm;
    }

    public void alterarConfiguracao(PeriodicidadePlano frequenciaCobranca,
            BigDecimal valor,
            LocalDate inicioEm,
            Integer diaVencimento,
            Integer prazoVencimentoDias,
            Integer duracaoMinutos) {
        this.frequenciaCobranca = frequenciaCobranca;
        this.valor = valor;
        this.inicioEm = inicioEm;
        this.diaVencimento = diaVencimento;
        this.prazoVencimentoDias = prazoVencimentoDias;
        this.duracaoMinutos = duracaoMinutos;
    }

    @PrePersist
    void aoPersistir() {
        Instant agora = Instant.now();
        if (id == null) {
            id = UuidV7.generate();
        }
        if (criadoEm == null) {
            criadoEm = agora;
        }
        atualizadoEm = agora;
    }

    @PreUpdate
    void aoAtualizar() {
        atualizadoEm = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getProfessorId() { return professorId; }
    public UUID getAlunoId() { return alunoId; }
    public UUID getModalidadeId() { return modalidadeId; }
    public Integer getDuracaoMinutos() { return duracaoMinutos; }
    public PeriodicidadePlano getFrequenciaCobranca() { return frequenciaCobranca; }
    /** Compatibilidade temporária para código legado. */
    public PeriodicidadePlano getPeriodicidade() { return frequenciaCobranca; }
    public BigDecimal getValor() { return valor; }
    public Integer getDiaVencimento() { return diaVencimento; }
    public Integer getPrazoVencimentoDias() { return prazoVencimentoDias; }
    public LocalDate getInicioEm() { return inicioEm; }
    public LocalDate getEncerradoEm() { return encerradoEm; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
