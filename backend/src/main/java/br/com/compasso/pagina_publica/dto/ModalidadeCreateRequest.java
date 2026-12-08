package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;

import br.com.compasso.shared.jackson.StrictStringDeserializer;
import br.com.compasso.shared.normalization.TextoNormalizer;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

public record ModalidadeCreateRequest(
        @JsonDeserialize(using = StrictStringDeserializer.class)
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres.")
        String nome,
        @JsonDeserialize(using = StrictStringDeserializer.class)
        @Size(max = 500, message = "A descrição deve ter no máximo 500 caracteres.")
        String descricao,
        @DecimalMin(value = "0.0", inclusive = true, message = "O valor não pode ser negativo.")
        BigDecimal valorReferencia,
        String frequenciaCobrancaPadrao,
        @Min(value = 1, message = "A duração deve ser maior que zero.")
        @Max(value = 32767, message = "A duração deve ser no máximo 32767 minutos.")
        Integer duracaoMinutos) {

    /** Apara nome e descrição antes do Bean Validation. */
    public ModalidadeCreateRequest {
        nome = TextoNormalizer.aparar(nome);
        descricao = TextoNormalizer.aparar(descricao);
    }
}
