package br.com.compasso.pagina_publica.entity;

import java.time.Instant;
import java.util.UUID;

import br.com.compasso.shared.uuid.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/** Perfil público do professor, criado automaticamente no cadastro. */
@Entity
@Table(name = "perfil_publico")
public class PerfilPublico {

    @Id
    @Column(name = "id_perfil", nullable = false)
    private UUID id;

    @Column(name = "professor_id", nullable = false)
    private UUID professorId;

    @Column(name = "slug", nullable = false, length = 120)
    private String slug;

    @Column(name = "titulo", length = 150)
    private String titulo;

    @Column(name = "apresentacao")
    private String apresentacao;

    /**
     * URL pública da foto de perfil.
     *
     * TODO(storage): quando o upload real for habilitado, persistir aqui apenas a URL
     * retornada pelo provedor de storage. Nunca armazenar binário, chaves ou credenciais
     * nesta tabela; a integração com o bucket deve ser configurada por variáveis de ambiente.
     */
    @Column(name = "foto_url", length = 1000)
    private String fotoUrl;

    @Column(name = "whatsapp_numero", length = 20)
    private String whatsappNumero;

    @Column(name = "whatsapp_mensagem", length = 500)
    private String whatsappMensagem;

    @Column(name = "mostrar_valores", nullable = false)
    private boolean mostrarValores;

    @Column(name = "publicado", nullable = false)
    private boolean publicado;

    @Column(name = "publicado_em")
    private Instant publicadoEm;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected PerfilPublico() {
    }

    public PerfilPublico(UUID professorId, String slug) {
        this.id = UuidV7.generate();
        this.professorId = professorId;
        this.slug = slug;
        this.mostrarValores = false;
        this.publicado = false;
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

    public UUID getId() {
        return id;
    }

    public UUID getProfessorId() {
        return professorId;
    }

    public String getSlug() {
        return slug;
    }

    public String getTitulo() {
        return titulo;
    }

    public String getApresentacao() {
        return apresentacao;
    }

    public String getFotoUrl() {
        return fotoUrl;
    }

    public String getWhatsappNumero() {
        return whatsappNumero;
    }

    public String getWhatsappMensagem() {
        return whatsappMensagem;
    }

    public boolean isMostrarValores() {
        return mostrarValores;
    }

    public boolean isPublicado() {
        return publicado;
    }

    public Instant getPublicadoEm() {
        return publicadoEm;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }

    /** Aplica o snapshot aprovado da publicação. */
    public void publicar(String slug, String titulo, String apresentacao, String fotoUrl,
            String whatsappNumero, String whatsappMensagem, boolean mostrarValores, Instant publicadoEm) {
        this.slug = slug;
        this.titulo = titulo;
        this.apresentacao = apresentacao;
        this.fotoUrl = fotoUrl;
        this.whatsappNumero = whatsappNumero;
        this.whatsappMensagem = whatsappMensagem;
        this.mostrarValores = mostrarValores;
        this.publicado = true;
        this.publicadoEm = publicadoEm;
    }
}
