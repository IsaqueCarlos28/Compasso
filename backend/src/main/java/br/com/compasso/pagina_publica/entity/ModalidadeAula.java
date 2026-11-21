package br.com.compasso.pagina_publica.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Mapeamento mínimo de {@code MODALIDADE_AULA} para validação de propriedade
 * pela Agenda. O módulo {@code pagina_publica} é o proprietário da tabela; os
 * demais campos serão mapeados quando a publicação da página for implementada.
 */
@Entity
@Table(name = "modalidade_aula")
public class ModalidadeAula {

    @Id
    @Column(name = "id_modalidade", nullable = false)
    private UUID id;

    @Column(name = "professor_id", nullable = false)
    private UUID professorId;

    protected ModalidadeAula() {
    }

    public UUID getId() {
        return id;
    }

    public UUID getProfessorId() {
        return professorId;
    }
}
