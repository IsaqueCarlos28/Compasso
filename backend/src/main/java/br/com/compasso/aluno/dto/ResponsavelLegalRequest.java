package br.com.compasso.aluno.dto;

import br.com.compasso.shared.jackson.StrictStringDeserializer;
import br.com.compasso.shared.normalization.TextoNormalizer;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Responsável legal exigido para alunos menores de 18 anos (RN16). */
public record ResponsavelLegalRequest(
        @JsonDeserialize(using = StrictStringDeserializer.class)
        @NotBlank(message = "O nome do responsável legal é obrigatório.")
        @Size(max = 150, message = "O nome do responsável legal deve ter no máximo 150 caracteres.")
        String nome,

        @JsonDeserialize(using = StrictStringDeserializer.class)
        @NotBlank(message = "O contato do responsável legal é obrigatório.")
        @Size(max = 30, message = "O contato do responsável legal deve ter no máximo 30 caracteres.")
        String contato) {

    /**
     * O nome é aparado; o contato é livre (telefone, WhatsApp ou outra
     * informação) e não recebe máscara nem limpeza.
     */
    public ResponsavelLegalRequest {
        nome = TextoNormalizer.aparar(nome);
    }
}
