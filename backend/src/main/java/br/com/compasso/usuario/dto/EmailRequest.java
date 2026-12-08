package br.com.compasso.usuario.dto;

import br.com.compasso.shared.normalization.EmailNormalizer;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmailRequest(
        @NotBlank(message = "O e-mail é obrigatório.")
        @Email(message = "Informe um endereço de e-mail válido.")
        @Size(max = 254, message = "O e-mail deve ter no máximo 254 caracteres.")
        String email) {

    /** Normaliza o e-mail antes do Bean Validation. */
    public EmailRequest {
        email = EmailNormalizer.normalizar(email);
    }
}
