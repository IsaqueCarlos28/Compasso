package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class SecurityConfigCorsValidationTest {

    @Test
    void aceitaOrigemValidaEMultiplasOrigens() {
        assertThat(SecurityConfig.validarOrigensCors("http://localhost:5173"))
                .containsExactly("http://localhost:5173");
        assertThat(SecurityConfig.validarOrigensCors("https://app.exemplo.com, http://localhost:5173"))
                .containsExactly("https://app.exemplo.com", "http://localhost:5173");
    }

    @Test
    void rejeitaCuringaOrigemMalformadaEConfiguracaoVazia() {
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("*"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://ok.com,*"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("not-a-url"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://ok.com/path"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors(" "))
                .isInstanceOf(IllegalStateException.class);
    }
}
