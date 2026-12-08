package br.com.compasso.aluno.dto;

import br.com.compasso.shared.jackson.StrictStringDeserializer;
import br.com.compasso.shared.normalization.EmailNormalizer;
import br.com.compasso.shared.normalization.TelefoneNormalizer;
import br.com.compasso.shared.normalization.TextoNormalizer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

import java.time.LocalDate;

/** Cadastro de aluno conforme RN15/RN16 e o schema {@code AlunoCreate}. */
public record AlunoCreateRequest(
        @JsonDeserialize(using = StrictStringDeserializer.class)
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 150, message = "O nome deve ter no máximo 150 caracteres.")
        String nome,

        @JsonDeserialize(using = StrictStringDeserializer.class)
        @NotBlank(message = "O telefone é obrigatório.")
        @Size(max = 30, message = "O telefone deve ter no máximo 30 caracteres.")
        String telefone,

        @NotNull(message = "A data de nascimento é obrigatória.")
        @PastOrPresent(message = "A data de nascimento não pode estar no futuro.")
        LocalDate dataNascimento,

        @Email(message = "Informe um endereço de e-mail válido.")
        @Size(max = 254, message = "O e-mail deve ter no máximo 254 caracteres.")
        String email,

        @JsonDeserialize(using = StrictStringDeserializer.class)
        String observacoes,

        @Valid
        ResponsavelLegalRequest responsavelLegal) {

    /**
     * Normaliza antes do Bean Validation. Observações permanecem intactas por
     * serem texto livre.
     */
    public AlunoCreateRequest {
        nome = TextoNormalizer.aparar(nome);
        telefone = TelefoneNormalizer.normalizar(telefone);
        email = EmailNormalizer.normalizar(email);
    }
}
