package br.com.compasso.shared.email;

import java.util.Properties;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.util.StringUtils;

@Configuration
@ConditionalOnProperty(name = "compasso.email.provider", havingValue = "smtp")
public class SmtpEmailConfig {

    static final int DEFAULT_CONNECT_TIMEOUT_MS = 5_000;
    static final int DEFAULT_READ_TIMEOUT_MS = 10_000;
    static final int DEFAULT_WRITE_TIMEOUT_MS = 10_000;
    private static final Set<Integer> PORTAS_SUPORTADAS = Set.of(465, 587);

    @Bean
    JavaMailSender smtpJavaMailSender(
            @Value("${SMTP_HOST:}") String host,
            @Value("${SMTP_PORT:}") String portValue,
            @Value("${SMTP_USERNAME:}") String username,
            @Value("${SMTP_PASSWORD:}") String password,
            @Value("${SMTP_CONNECT_TIMEOUT_MS:" + DEFAULT_CONNECT_TIMEOUT_MS + "}") int connectTimeoutMs,
            @Value("${SMTP_READ_TIMEOUT_MS:" + DEFAULT_READ_TIMEOUT_MS + "}") int readTimeoutMs,
            @Value("${SMTP_WRITE_TIMEOUT_MS:" + DEFAULT_WRITE_TIMEOUT_MS + "}") int writeTimeoutMs) {

        String hostNormalizado = exigirTexto(host, "SMTP_HOST",
                "SMTP_HOST não configurado. Defina o host SMTP quando EMAIL_PROVIDER=smtp.");
        int porta = parsePorta(portValue);
        String usuarioNormalizado = exigirTexto(username, "SMTP_USERNAME",
                "SMTP_USERNAME não configurado. Defina o usuário SMTP quando EMAIL_PROVIDER=smtp.");
        String senhaNormalizada = exigirTexto(password, "SMTP_PASSWORD",
                "SMTP_PASSWORD não configurada. Defina a senha SMTP quando EMAIL_PROVIDER=smtp.");
        validarTimeout(connectTimeoutMs, "SMTP_CONNECT_TIMEOUT_MS");
        validarTimeout(readTimeoutMs, "SMTP_READ_TIMEOUT_MS");
        validarTimeout(writeTimeoutMs, "SMTP_WRITE_TIMEOUT_MS");

        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(hostNormalizado);
        sender.setPort(porta);
        sender.setUsername(usuarioNormalizado);
        sender.setPassword(senhaNormalizada);
        sender.setProtocol("smtp");

        Properties props = sender.getJavaMailProperties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.connectiontimeout", String.valueOf(connectTimeoutMs));
        props.put("mail.smtp.timeout", String.valueOf(readTimeoutMs));
        props.put("mail.smtp.writetimeout", String.valueOf(writeTimeoutMs));

        configurarTransporte(props, porta);
        return sender;
    }

    @Bean
    SmtpEmailSender smtpEmailSender(JavaMailSender smtpJavaMailSender,
            @Value("${compasso.email.remetente:}") String remetente) {
        if (!StringUtils.hasText(remetente)) {
            throw new IllegalStateException(
                    "compasso.email.remetente não configurado. Defina EMAIL_FROM quando EMAIL_PROVIDER=smtp.");
        }
        return new SmtpEmailSender(smtpJavaMailSender, remetente.trim());
    }

    private static void configurarTransporte(Properties props, int porta) {
        boolean sslImplicito = porta == 465;
        boolean starttls = porta == 587;
        if (!PORTAS_SUPORTADAS.contains(porta)) {
            throw new IllegalStateException(
                    "SMTP_PORT não suportada: use 587 (STARTTLS) ou 465 (SSL implícito) quando EMAIL_PROVIDER=smtp.");
        }
        if (sslImplicito && starttls) {
            throw new IllegalStateException(
                    "Configuração SMTP inválida: STARTTLS e SSL implícito não podem ser habilitados ao mesmo tempo.");
        }

        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.ssl.enable", String.valueOf(sslImplicito));
        props.put("mail.smtp.starttls.enable", String.valueOf(starttls));
        props.put("mail.smtp.starttls.required", String.valueOf(starttls));
        if (sslImplicito) {
            props.put("mail.smtp.socketFactory.class", "javax.net.ssl.SSLSocketFactory");
            props.put("mail.smtp.socketFactory.port", String.valueOf(porta));
            props.remove("mail.smtp.socketFactory.fallback");
        } else {
            props.remove("mail.smtp.socketFactory.class");
            props.remove("mail.smtp.socketFactory.port");
            props.remove("mail.smtp.socketFactory.fallback");
        }
    }

    private static int parsePorta(String portValue) {
        String normalizado = exigirTexto(portValue, "SMTP_PORT",
                "SMTP_PORT não configurado. Defina a porta SMTP quando EMAIL_PROVIDER=smtp.");
        final int porta;
        try {
            porta = Integer.parseInt(normalizado);
        } catch (NumberFormatException ex) {
            throw new IllegalStateException(
                    "SMTP_PORT inválida: informe uma porta numérica entre 1 e 65535 quando EMAIL_PROVIDER=smtp.", ex);
        }
        if (porta < 1 || porta > 65535) {
            throw new IllegalStateException(
                    "SMTP_PORT inválida: informe uma porta numérica entre 1 e 65535 quando EMAIL_PROVIDER=smtp.");
        }
        if (!PORTAS_SUPORTADAS.contains(porta)) {
            throw new IllegalStateException(
                    "SMTP_PORT não suportada: use 587 (STARTTLS) ou 465 (SSL implícito) quando EMAIL_PROVIDER=smtp.");
        }
        return porta;
    }

    private static void validarTimeout(int valor, String nome) {
        if (valor <= 0) {
            throw new IllegalStateException(
                    nome + " inválido: informe um timeout em milissegundos maior que zero.");
        }
    }

    private static String exigirTexto(String valor, String nome, String mensagemErro) {
        if (!StringUtils.hasText(valor)) {
            throw new IllegalStateException(mensagemErro);
        }
        return valor.trim();
    }
}
