package br.com.compasso.professor.dto;

import java.util.HashSet;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonSetter;

import br.com.compasso.shared.jackson.StrictStringDeserializer;
import br.com.compasso.shared.normalization.TextoNormalizer;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Documento JSON Merge Patch de Professor.
 *
 * <p>O conjunto de campos presentes distingue propriedade omitida de
 * propriedade enviada como null. Neste contrato, nome e razaoSocial não
 * aceitam null; campos omitidos preservam seus valores.</p>
 */
public class ProfessorPatchRequest {

    @JsonDeserialize(using = StrictStringDeserializer.class)
    @Size(max = 150, message = "O nome deve ter no máximo 150 caracteres.")
    private String nome;

    @JsonDeserialize(using = StrictStringDeserializer.class)
    @Size(max = 200, message = "A razão social deve ter no máximo 200 caracteres.")
    private String razaoSocial;

    private final Set<String> camposPresentes = new HashSet<>();

    @JsonSetter("nome")
    public void setNome(String nome) {
        this.nome = TextoNormalizer.aparar(nome);
        camposPresentes.add("nome");
    }

    @JsonSetter("razaoSocial")
    public void setRazaoSocial(String razaoSocial) {
        this.razaoSocial = TextoNormalizer.aparar(razaoSocial);
        camposPresentes.add("razaoSocial");
    }

    public boolean possui(String campo) {
        return camposPresentes.contains(campo);
    }

    public String getNome() {
        return nome;
    }

    public String getRazaoSocial() {
        return razaoSocial;
    }
}
