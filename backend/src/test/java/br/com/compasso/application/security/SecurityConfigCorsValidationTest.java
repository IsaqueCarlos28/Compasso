package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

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
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://ok.com/"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://usuario:senha@ok.com"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://ok.com?x=1"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://ok.com#frag"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("ftp://ok.com"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://ok.com/ "))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors(" "))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors(""))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void rejeitaEntradasVaziasEPortasPadraoExplicitas() {
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://app.exemplo.com,"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors(",https://app.exemplo.com"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://a.com,,https://b.com"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://exemplo.com:443"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("http://exemplo.com:80"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://exemplo.com:0"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.validarOrigensCors("https://exemplo.com:65536"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void aceitaPortaExplicitaEMultiplasOrigensComEspacos() {
        assertThat(SecurityConfig.validarOrigensCors("https://app.exemplo.com:8443, http://localhost:5173"))
                .containsExactly("https://app.exemplo.com:8443", "http://localhost:5173");
    }

    @Test
    void expoeHeadersDeRespostaComCredenciaisEOrigensExplicitas() {
        SecurityConfig config = new SecurityConfig();
        CorsConfigurationSource source = config.corsConfigurationSource("http://localhost:5173");
        CorsConfiguration configuracao = source.getCorsConfiguration(
                new org.springframework.mock.web.MockHttpServletRequest("GET", "/api/v1/auth/me"));

        assertThat(configuracao.getAllowedOrigins()).containsExactly("http://localhost:5173");
        assertThat(configuracao.getAllowCredentials()).isTrue();
        assertThat(configuracao.getExposedHeaders()).contains("X-Request-Id", "Content-Disposition", "Retry-After");
    }
}
