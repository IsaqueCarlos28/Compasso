package br.com.compasso.pagina_publica.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import br.com.compasso.shared.uuid.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/** Modalidade/serviço interno do catálogo do professor (modelo V8+). */
@Entity
@Table(name = "modalidade_aula")
public class ModalidadeAula {

    @Id
    @Column(name = "id_modalidade", nullable = false)
    private UUID id;

    @Column(name = "professor_id", nullable = false)
    private UUID professorId;

    @Column(name = "nome", nullable = false, length = 100)
    private String nome;

    @Column(name = "descricao")
    private String descricao;

    @Column(name = "valor_referencia")
    private BigDecimal valorReferencia;

    @Column(name = "duracao_minutos")
    private Short duracaoMinutos;

    @Column(name = "frequencia_cobranca_padrao", length = 20)
    private String frequenciaCobrancaPadrao;

    @Column(name = "ativa", nullable = false)
    private boolean ativa = true;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected ModalidadeAula() {
    }

    public ModalidadeAula(UUID professorId, String nome, String descricao, Integer duracaoMinutos,
            String frequenciaCobrancaPadrao, boolean ativa) {
        this(professorId, nome, descricao, null, duracaoMinutos, frequenciaCobrancaPadrao, ativa);
    }

    public ModalidadeAula(UUID professorId, String nome, String descricao, BigDecimal valorReferencia,
            Integer duracaoMinutos, String frequenciaCobrancaPadrao, boolean ativa) {
        this.id = UuidV7.generate();
        this.professorId = professorId;
        aplicar(nome, descricao, valorReferencia, duracaoMinutos, frequenciaCobrancaPadrao, ativa);
    }

    public void atualizar(String nome, String descricao, BigDecimal valorReferencia,
            Integer duracaoMinutos, String frequenciaCobrancaPadrao, Boolean ativa) {
        aplicar(nome, descricao, valorReferencia, duracaoMinutos, frequenciaCobrancaPadrao,
                ativa == null ? this.ativa : ativa);
    }

    public void desativar() {
        this.ativa = false;
    }

    private void aplicar(String nome, String descricao, BigDecimal valorReferencia,
            Integer duracaoMinutos, String frequenciaCobrancaPadrao, boolean ativa) {
        this.nome = nome;
        this.descricao = descricao;
        this.valorReferencia = valorReferencia;
        this.duracaoMinutos = duracaoMinutos == null ? null : duracaoMinutos.shortValue();
        this.frequenciaCobrancaPadrao = frequenciaCobrancaPadrao;
        this.ativa = ativa;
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
    public String getNome() { return nome; }
    public String getDescricao() { return descricao; }
    public BigDecimal getValorReferencia() { return valorReferencia; }
    public Integer getDuracaoMinutos() { return duracaoMinutos == null ? null : duracaoMinutos.intValue(); }
    public String getFrequenciaCobrancaPadrao() { return frequenciaCobrancaPadrao; }
    public boolean isAtiva() { return ativa; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
