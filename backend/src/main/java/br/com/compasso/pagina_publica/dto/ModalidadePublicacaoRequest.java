package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Item do snapshot de modalidades na publicação do perfil público. */
public record ModalidadePublicacaoRequest(
        UUID id,

        @NotBlank(message = "O nome da modalidade é obrigatório.")
        @Size(max = 100, message = "O nome da modalidade deve ter no máximo 100 caracteres.")
        String nome,

        @NotNull(message = "O formato da modalidade é obrigatório.")
        String formato,

        String descricao,

        @DecimalMin(value = "0", inclusive = true, message = "O valor da modalidade não pode ser negativo.")
        BigDecimal valor,

        @Min(value = 1, message = "A duração da modalidade deve ser maior que zero.")
        Integer duracaoMinutos,

        @NotNull(message = "O estado de publicação da modalidade é obrigatório.")
        Boolean publicada) {
}
