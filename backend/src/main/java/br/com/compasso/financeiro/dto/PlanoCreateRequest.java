package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Cria??o de contrata??o (plano) conforme contrato V8. */
public record PlanoCreateRequest(
        @NotNull(message = "A modalidade ? obrigat?ria.")
        UUID modalidadeId,

        @NotNull(message = "A frequ?ncia de cobran?a ? obrigat?ria.")
        PeriodicidadePlano frequenciaCobranca,

        @NotNull(message = "O valor ? obrigat?rio.")
        @DecimalMin(value = "0", message = "O valor n?o pode ser negativo.")
        @Digits(integer = 8, fraction = 2, message = "O valor deve ter no m?ximo 8 d?gitos inteiros e 2 decimais.")
        BigDecimal valor,

        @NotNull(message = "A dura??o ? obrigat?ria.")
        @Min(value = 1, message = "A dura??o deve ser maior que zero.")
        @Max(value = 32767, message = "A dura??o deve ser no m?ximo 32767 minutos.")
        Integer duracaoMinutos,

        @NotNull(message = "O in?cio do plano ? obrigat?rio.")
        LocalDate inicioEm,

        Integer diaVencimento,

        @Min(value = 0, message = "O prazo de vencimento deve ser maior ou igual a zero.")
        Integer prazoVencimentoDias) {
}
