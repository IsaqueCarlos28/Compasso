package br.com.compasso.agenda.dto;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonSetter;

import br.com.compasso.shared.jackson.StrictStringDeserializer;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Documento JSON Merge Patch (RFC 7396) de aula.
 *
 * <p>Propriedade ausente preserva o valor atual. {@code modalidadeId},
 * {@code inicioEm} e {@code fimEm} não admitem {@code null}; {@code observacoes}
 * pode ser limpa com {@code null}.</p>
 */
public class AulaPatchRequest {

    private UUID modalidadeId;
    private OffsetDateTime inicioEm;
    private OffsetDateTime fimEm;
    @JsonDeserialize(using = StrictStringDeserializer.class)
    private String observacoes;

    private final Set<String> camposPresentes = new HashSet<>();

    public boolean possui(String campo) {
        return camposPresentes.contains(campo);
    }

    @JsonSetter("modalidadeId")
    public void setModalidadeId(UUID modalidadeId) {
        this.modalidadeId = modalidadeId;
        camposPresentes.add("modalidadeId");
    }

    @JsonSetter("inicioEm")
    public void setInicioEm(OffsetDateTime inicioEm) {
        this.inicioEm = inicioEm;
        camposPresentes.add("inicioEm");
    }

    @JsonSetter("fimEm")
    public void setFimEm(OffsetDateTime fimEm) {
        this.fimEm = fimEm;
        camposPresentes.add("fimEm");
    }

    @JsonSetter("observacoes")
    public void setObservacoes(String observacoes) {
        this.observacoes = observacoes;
        camposPresentes.add("observacoes");
    }

    public UUID getModalidadeId() {
        return modalidadeId;
    }

    public OffsetDateTime getInicioEm() {
        return inicioEm;
    }

    public OffsetDateTime getFimEm() {
        return fimEm;
    }

    public String getObservacoes() {
        return observacoes;
    }
}
