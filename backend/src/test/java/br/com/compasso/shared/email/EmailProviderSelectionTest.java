package br.com.compasso.shared.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.util.Properties;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.PropertiesLoaderUtils;
import org.springframework.mail.javamail.JavaMailSenderImpl;

class EmailProviderSelectionTest {

    private static final String[] PROPRIEDADES_REAIS_EMAIL = propriedadesReaisDeEmail();

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withUserConfiguration(NoOpEmailSender.class, ResendEmailConfig.class, SmtpEmailConfig.class)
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
                    assertThat(context).doesNotHaveBean(SmtpEmailSender.class);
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
                    assertThat(context).doesNotHaveBean(SmtpEmailSender.class);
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
                    assertThat(context).doesNotHaveBean(SmtpEmailSender.class);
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

    @Test
    void deveSelecionarSmtpQuandoConfiguracaoValida() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=587",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha-de-aplicativo")
                .run(context -> {
                    assertThat(context).hasSingleBean(EmailSender.class);
                    assertThat(context.getBean(EmailSender.class)).isInstanceOf(SmtpEmailSender.class);
                    assertThat(context).doesNotHaveBean(ResendEmailSender.class);
                    assertThat(context).doesNotHaveBean(NoOpEmailSender.class);
                });
    }

    @Test
    void deveConfigurarStarttlsNaPorta587() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=587",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha-de-aplicativo")
                .run(context -> {
                    JavaMailSenderImpl sender = context.getBean("smtpJavaMailSender", JavaMailSenderImpl.class);
                    Properties props = sender.getJavaMailProperties();
                    assertThat(props.getProperty("mail.smtp.auth")).isEqualTo("true");
                    assertThat(props.getProperty("mail.smtp.starttls.enable")).isEqualTo("true");
                    assertThat(props.getProperty("mail.smtp.starttls.required")).isEqualTo("true");
                    assertThat(props.getProperty("mail.smtp.ssl.enable")).isEqualTo("false");
                    assertThat(props.getProperty("mail.smtp.socketFactory.class")).isNull();
                });
    }

    @Test
    void deveConfigurarSslImplicitoNaPorta465() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=465",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha-de-aplicativo")
                .run(context -> {
                    JavaMailSenderImpl sender = context.getBean("smtpJavaMailSender", JavaMailSenderImpl.class);
                    Properties props = sender.getJavaMailProperties();
                    assertThat(props.getProperty("mail.smtp.auth")).isEqualTo("true");
                    assertThat(props.getProperty("mail.smtp.ssl.enable")).isEqualTo("true");
                    assertThat(props.getProperty("mail.smtp.starttls.enable")).isEqualTo("false");
                    assertThat(props.getProperty("mail.smtp.starttls.required")).isEqualTo("false");
                    assertThat(props.getProperty("mail.smtp.socketFactory.class"))
                            .isEqualTo("javax.net.ssl.SSLSocketFactory");
                });
    }

    @Test
    void naoDeveExigirConfiguracaoSmtpQuandoResendSelecionado() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=resend",
                        "EMAIL_FROM=onboarding@resend.dev",
                        "RESEND_API_KEY=chave-teste")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context).hasSingleBean(ResendEmailSender.class);
                    assertThat(context).doesNotHaveBean(SmtpEmailSender.class);
                });
    }

    @Test
    void naoDeveExigirConfiguracaoSmtpQuandoNoopSelecionado() {
        contextRunner
                .withPropertyValues("EMAIL_PROVIDER=noop")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    assertThat(context).hasSingleBean(NoOpEmailSender.class);
                    assertThat(context).doesNotHaveBean(SmtpEmailSender.class);
                });
    }

    @Test
    void deveFalharQuandoSmtpSelecionadoSemHost() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=",
                        "SMTP_PORT=587",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasStackTraceContaining("SMTP_HOST");
                });
    }

    @Test
    void deveFalharQuandoSmtpSelecionadoSemPorta() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasStackTraceContaining("SMTP_PORT");
                });
    }

    @Test
    void deveFalharQuandoSmtpSelecionadoSemUsuario() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=587",
                        "SMTP_USERNAME=",
                        "SMTP_PASSWORD=senha")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasStackTraceContaining("SMTP_USERNAME");
                });
    }

    @Test
    void deveFalharQuandoSmtpSelecionadoSemSenha() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=587",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasStackTraceContaining("SMTP_PASSWORD");
                });
    }

    @Test
    void deveFalharQuandoSmtpSelecionadoSemEmailFrom() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=587",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasStackTraceContaining("compasso.email.remetente");
                });
    }

    @Test
    void deveFalharQuandoSmtpPortaInvalida() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=abc",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure()).hasStackTraceContaining("SMTP_PORT");
                });
    }

    @Test
    void deveFalharQuandoSmtpPortaNaoSuportada() {
        contextRunner
                .withPropertyValues(
                        "EMAIL_PROVIDER=smtp",
                        "EMAIL_FROM=contato@exemplo.test",
                        "SMTP_HOST=smtp.gmail.com",
                        "SMTP_PORT=25",
                        "SMTP_USERNAME=contato@exemplo.test",
                        "SMTP_PASSWORD=senha")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure())
                            .hasStackTraceContaining("SMTP_PORT")
                            .hasStackTraceContaining("587")
                            .hasStackTraceContaining("465");
                });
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
