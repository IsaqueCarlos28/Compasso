package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.BindException;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.MapConfigurationPropertySource;
import org.springframework.boot.web.server.Cookie;

class SessionCookieSameSiteConfigurationBindingTest {

    private static final String PROPRIEDADE = "server.servlet.session.cookie.same-site";

    @Test
    void propriedadeSameSiteDaSessaoEhVinculadaComoEnumDoSpringBoot() {
        Cookie.SameSite lax = new Binder(new MapConfigurationPropertySource(Map.of(PROPRIEDADE, "lax")))
                .bind(PROPRIEDADE, Cookie.SameSite.class)
                .get();

        assertThat(lax).isEqualTo(Cookie.SameSite.LAX);
    }

    @Test
    void valorInvalidoParaSameSiteDaSessaoImpedeBinding() {
        Binder binder = new Binder(new MapConfigurationPropertySource(Map.of(PROPRIEDADE, "INVALID")));

        assertThatThrownBy(() -> binder.bind(PROPRIEDADE, Cookie.SameSite.class).get())
                .isInstanceOf(BindException.class)
                .hasMessageContaining(PROPRIEDADE);
    }
}
