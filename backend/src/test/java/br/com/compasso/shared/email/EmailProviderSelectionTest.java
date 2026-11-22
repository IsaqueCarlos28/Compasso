package br.com.compasso.shared.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class EmailProviderSelectionTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withUserConfiguration(NoOpEmailSender.class, ResendEmailConfig.class);

    @Test
    void deveSelecionarNoOpQuandoProviderForNoop() {
        contextRunner
                .withPropertyValues(
                        "compasso.email.provider=noop",
                        "compasso.email.remetente=nao-responder@compasso.local")
                .run(context -> {
                    assertThat(context).hasSingleBean(EmailSender.class);
                    assertThat(context.getBean(EmailSender.class)).isInstanceOf(NoOpEmailSender.class);
                    assertThat(context).doesNotHaveBean(ResendEmailSender.class);
                });
    }

    @Test
    void deveSelecionarResendQuandoProviderForResend() {
        contextRunner
                .withPropertyValues(
                        "compasso.email.provider=resend",
                        "compasso.email.remetente=onboarding@resend.dev",
                        "RESEND_API_KEY=chave-teste")
                .run(context -> {
                    assertThat(context).hasSingleBean(EmailSender.class);
                    assertThat(context.getBean(EmailSender.class)).isInstanceOf(ResendEmailSender.class);
                    assertThat(context).doesNotHaveBean(NoOpEmailSender.class);
                });
    }

    @Test
    void deveFalharNaInicializacaoQuandoResendSelecionadoSemChave() {
        contextRunner
                .withPropertyValues(
                        "compasso.email.provider=resend",
                        "compasso.email.remetente=onboarding@resend.dev",
                        "RESEND_API_KEY=")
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
    void deveFalharNaInicializacaoQuandoResendSelecionadoSemRemetente() {
        contextRunner
                .withPropertyValues(
                        "compasso.email.provider=resend",
                        "compasso.email.remetente=",
                        "RESEND_API_KEY=chave-teste")
                .run(context -> assertThat(context).hasFailed());
    }

    @Test
    void naoDeveSelecionarNoOpQuandoProviderAusente() {
        contextRunner
                .withPropertyValues("compasso.email.remetente=nao-responder@compasso.local")
                .run(context -> {
                    assertThat(context).doesNotHaveBean(NoOpEmailSender.class);
                    assertThat(context).doesNotHaveBean(ResendEmailSender.class);
                });
    }

    @Test
    void deveFalharQuandoProviderObrigatorioNaoEstaConfigurado() {
        new ApplicationContextRunner()
                .withUserConfiguration(NoOpEmailSender.class, ResendEmailConfig.class)
                .withPropertyValues("compasso.email.provider=${EMAIL_PROVIDER}")
                .run(context -> assertThat(context).hasFailed());
    }
}
