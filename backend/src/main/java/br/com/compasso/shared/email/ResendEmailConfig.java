package br.com.compasso.shared.email;

import java.net.http.HttpClient;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

@Configuration
@ConditionalOnProperty(name = "compasso.email.provider", havingValue = "resend")
public class ResendEmailConfig {

    static final String BASE_URL = "https://api.resend.com";
    static final String EMAILS_PATH = "/emails";
    static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
    static final Duration READ_TIMEOUT = Duration.ofSeconds(10);

    @Bean
    RestClient resendRestClient(@Value("${RESEND_API_KEY:}") String apiKey) {
        if (!StringUtils.hasText(apiKey)) {
            throw new IllegalStateException(
                    "RESEND_API_KEY não configurada. Defina a chave da API do Resend quando EMAIL_PROVIDER=resend.");
        }

        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(CONNECT_TIMEOUT)
                .build();

        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(READ_TIMEOUT);

        return RestClient.builder()
                .baseUrl(BASE_URL)
                .requestFactory(requestFactory)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey.trim())
                .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Bean
    ResendEmailSender resendEmailSender(RestClient resendRestClient,
            @Value("${compasso.email.remetente:}") String remetente) {
        if (!StringUtils.hasText(remetente)) {
            throw new IllegalStateException(
                    "compasso.email.remetente não configurado. Defina EMAIL_FROM quando EMAIL_PROVIDER=resend.");
        }
        return new ResendEmailSender(resendRestClient, remetente.trim());
    }
}
