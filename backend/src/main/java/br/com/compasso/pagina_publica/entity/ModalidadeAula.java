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

/** Modalidade de aula cadastrada pelo professor. */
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

    @Column(name = "formato", nullable = false, length = 30)
    private String formato;

    @Column(name = "descricao")
    private String descricao;

    @Column(name = "valor", precision = 10, scale = 2)
    private BigDecimal valor;

    @Column(name = "valor_atualizado_em")
    private Instant valorAtualizadoEm;

    @Column(name = "duracao_minutos")
    private Short duracaoMinutos;

    @Column(name = "publicada", nullable = false)
    private boolean publicada;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected ModalidadeAula() {
    }

    public ModalidadeAula(UUID professorId, String nome, String formato, String descricao, BigDecimal valor,
            Instant valorAtualizadoEm, Integer duracaoMinutos, boolean publicada) {
        this.id = UuidV7.generate();
        this.professorId = professorId;
        aplicar(nome, formato, descricao, valor, valorAtualizadoEm, duracaoMinutos, publicada);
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

    /** Atualiza os campos editáveis pelo snapshot de publicação. */
    public void atualizar(String nome, String formato, String descricao, BigDecimal valor,
            Instant valorAtualizadoEm, Integer duracaoMinutos, boolean publicada) {
        aplicar(nome, formato, descricao, valor, valorAtualizadoEm, duracaoMinutos, publicada);
    }

    public void despublicar() {
        this.publicada = false;
    }

    private void aplicar(String nome, String formato, String descricao, BigDecimal valor,
            Instant valorAtualizadoEm, Integer duracaoMinutos, boolean publicada) {
        this.nome = nome;
        this.formato = formato;
        this.descricao = descricao;
        this.valor = valor;
        this.valorAtualizadoEm = valorAtualizadoEm;
        this.duracaoMinutos = duracaoMinutos == null ? null : duracaoMinutos.shortValue();
        this.publicada = publicada;
    }

    public UUID getId() {
        return id;
    }

    public UUID getProfessorId() {
        return professorId;
    }

    public String getNome() {
        return nome;
    }

    public String getFormato() {
        return formato;
    }

    public String getDescricao() {
        return descricao;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public Instant getValorAtualizadoEm() {
        return valorAtualizadoEm;
    }

    public Integer getDuracaoMinutos() {
        return duracaoMinutos == null ? null : duracaoMinutos.intValue();
    }

    public boolean isPublicada() {
        return publicada;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
}
