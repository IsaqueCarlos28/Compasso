package br.com.compasso.usuario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.entity.TipoToken;
import br.com.compasso.usuario.service.TokenContaService;

class TokenAposEncerramentoApiIntegrationTest extends AbstractApiIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private TokenContaService tokenContaService;

    @Test
    void contaEncerradaNaoConfirmaRecuperacaoDeSenhaNemAlteraSenha() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, conta.email());
        Csrf csrfRec = csrf();

        // Obtém token válido pelo fluxo real antes do encerramento.
        postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf(), null)
                .andExpect(status().isAccepted());
        String tokenOriginal = tokenDeRecuperacao(conta.email());
        assertThat(tokenOriginal).isNotBlank();

        postJson("/api/v1/account/encerramento",
                Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());
        String senhaHashAposEncerramento = senhaHashPorId(usuarioId);

        // Cria condição adversarial controlada: token válido e presente no banco
        // para conta já encerrada. A rejeição deve vir da elegibilidade da conta.
        String tokenValido = tokenContaService.emitir(usuarioId, TipoToken.RECUPERACAO_SENHA);
        assertThat(contarTokensValidos(usuarioId, TipoToken.RECUPERACAO_SENHA)).isEqualTo(1);

        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", tokenValido, "novaSenha", "NovaSenha123"), csrfRec, null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID_OR_EXPIRED"));

        String senhaHashDepois = senhaHashPorId(usuarioId);
        assertThat(senhaHashDepois).isEqualTo(senhaHashAposEncerramento);
        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
        assertThat(encerrada).isTrue();
        // Token ainda presente e não consumido: rejeição não foi por ausência.
        assertThat(contarTokensValidos(usuarioId, TipoToken.RECUPERACAO_SENHA)).isEqualTo(1);
    }

    @Test
    void contaEncerradaNaoVerificaEmailNemProduzEfeitoParcial() throws Exception {
        String email = emailUnico();
        String cnpj = cnpjUnico();
        Csrf csrfCadastro = csrf();
        registrar(email, SENHA_PADRAO, cnpj, csrfCadastro);
        String token = tokenDeVerificacao(email);
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, email);

        // Estado terminal controlado: conta encerrada, mas token válido ainda presente.
        jdbcTemplate.update(
                "UPDATE usuario SET ativo = false, encerrada_em = now(), encerramento_solicitado_em = now(), email_verificado_em = NULL WHERE id_usuario = ?",
                usuarioId);
        assertThat(contarTokensValidos(usuarioId, TipoToken.VERIFICACAO_EMAIL)).isEqualTo(1);

        postJson("/api/v1/auth/verify-email", Map.of("token", token), csrf(), null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID_OR_EXPIRED"));

        Map<String, Object> usuario = jdbcTemplate.queryForMap(
                "SELECT ativo, encerrada_em IS NOT NULL AS encerrada, email_verificado_em FROM usuario WHERE id_usuario = ?",
                usuarioId);
        assertThat(usuario.get("ativo")).isEqualTo(false);
        assertThat(usuario.get("encerrada")).isEqualTo(true);
        assertThat(usuario.get("email_verificado_em")).isNull();
        // Token ainda presente e não consumido: rejeição não foi por ausência.
        assertThat(contarTokensValidos(usuarioId, TipoToken.VERIFICACAO_EMAIL)).isEqualTo(1);
    }

    private String senhaHashPorId(UUID usuarioId) {
        return jdbcTemplate.queryForObject("SELECT senha_hash FROM usuario WHERE id_usuario = ?", String.class, usuarioId);
    }

    private int contarTokensValidos(UUID usuarioId, TipoToken tipo) {
        Integer total = jdbcTemplate.queryForObject(
                """
                SELECT count(*)
                  FROM token_conta
                 WHERE usuario_id = ?
                   AND tipo = ?
                   AND usado_em IS NULL
                   AND expira_em > now()
                """,
                Integer.class, usuarioId, tipo.valorBanco());
        return total == null ? 0 : total;
    }
}
