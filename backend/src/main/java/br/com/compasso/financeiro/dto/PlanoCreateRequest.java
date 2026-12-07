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

/** Criação de contratação (plano) conforme contrato V8. */
public record PlanoCreateRequest(
        @NotNull(message = "A modalidade é obrigatória.")
        UUID modalidadeId,

        @NotNull(message = "A frequência de cobrança é obrigatória.")
        PeriodicidadePlano frequenciaCobranca,

        @NotNull(message = "O valor é obrigatório.")
        @DecimalMin(value = "0", message = "O valor não pode ser negativo.")
        @Digits(integer = 8, fraction = 2, message = "O valor deve ter no máximo 8 dígitos inteiros e 2 decimais.")
        BigDecimal valor,

        @NotNull(message = "A duração é obrigatória.")
        @Min(value = 1, message = "A duração deve ser maior que zero.")
        @Max(value = 32767, message = "A duração deve ser no máximo 32767 minutos.")
        Integer duracaoMinutos,

        @NotNull(message = "O início do plano é obrigatório.")
        LocalDate inicioEm,

        Integer diaVencimento,

        @Min(value = 0, message = "O prazo de vencimento deve ser maior ou igual a zero.")
        Integer prazoVencimentoDias) {
}
