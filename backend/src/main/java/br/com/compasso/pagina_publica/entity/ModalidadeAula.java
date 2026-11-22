package br.com.compasso.pagina_publica.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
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

    protected ModalidadeAula() {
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
}
