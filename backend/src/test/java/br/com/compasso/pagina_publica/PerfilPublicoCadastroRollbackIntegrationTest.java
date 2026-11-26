package br.com.compasso.pagina_publica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import br.com.compasso.pagina_publica.repository.PerfilPublicoRepository;
import br.com.compasso.support.AbstractApiIntegrationTest;

class PerfilPublicoCadastroRollbackIntegrationTest extends AbstractApiIntegrationTest {

    @MockitoBean
    private PerfilPublicoRepository perfilPublicoRepository;

    @Test
    void falhaNaCriacaoDoPerfilProvocaRollbackDoCadastro() throws Exception {
        when(perfilPublicoRepository.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("falha simulada"));

        Csrf csrf = csrf();
        String email = emailUnico();
        String cnpj = cnpjUnico();

        postJson("/api/v1/auth/register", registro(email, SENHA_PADRAO, cnpj), csrf, null)
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"));

        Integer usuarios = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM usuario WHERE email = ?", Integer.class, email);
        Integer professores = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM professor WHERE cnpj = ?", Integer.class, cnpj);
        Integer perfis = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico pp JOIN professor p ON p.id_professor = pp.professor_id WHERE p.cnpj = ?",
                Integer.class, cnpj);

        assertThat(usuarios).isZero();
        assertThat(professores).isZero();
        assertThat(perfis).isZero();
    }
}
