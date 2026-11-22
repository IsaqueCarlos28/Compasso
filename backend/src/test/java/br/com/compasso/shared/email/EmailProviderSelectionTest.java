package br.com.compasso.shared.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.util.Properties;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.PropertiesLoaderUtils;

class EmailProviderSelectionTest {

    private static final String[] PROPRIEDADES_REAIS_EMAIL = propriedadesReaisDeEmail();

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withUserConfiguration(NoOpEmailSender.class, ResendEmailConfig.class)
            .withPropertyValues(PROPRIEDADES_REAIS_EMAIL);

    @Test
    void deveFalharQuandoProviderAusente() {
        contextRunner.run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).hasStackTraceContaining("EMAIL_PROVIDER");
        });
    }

    @Test
    void deveFalharQuandoProviderVazio() {
        contextRunner
                .withPropertyValues("EMAIL_PROVIDER=")
                .run(context -> {
                    assertThat(context).doesNotHaveBean(NoOpEmailSender.class);
                    assertThat(context).doesNotHaveBean(ResendEmailSender.class);
                    assertThat(context).doesNotHaveBean(EmailSender.class);
                });
    }

    @Test
    void deveSelecionarNoOpQuandoProviderForNoopExplicito() {
        contextRunner
                .withPropertyValues("EMAIL_PROVIDER=noop")
                .run(context -> {
                    assertThat(context).hasSingleBean(EmailSender.class);
                    assertThat(context.getBean(EmailSender.class)).isInstanceOf(NoOpEmailSender.class);
                    assertThat(context).doesNotHaveBean(ResendEmailSender.class);
                });
    }

    @Test
    void deveSelecionarResendQuandoConfiguracaoValida() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=resend",
                        "EMAIL_FROM=onboarding@resend.dev",
                        "RESEND_API_KEY=chave-teste")
                .run(context -> {
                    assertThat(context).hasSingleBean(EmailSender.class);
                    assertThat(context.getBean(EmailSender.class)).isInstanceOf(ResendEmailSender.class);
                    assertThat(context).doesNotHaveBean(NoOpEmailSender.class);
                });
    }

    @Test
    void deveFalharQuandoResendSelecionadoSemChave() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=resend",
                        "EMAIL_FROM=onboarding@resend.dev",
                        "RESEND_API_KEY=")
                .run(context -> assertThat(context).hasFailed());
    }

    @Test
    void deveFalharQuandoResendSelecionadoSemEmailFrom() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=resend",
                        "RESEND_API_KEY=chave-teste")
                .run(context -> assertThat(context).hasFailed());
    }

    @Test
    void deveFalharQuandoResendSelecionadoComEmailFromVazio() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=resend",
                        "EMAIL_FROM=",
                        "RESEND_API_KEY=chave-teste")
                .run(context -> assertThat(context).hasFailed());
    }

    @Test
    void deveFalharComMensagemClaraQuandoChaveResendAusente() {
        ResendEmailConfig config = new ResendEmailConfig();

        assertThatThrownBy(() -> config.resendRestClient(" "))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("RESEND_API_KEY");
    }

    private static String[] propriedadesReaisDeEmail() {
        try {
            Properties props = PropertiesLoaderUtils.loadProperties(new ClassPathResource("application.properties"));
            return props.stringPropertyNames().stream()
                    .filter(nome -> nome.startsWith("compasso.email."))
                    .sorted()
                    .map(nome -> nome + "=" + props.getProperty(nome))
                    .toArray(String[]::new);
        } catch (IOException ex) {
            throw new IllegalStateException("Falha ao carregar application.properties para teste", ex);
        }
    }

}
