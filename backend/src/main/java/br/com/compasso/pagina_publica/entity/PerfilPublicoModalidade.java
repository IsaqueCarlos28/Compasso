package br.com.compasso.pagina_publica.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

import br.com.compasso.shared.uuid.UuidV7;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/** Cópia independente de serviço publicada na página pública (V8). */
@Entity
@Table(name = "perfil_publico_modalidade")
public class PerfilPublicoModalidade {

    @Id
    @Column(name = "id_modalidade_publica", nullable = false)
    private UUID id;

    @Column(name = "perfil_id", nullable = false)
    private UUID perfilId;

    @Column(name = "nome", nullable = false, length = 100)
    private String nome;

    @Column(name = "descricao")
    private String descricao;

    @Column(name = "valor_referencia", precision = 10, scale = 2)
    private BigDecimal valorReferencia;

    @Column(name = "duracao_minutos")
    private Short duracaoMinutos;

    @Column(name = "publicada", nullable = false)
    private boolean publicada;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "perfil_publico_modalidade_formato", joinColumns = @JoinColumn(name = "modalidade_publica_id"))
    @Column(name = "formato_publico", nullable = false, length = 20)
    private Set<String> formatosPublicos = new HashSet<>();

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected PerfilPublicoModalidade() {
    }

    public PerfilPublicoModalidade(UUID perfilId, String nome, String descricao, BigDecimal valorReferencia,
            Integer duracaoMinutos, boolean publicada, Set<String> formatosPublicos) {
        this.id = UuidV7.generate();
        this.perfilId = perfilId;
        aplicar(nome, descricao, valorReferencia, duracaoMinutos, publicada, formatosPublicos);
    }

    @PrePersist
    void aoPersistir() {
        Instant agora = Instant.now();
        if (id == null) id = UuidV7.generate();
        if (criadoEm == null) criadoEm = agora;
        atualizadoEm = agora;
    }

    @PreUpdate
    void aoAtualizar() {
        atualizadoEm = Instant.now();
    }

    public void atualizar(String nome, String descricao, BigDecimal valorReferencia,
            Integer duracaoMinutos, boolean publicada, Set<String> formatosPublicos) {
        aplicar(nome, descricao, valorReferencia, duracaoMinutos, publicada, formatosPublicos);
    }

    private void aplicar(String nome, String descricao, BigDecimal valorReferencia,
            Integer duracaoMinutos, boolean publicada, Set<String> formatosPublicos) {
        this.nome = nome;
        this.descricao = descricao;
        this.valorReferencia = valorReferencia;
        this.duracaoMinutos = duracaoMinutos == null ? null : duracaoMinutos.shortValue();
        this.publicada = publicada;
        this.formatosPublicos.clear();
        if (formatosPublicos != null) this.formatosPublicos.addAll(formatosPublicos);
    }

    public UUID getId() { return id; }
    public UUID getPerfilId() { return perfilId; }
    public String getNome() { return nome; }
    public String getDescricao() { return descricao; }
    public BigDecimal getValorReferencia() { return valorReferencia; }
    public Integer getDuracaoMinutos() { return duracaoMinutos == null ? null : duracaoMinutos.intValue(); }
    public boolean isPublicada() { return publicada; }
    public Set<String> getFormatosPublicos() { return formatosPublicos; }
}
