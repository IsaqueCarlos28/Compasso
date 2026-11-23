package br.com.compasso.pagina_publica.dto;

import br.com.compasso.pagina_publica.entity.TipoEventoAnalytics;
import jakarta.validation.constraints.NotNull;

public record RegistrarEventoRequest(
        @NotNull(message = "O tipo do evento é obrigatório.")
        TipoEventoAnalytics tipo) {
}