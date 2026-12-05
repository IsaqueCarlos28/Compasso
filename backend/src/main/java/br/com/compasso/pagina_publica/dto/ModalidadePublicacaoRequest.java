package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Item do snapshot de modalidades na publica??o do perfil p?blico (c?pia independente). */
@JsonDeserialize(using = ModalidadePublicacaoRequestDeserializer.class)
public record ModalidadePublicacaoRequest(
        UUID id,

        @NotBlank(message = "O nome da modalidade ? obrigat?rio.")
        @Size(max = 100, message = "O nome da modalidade deve ter no m?ximo 100 caracteres.")
        String nome,

        @Size(max = 500, message = "A descri??o deve ter no m?ximo 500 caracteres.")
        String descricao,

        @DecimalMin(value = "0", inclusive = true, message = "O valor da modalidade n?o pode ser negativo.")
        @Digits(integer = 8, fraction = 2, message = "O valor da modalidade deve ter no m?ximo 8 d?gitos inteiros e 2 casas decimais.")
        BigDecimal valorReferencia,

        @NotNull(message = "Os formatos p?blicos s?o obrigat?rios.")
        List<String> formatosPublicos,

        @Min(value = 1, message = "A dura??o da modalidade deve ser maior que zero.")
        @Max(value = 32767, message = "A dura??o da modalidade deve ser no m?ximo 32767 minutos.")
        Integer duracaoMinutos,

        @NotNull(message = "O estado de publica??o da modalidade ? obrigat?rio.")
        Boolean publicada) {
}
