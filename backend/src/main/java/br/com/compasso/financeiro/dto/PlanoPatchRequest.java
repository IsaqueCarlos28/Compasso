package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonSetter;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

/** Patch de contrata??o (plano) conforme contrato V8 (JSON Merge Patch). */
public class PlanoPatchRequest {

    @Pattern(regexp = "MENSAL|POR_AULA", message = "A frequ?ncia de cobran?a deve ser MENSAL ou POR_AULA.")
    private String frequenciaCobranca;

    @DecimalMin(value = "0", message = "O valor n?o pode ser negativo.")
    @Digits(integer = 8, fraction = 2, message = "O valor deve ter no m?ximo 8 d?gitos inteiros e 2 decimais.")
    private BigDecimal valor;

    @Min(value = 1, message = "A dura??o deve ser maior que zero.")
    @Max(value = 32767, message = "A dura??o deve ser no m?ximo 32767 minutos.")
    private Integer duracaoMinutos;

    private LocalDate inicioEm;

    @Min(value = 1, message = "O dia de vencimento deve estar entre 1 e 28.")
    @Max(value = 28, message = "O dia de vencimento deve estar entre 1 e 28.")
    private Integer diaVencimento;

    @Min(value = 0, message = "O prazo de vencimento deve ser maior ou igual a zero.")
    private Integer prazoVencimentoDias;

    private final Set<String> camposPresentes = new HashSet<>();

    public boolean possui(String campo) { return camposPresentes.contains(campo); }

    @JsonSetter("frequenciaCobranca")
    public void setFrequenciaCobranca(String frequenciaCobranca) { this.frequenciaCobranca = frequenciaCobranca; camposPresentes.add("frequenciaCobranca"); }
    @JsonSetter("valor")
    public void setValor(BigDecimal valor) { this.valor = valor; camposPresentes.add("valor"); }
    @JsonSetter("duracaoMinutos")
    public void setDuracaoMinutos(Integer duracaoMinutos) { this.duracaoMinutos = duracaoMinutos; camposPresentes.add("duracaoMinutos"); }
    @JsonSetter("inicioEm")
    public void setInicioEm(LocalDate inicioEm) { this.inicioEm = inicioEm; camposPresentes.add("inicioEm"); }
    @JsonSetter("diaVencimento")
    public void setDiaVencimento(Integer diaVencimento) { this.diaVencimento = diaVencimento; camposPresentes.add("diaVencimento"); }
    @JsonSetter("prazoVencimentoDias")
    public void setPrazoVencimentoDias(Integer prazoVencimentoDias) { this.prazoVencimentoDias = prazoVencimentoDias; camposPresentes.add("prazoVencimentoDias"); }

    public String getFrequenciaCobranca() { return frequenciaCobranca; }
    public BigDecimal getValor() { return valor; }
    public Integer getDuracaoMinutos() { return duracaoMinutos; }
    public LocalDate getInicioEm() { return inicioEm; }
    public Integer getDiaVencimento() { return diaVencimento; }
    public Integer getPrazoVencimentoDias() { return prazoVencimentoDias; }
}
