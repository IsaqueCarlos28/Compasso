package br.com.compasso.pagina_publica.entity;

import java.time.Instant;
import java.util.UUID;

import br.com.compasso.shared.uuid.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/** Evento anônimo de analytics da página pública. */
@Entity
@Table(name = "evento_analytics")
public class EventoAnalytics {

    @Id
    @Column(name = "id_evento", nullable = false)
    private UUID id;

    @Column(name = "professor_id", nullable = false)
    private UUID professorId;

    @Column(name = "perfil_id", nullable = false)
    private UUID perfilId;

    @Column(name = "tipo_evento", nullable = false, length = 30)
    private String tipoEvento;

    @Column(name = "data_hora", nullable = false)
    private Instant dataHora;

    protected EventoAnalytics() {
    }

    public EventoAnalytics(UUID professorId, UUID perfilId, String tipoEvento) {
        this.id = UuidV7.generate();
        this.professorId = professorId;
        this.perfilId = perfilId;
        this.tipoEvento = tipoEvento;
        this.dataHora = Instant.now();
    }

    @PrePersist
    void aoPersistir() {
        if (id == null) {
            id = UuidV7.generate();
        }
        if (dataHora == null) {
            dataHora = Instant.now();
        }
    }

    public UUID getId() {
        return id;
    }

    public UUID getProfessorId() {
        return professorId;
    }

    public UUID getPerfilId() {
        return perfilId;
    }

    public String getTipoEvento() {
        return tipoEvento;
    }

    public Instant getDataHora() {
        return dataHora;
    }
}