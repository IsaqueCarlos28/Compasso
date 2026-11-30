package br.com.compasso.application.security;

import java.time.Duration;
import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.session.SessionRegistryImpl;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.session.HttpSessionEventPublisher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.ProblemResponseWriter;
import br.com.compasso.usuario.security.LegalAcceptanceFilter;
import br.com.compasso.usuario.service.LegalDocumentService;
import tools.jackson.databind.ObjectMapper;

/**
 * Segurança stateful com cookie de sessão (D-014/SDA-006): CSRF habilitado,
 * CORS restrito a origens explícitas e sessão em memória.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final String[] ENDPOINTS_PUBLICOS = {
            "/api/v1/auth/register",
            "/api/v1/auth/verify-email",
            "/api/v1/auth/verification/resend",
            "/api/v1/auth/login",
            "/api/v1/auth/password-recovery",
            "/api/v1/auth/password-recovery/confirm"
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
            SecurityContextRepository securityContextRepository,
            CookieCsrfTokenRepository csrfTokenRepository,
            LegalDocumentService legalDocumentService,
            ObjectMapper objectMapper,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler,
            CorsConfigurationSource corsConfigurationSource,
            SessionRegistry sessionRegistry) throws Exception {

        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
        LegalAcceptanceFilter legalAcceptanceFilter = new LegalAcceptanceFilter(legalDocumentService, objectMapper);

        return http
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        .csrfTokenRequestHandler(csrfHandler))
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(sessao -> sessao
                        .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .maximumSessions(-1)
                        .sessionRegistry(sessionRegistry)
                        .expiredSessionStrategy(event -> ProblemResponseWriter.escrever(objectMapper, event.getRequest(),
                                event.getResponse(), HttpStatus.UNAUTHORIZED,
                                ErrorCodes.UNAUTHORIZED, "A sessão expirou ou foi encerrada.", null)))
                .securityContext(contexto -> contexto
                        .securityContextRepository(securityContextRepository))
                .exceptionHandling(excecoes -> excecoes
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .authorizeHttpRequests(autorizacao -> autorizacao
                        .requestMatchers(HttpMethod.POST, ENDPOINTS_PUBLICOS).permitAll()
                        .requestMatchers("/actuator/health", "/actuator/health/**", "/actuator/info", "/error")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/publico/indicadores").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/v1/publico/perfil").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/v1/publico/*").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/publico/*/eventos").permitAll()
                        .anyRequest().authenticated())
                .addFilterAfter(new CsrfCookieFilter(), CsrfFilter.class)
                .addFilterAfter(legalAcceptanceFilter, AuthorizationFilter.class)
                .build();
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public SessionRegistry sessionRegistry() {
        return new SessionRegistryImpl();
    }

    @Bean
    public HttpSessionEventPublisher httpSessionEventPublisher() {
        return new HttpSessionEventPublisher();
    }

    @Bean
    public CookieCsrfTokenRepository csrfTokenRepository(
            @Value("${server.servlet.session.cookie.secure:false}") boolean cookieSeguro,
            @Value("${server.servlet.session.cookie.same-site:lax}") String sameSite) {
        CookieCsrfTokenRepository repositorio = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repositorio.setCookieName("XSRF-TOKEN");
        repositorio.setHeaderName("X-XSRF-TOKEN");
        repositorio.setCookiePath("/");
        repositorio.setCookieCustomizer(cookie -> cookie.secure(cookieSeguro).sameSite(sameSite));
        return repositorio;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${compasso.security.cors.allowed-origins}") String origensPermitidas) {

        List<String> origens = validarOrigensCors(origensPermitidas);

        CorsConfiguration configuracao = new CorsConfiguration();
        configuracao.setAllowedOrigins(origens);
        configuracao.setAllowedMethods(List.of(
                HttpMethod.GET.name(), HttpMethod.POST.name(), HttpMethod.PATCH.name(),
                HttpMethod.DELETE.name(), HttpMethod.OPTIONS.name()));
        configuracao.setAllowedHeaders(List.of(
                HttpHeaders.CONTENT_TYPE, HttpHeaders.ACCEPT, "X-XSRF-TOKEN"));
        configuracao.setExposedHeaders(List.of("X-Request-Id", "Content-Disposition", "Retry-After"));
        configuracao.setAllowCredentials(true);
        configuracao.setMaxAge(Duration.ofHours(1));

        UrlBasedCorsConfigurationSource fonte = new UrlBasedCorsConfigurationSource();
        fonte.registerCorsConfiguration("/api/**", configuracao);
        return fonte;
    }

    static List<String> validarOrigensCors(String origensPermitidas) {
        if (origensPermitidas == null || origensPermitidas.isBlank()) {
            throw new IllegalStateException(
                    "compasso.security.cors.allowed-origins deve conter ao menos uma origem explícita.");
        }

        String[] tokens = origensPermitidas.split(",", -1);
        List<String> origens = Arrays.stream(tokens)
                .map(String::trim)
                .toList();

        if (origens.isEmpty() || origens.stream().anyMatch(String::isEmpty)) {
            throw new IllegalStateException(
                    "compasso.security.cors.allowed-origins deve conter apenas origens explícitas, sem entradas vazias.");
        }

        for (String origem : origens) {
            if ("*".equals(origem)) {
                throw new IllegalStateException(
                        "compasso.security.cors.allowed-origins não pode usar '*' quando credenciais são permitidas.");
            }
            validarOrigemCors(origem);
        }
        return origens;
    }

    private static void validarOrigemCors(String origem) {
        try {
            java.net.URI uri = java.net.URI.create(origem);
            String scheme = uri.getScheme();
            boolean schemeValido = "http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme);
            if (!schemeValido || uri.getHost() == null || uri.getHost().isBlank()) {
                throw new IllegalArgumentException("origem inválida");
            }
            if (uri.getUserInfo() != null
                    || (uri.getPath() != null && !uri.getPath().isEmpty())
                    || uri.getQuery() != null
                    || uri.getFragment() != null) {
                throw new IllegalArgumentException("origem deve conter apenas scheme, host e porta opcionais");
            }
            int porta = uri.getPort();
            if (porta != -1 && (porta < 1 || porta > 65535)) {
                throw new IllegalArgumentException("porta inválida");
            }
            boolean portaPadraoExplicita = (porta == 443 && "https".equalsIgnoreCase(scheme))
                    || (porta == 80 && "http".equalsIgnoreCase(scheme));
            if (portaPadraoExplicita) {
                throw new IllegalArgumentException("porta padrão não deve ser explícita na origem canônica");
            }
            String canonica = scheme.toLowerCase() + "://" + uri.getHost().toLowerCase()
                    + (porta == -1 ? "" : ":" + porta);
            if (!origem.equals(canonica)) {
                throw new IllegalArgumentException("origem deve estar na forma canônica enviada pelo navegador");
            }
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException(
                    "compasso.security.cors.allowed-origins contém origem malformada: " + origem, ex);
        }
    }
}