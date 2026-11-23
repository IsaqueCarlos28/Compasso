package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;

public record IndicadoresAnalyticsResponse(
        long totalVisitas,
        long totalCliques,
        BigDecimal taxaConversao) {
}