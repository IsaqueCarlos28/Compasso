package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ModalidadeCreateRequest(
        @NotBlank(message = "O nome ? obrigat?rio.")
        @Size(max = 100, message = "O nome deve ter no m?ximo 100 caracteres.")
        String nome,
        @Size(max = 500, message = "A descri??o deve ter no m?ximo 500 caracteres.")
        String descricao,
        @DecimalMin(value = "0.0", inclusive = true, message = "O valor n?o pode ser negativo.")
        BigDecimal valorReferencia,
        String frequenciaCobrancaPadrao,
        @Min(value = 1, message = "A dura??o deve ser maior que zero.")
        @Max(value = 32767, message = "A dura??o deve ser no m?ximo 32767 minutos.")
        Integer duracaoMinutos) {}
