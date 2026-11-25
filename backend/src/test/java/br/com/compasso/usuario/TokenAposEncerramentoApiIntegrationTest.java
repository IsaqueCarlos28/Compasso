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

class TokenAposEncerramentoApiIntegrationTest extends AbstractApiIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void contaEncerradaNaoConfirmaRecuperacaoDeSenhaNemAlteraSenha() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, conta.email());
        Csrf csrfRec = csrf();
        postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf(), null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(conta.email());

        postJson("/api/v1/account/encerramento",
                Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());
        String senhaHashAposEncerramento = senhaHashPorId(usuarioId);

        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", token, "novaSenha", "NovaSenha123"), csrfRec, null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID_OR_EXPIRED"));

        String senhaHashDepois = senhaHashPorId(usuarioId);
        assertThat(senhaHashDepois).isEqualTo(senhaHashAposEncerramento);
        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
        assertThat(encerrada).isTrue();
    }

    @Test
    void contaEncerradaNaoVerificaEmailNemProduzEfeitoParcial() throws Exception {
        String email = emailUnico();
        String cnpj = cnpjUnico();
        Csrf csrfCadastro = csrf();
        registrar(email, SENHA_PADRAO, cnpj, csrfCadastro);
        String token = tokenDeVerificacao(email);
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, email);

        // Simula conta encerrada após emissão do token (token removido por encerramento).
        jdbcTemplate.update("UPDATE usuario SET ativo = false, encerrada_em = now(), encerramento_solicitado_em = now(), email_verificado_em = NULL WHERE id_usuario = ?", usuarioId);
        jdbcTemplate.update("DELETE FROM token_conta WHERE usuario_id = ?", usuarioId);

        postJson("/api/v1/auth/verify-email", Map.of("token", token), csrf(), null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID_OR_EXPIRED"));

        Map<String, Object> usuario = jdbcTemplate.queryForMap(
                "SELECT ativo, encerrada_em IS NOT NULL AS encerrada, email_verificado_em FROM usuario WHERE id_usuario = ?", usuarioId);
        assertThat(usuario.get("ativo")).isEqualTo(false);
        assertThat(usuario.get("encerrada")).isEqualTo(true);
        assertThat(usuario.get("email_verificado_em")).isNull();
    }

    private String senhaHashPorId(UUID usuarioId) {
        return jdbcTemplate.queryForObject("SELECT senha_hash FROM usuario WHERE id_usuario = ?", String.class, usuarioId);
    }
}
