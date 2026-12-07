package br.com.compasso.agenda.entity;

import java.time.Instant;
import java.util.UUID;

import br.com.compasso.shared.uuid.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/**
 * Aula individual da agenda. No modelo V8, toda aula pertence a uma contratação (plano)
 * e mantém coerência com aluno/professor/modalidade via FK composta.
 */
@Entity
@Table(name = "aula")
public class Aula {

    @Id
    @Column(name = "id_aula", nullable = false)
    private UUID id;

    @Column(name = "professor_id", nullable = false)
    private UUID professorId;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "modalidade_id", nullable = false)
    private UUID modalidadeId;

    @Column(name = "plano_id", nullable = false)
    private UUID planoId;

    @Column(name = "inicio_em", nullable = false)
    private Instant inicioEm;

    @Column(name = "fim_em", nullable = false)
    private Instant fimEm;

    @Convert(converter = StatusAulaConverter.class)
    @Column(name = "status", nullable = false, length = 20)
    private StatusAula status;

    @Column(name = "observacoes", columnDefinition = "text")
    private String observacoes;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected Aula() {
    }

    public Aula(UUID professorId,
            UUID alunoId,
            UUID modalidadeId,
            UUID planoId,
            Instant inicioEm,
            Instant fimEm,
            String observacoes) {
        this.id = UuidV7.generate();
        this.professorId = professorId;
        this.alunoId = alunoId;
        this.modalidadeId = modalidadeId;
        this.planoId = planoId;
        this.inicioEm = inicioEm;
        this.fimEm = fimEm;
        this.status = StatusAula.AGENDADA;
        this.observacoes = observacoes;
    }

    /** Altera dados editáveis. O vínculo de contratação/modalidade é imutável após criação. */
    public void atualizarDados(Instant inicioEm, Instant fimEm, String observacoes) {
        this.inicioEm = inicioEm;
        this.fimEm = fimEm;
        this.observacoes = observacoes;
    }

    /** Compatibilidade temporária: ignora modalidadeId (imutável no V8). */
    public void atualizarDados(UUID modalidadeId, Instant inicioEm, Instant fimEm, String observacoes) {
        atualizarDados(inicioEm, fimEm, observacoes);
    }

    /** Remarcação move a mesma aula, preservando o identificador. */
    public void remarcar(Instant inicioEm, Instant fimEm) {
        this.inicioEm = inicioEm;
        this.fimEm = fimEm;
    }

    /** Registra dada/falta. O cancelamento possui operação própria. */
    public void registrarStatus(StatusAula status) {
        this.status = status;
    }

    /** Cancelamento definitivo; a trigger do banco impede reabertura. */
    public void cancelar() {
        this.status = StatusAula.CANCELADA;
    }

    /** Remove observações textuais durante a anonimização do aluno (RF40). */
    public void limparObservacoes() {
        this.observacoes = null;
    }

    public boolean isCancelada() {
        return status == StatusAula.CANCELADA;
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
    public UUID getPlanoId() { return planoId; }
    public Instant getInicioEm() { return inicioEm; }
    public Instant getFimEm() { return fimEm; }
    public StatusAula getStatus() { return status; }
    public String getObservacoes() { return observacoes; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
