package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.shared.email.EmailMessage;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.support.AbstractApiIntegrationTest;

import tools.jackson.databind.JsonNode;

class EncerrarContaApiIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO = "/api/v1/account/encerramento";
    private static final String CAMINHO_EXPORTACAO = "/api/v1/account/exportacao";

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private br.com.compasso.application.usecase.EncerrarContaUseCase encerrarContaUseCase;

    @org.springframework.test.context.bean.override.mockito.MockitoSpyBean
    private org.springframework.security.core.session.SessionRegistry sessionRegistry;

    @Test
    void semSessao_retorna401() throws Exception {
        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), csrf(), null)
                .andExpect(status().isUnauthorized());
    }

    @Test
    void senhaInvalida_retorna403() throws Exception {
        ContaTeste conta = contaAutenticada();
        MvcResult resultado = postJson(CAMINHO, Map.of("senha", "errada", "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isForbidden())
                .andReturn();

        var body = objectMapper.readTree(resultado.getResponse().getContentAsString());
        assertThat(body.get("code").asText()).isEqualTo(ErrorCodes.FORBIDDEN);
        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE email = ?", Boolean.class, conta.email());
        assertThat(encerrada).isFalse();
    }

    @Test
    void confirmacaoAusenteOuFalsa_retorna400() throws Exception {
        ContaTeste conta = contaAutenticada();
        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", false), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void aceiteLegalPendente_permiteEncerramento() throws Exception {
        ContaTeste conta = contaAutenticada();
        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());
    }

    @Test
    void encerraContaAnonimizaDadosRemoveTokensPerfilEInvalidaSessao() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, conta.email());
        UUID professorId = jdbcTemplate.queryForObject("SELECT id_professor FROM professor WHERE id_usuario = ?",
                UUID.class, usuarioId);

        // cria aluno ativo com aula futura e cobrança pendente vinculada + cobrança paga preservada,
        // aluno inativo (não deve repetir RF15) e aluno já anonimizado
        UUID alunoAtivo = criarAluno(conta, "Aluno Ativo", true);
        UUID alunoInativo = criarAluno(conta, "Aluno Inativo", true);
        postJson("/api/v1/alunos/" + alunoInativo + "/inativacao", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isOk());
        UUID alunoAnonimizado = criarAluno(conta, "Aluno Anon", true);
        postJson("/api/v1/alunos/" + alunoAnonimizado + "/anonimizacao",
                Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        // plano, aula futura agendada e cobrança pendente vinculada à aula (RF15) + cobrança paga preservada
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        UUID planoId = criarPlanoPorAula(conta, alunoAtivo, modalidadeId);
        UUID aulaFuturaId = criarAulaFuturaAgendada(professorId, alunoAtivo, modalidadeId, planoId);
        UUID cobrancaPendenteId = criarCobrancaPendente(professorId, alunoAtivo, planoId, aulaFuturaId);
        UUID aulaPassadaId = criarAulaPassada(professorId, alunoAtivo, modalidadeId, planoId);
        UUID cobrancaPagaId = criarCobrancaPaga(professorId, alunoAtivo, planoId, aulaPassadaId);

        // perfil público e analytics
        jdbcTemplate.update("""
                INSERT INTO perfil_publico (id_perfil, professor_id, slug, titulo, apresentacao, whatsapp_numero,
                    whatsapp_mensagem, mostrar_valores, publicado, publicado_em, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, ?, ?, false, true, now(), now(), now())
                ON CONFLICT (professor_id) DO UPDATE SET slug = EXCLUDED.slug, publicado = true
                """, UUID.randomUUID(), professorId, "slug-" + UUID.randomUUID().toString().substring(0, 12),
                "Titulo", "Apresentacao", "11999999999", "Oi");
        UUID perfilId = jdbcTemplate.queryForObject("SELECT id_perfil FROM perfil_publico WHERE professor_id = ?",
                UUID.class, professorId);
        jdbcTemplate.update("""
                INSERT INTO evento_analytics (id_evento, professor_id, perfil_id, tipo_evento, data_hora)
                VALUES (?, ?, ?, 'visualizacao', now())
                """, UUID.randomUUID(), professorId, perfilId);

        // token
        jdbcTemplate.update("""
                INSERT INTO token_conta (id_token, usuario_id, tipo, token_hash, expira_em, criado_em)
                VALUES (?, ?, 'recuperacao_senha', ?, now() + interval '1 hour', now())
                """, UUID.randomUUID(), usuarioId, "hash-" + UUID.randomUUID());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        // usuário encerrado e sem PII de credencial/email original
        Map<String, Object> usuario = jdbcTemplate.queryForMap(
                "SELECT email, senha_hash, ativo, encerrada_em, encerramento_solicitado_em, email_verificado_em, ultimo_acesso_em, tentativas_login, bloqueado_ate FROM usuario WHERE id_usuario = ?",
                usuarioId);
        assertThat((String) usuario.get("email")).isEqualTo("encerrado-" + usuarioId + "@conta-encerrada.invalid");
        assertThat((Boolean) usuario.get("ativo")).isFalse();
        assertThat(usuario.get("encerrada_em")).isNotNull();
        assertThat(usuario.get("encerramento_solicitado_em")).isNotNull();
        assertThat(usuario.get("email_verificado_em")).isNull();
        assertThat(usuario.get("ultimo_acesso_em")).isNull();
        assertThat(((Number) usuario.get("tentativas_login")).intValue()).isZero();
        assertThat(usuario.get("bloqueado_ate")).isNull();

        Map<String, Object> professor = jdbcTemplate.queryForMap(
                "SELECT nome, razao_social, cnpj, email_contato, telefone_contato, instagram_url FROM professor WHERE id_usuario = ?",
                usuarioId);
        assertThat(professor.get("nome")).isEqualTo("Professor encerrado");
        assertThat(professor.get("razao_social")).isEqualTo("Conta encerrada");
        assertThat((String) professor.get("email_contato")).isNull();
        assertThat((String) professor.get("telefone_contato")).isNull();
        assertThat((String) professor.get("instagram_url")).isNull();
        String cnpj = (String) professor.get("cnpj");
        assertThat(cnpj).hasSize(14);
        assertThat(cnpj).isEqualTo(professorId.toString().replace("-", "").substring(0, 12).toUpperCase() + "00");

        // alunos anonimizados
        Integer naoAnonimizados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM aluno WHERE professor_id = ? AND anonimizado_em IS NULL", Integer.class, professorId);
        assertThat(naoAnonimizados).isZero();

        // perfil, tokens, analytics removidos
        Integer perfis = jdbcTemplate.queryForObject("SELECT count(*) FROM perfil_publico WHERE professor_id = ?",
                Integer.class, professorId);
        Integer tokens = jdbcTemplate.queryForObject("SELECT count(*) FROM token_conta WHERE usuario_id = ?",
                Integer.class, usuarioId);
        Integer eventos = jdbcTemplate.queryForObject("SELECT count(*) FROM evento_analytics WHERE professor_id = ?",
                Integer.class, professorId);
        assertThat(perfis).isZero();
        assertThat(tokens).isZero();
        assertThat(eventos).isZero();

        // aceites legais preservados como evidência mínima (versão/data), sem PII adicional
        Integer aceites = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM aceite_documento_legal WHERE usuario_id = ?", Integer.class, usuarioId);
        assertThat(aceites).isGreaterThan(0);

        // registros financeiros preservados sem identificação (cobranças ainda existem)
        Integer cobrancas = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM pagamento WHERE professor_id = ?", Integer.class, professorId);
        assertThat(cobrancas).isGreaterThanOrEqualTo(2);

        // RF15 aplicado ao aluno ativo durante o encerramento: aula futura cancelada, cobrança pendente vinculada cancelada,
        // cobrança paga preservada e plano encerrado.
        assertThat(jdbcTemplate.queryForObject("SELECT status FROM aula WHERE id_aula = ?", String.class, aulaFuturaId))
                .isEqualTo("cancelada");
        assertThat(jdbcTemplate.queryForObject("SELECT status FROM pagamento WHERE id_pagamento = ?", String.class,
                cobrancaPendenteId)).isEqualTo("cancelado");
        Map<String, Object> cobrancaPaga = jdbcTemplate.queryForMap(
                "SELECT status, data_pagamento, forma_pagamento FROM pagamento WHERE id_pagamento = ?", cobrancaPagaId);
        assertThat(cobrancaPaga.get("status")).isEqualTo("pago");
        assertThat(cobrancaPaga.get("data_pagamento")).isNotNull();
        assertThat(cobrancaPaga.get("forma_pagamento")).isEqualTo("pix");
        assertThat(jdbcTemplate.queryForObject("SELECT encerrado_em IS NOT NULL FROM plano_pagamento WHERE id_plano = ?",
                Boolean.class, planoId)).isTrue();

        // aluno já inativo antes do encerramento: permanece anonimizado sem replay de RF15
        assertThat(jdbcTemplate.queryForObject("SELECT anonimizado_em IS NOT NULL FROM aluno WHERE id_aluno = ?",
                Boolean.class, alunoInativo)).isTrue();

        // sessão atual inválida
        getJson("/api/v1/auth/me", conta.sessao()).andExpect(status().isUnauthorized());
    }

    @Test
    void alunoJaInativo_naoRepeteEfeitosDeInativacaoDuranteEncerramento() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, conta.email());
        UUID professorId = jdbcTemplate.queryForObject("SELECT id_professor FROM professor WHERE id_usuario = ?",
                UUID.class, usuarioId);

        UUID alunoInativo = criarAluno(conta, "Aluno Inativo", true);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        UUID planoId = criarPlanoPorAula(conta, alunoInativo, modalidadeId);
        UUID aulaFuturaId = criarAulaFuturaAgendada(professorId, alunoInativo, modalidadeId, planoId);
        criarCobrancaPendente(professorId, alunoInativo, planoId, aulaFuturaId);

        postJson("/api/v1/alunos/" + alunoInativo + "/inativacao", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        String statusAulaAntes = jdbcTemplate.queryForObject("SELECT status FROM aula WHERE id_aula = ?",
                String.class, aulaFuturaId);
        java.sql.Timestamp inativadoEmAntes = jdbcTemplate.queryForObject(
                "SELECT inativado_em FROM aluno WHERE id_aluno = ?", java.sql.Timestamp.class, alunoInativo);
        assertThat(statusAulaAntes).isEqualTo("cancelada");
        assertThat(inativadoEmAntes).isNotNull();

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        assertThat(jdbcTemplate.queryForObject("SELECT status FROM aula WHERE id_aula = ?", String.class, aulaFuturaId))
                .isEqualTo("cancelada");
        assertThat(jdbcTemplate.queryForObject("SELECT inativado_em FROM aluno WHERE id_aluno = ?",
                java.sql.Timestamp.class, alunoInativo)).isEqualTo(inativadoEmAntes);
        assertThat(jdbcTemplate.queryForObject("SELECT anonimizado_em IS NOT NULL FROM aluno WHERE id_aluno = ?",
                Boolean.class, alunoInativo)).isTrue();
    }

    @Test
    void contaEncerradaNaoPodeAutenticarNovamente() throws Exception {
        ContaTeste conta = contaAutenticada();
        String email = conta.email();
        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        Csrf novoCsrf = csrf();
        postJson("/api/v1/auth/login", Map.of("email", email, "senha", SENHA_PADRAO), novoCsrf, null)
                .andExpect(status().isUnauthorized());
    }

    @Test
    void segundaTentativa_retorna409() throws Exception {
        ContaTeste conta = contaAutenticada();
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, conta.email());
        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> encerrarContaUseCase.encerrar(usuarioId, SENHA_PADRAO))
                .isInstanceOf(br.com.compasso.shared.error.ApiException.class)
                .satisfies(ex -> assertThat(((br.com.compasso.shared.error.ApiException) ex).code())
                        .isEqualTo(ErrorCodes.CONFLICT));
    }

    @Test
    void naoAfetaDadosDeOutroProfessor() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);

        UUID usuarioB = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, contaB.email());
        UUID professorB = jdbcTemplate.queryForObject("SELECT id_professor FROM professor WHERE id_usuario = ?",
                UUID.class, usuarioB);
        UUID alunoB = criarAluno(contaB, "Aluno B", true);
        UUID modalidadeB = criarModalidade(professorB, "Modalidade B");
        UUID planoB = criarPlanoMensal(contaB, alunoB, modalidadeB);
        UUID cobrancaB = criarCobrancaPendente(professorB, alunoB, planoB, null);
        jdbcTemplate.update("""
                INSERT INTO perfil_publico (id_perfil, professor_id, slug, titulo, apresentacao, whatsapp_numero,
                    whatsapp_mensagem, mostrar_valores, publicado, publicado_em, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, ?, ?, false, true, now(), now(), now())
                ON CONFLICT (professor_id) DO UPDATE SET slug = EXCLUDED.slug, publicado = true
                """, UUID.randomUUID(), professorB, "slug-b-" + UUID.randomUUID().toString().substring(0, 12),
                "Titulo B", "Apresentacao B", "11999999999", "Oi");
        jdbcTemplate.update("""
                INSERT INTO token_conta (id_token, usuario_id, tipo, token_hash, expira_em, criado_em)
                VALUES (?, ?, 'recuperacao_senha', ?, now() + interval '1 hour', now())
                """, UUID.randomUUID(), usuarioB, "hash-b-" + UUID.randomUUID());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), contaA.csrf(), contaA.sessao())
                .andExpect(status().isNoContent());

        // conta B segue ativa e dados intactos (RF45)
        getJson("/api/v1/auth/me", contaB.sessao()).andExpect(status().isOk());
        assertThat(jdbcTemplate.queryForObject("SELECT nome FROM aluno WHERE id_aluno = ?", String.class, alunoB))
                .isEqualTo("Aluno B");
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM pagamento WHERE id_pagamento = ?", Integer.class, cobrancaB))
                .isEqualTo(1);
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, professorB))
                .isEqualTo(1);
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM token_conta WHERE usuario_id = ?", Integer.class, usuarioB))
                .isGreaterThan(0);
    }

    @Test
    void falhaNaInvalidacaoDeSessoesNaoImpedeTentativaDeEmailDeConfirmacao() throws Exception {
        ContaTeste conta = contaAutenticada();
        UUID usuarioId = jdbcTemplate.queryForObject(
                "SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, conta.email());

        doThrow(new RuntimeException("falha simulada no SessionRegistry"))
                .when(sessionRegistry).getAllPrincipals();
        clearInvocations(emailSender);

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        verify(emailSender).enviar(any(EmailMessage.class));

        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
        assertThat(encerrada).isTrue();
    }

    @Test
    void falhaNoEnvioDeEmailNaoReverteEncerramentoERemoveEmail() throws Exception {
        ContaTeste conta = contaAutenticada();
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, conta.email());

        doThrow(new RuntimeException("smtp indisponível")).when(emailSender).enviar(any(EmailMessage.class));
        clearInvocations(emailSender);

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
        assertThat(encerrada).isTrue();
        String email = jdbcTemplate.queryForObject("SELECT email FROM usuario WHERE id_usuario = ?",
                String.class, usuarioId);
        assertThat(email).isEqualTo("encerrado-" + usuarioId + "@conta-encerrada.invalid");
        verify(emailSender).enviar(any(EmailMessage.class));
    }

    @Test
    void emailDeConfirmacaoEhEnviadoAposCommitESemEmailOriginalNoBanco() throws Exception {
        ContaTeste conta = contaAutenticada();
        String emailOriginal = conta.email();
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, emailOriginal);
        final boolean[] encerradaNoEnvio = {false};
        final String[] emailNoBancoNoEnvio = {null};
        final String[] destinatario = {null};
        clearInvocations(emailSender);

        doAnswer(inv -> {
            Boolean encerrada = jdbcTemplate.queryForObject(
                    "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
            encerradaNoEnvio[0] = Boolean.TRUE.equals(encerrada);
            emailNoBancoNoEnvio[0] = jdbcTemplate.queryForObject(
                    "SELECT email FROM usuario WHERE id_usuario = ?", String.class, usuarioId);
            br.com.compasso.shared.email.EmailMessage mensagem = inv.getArgument(0);
            destinatario[0] = mensagem.destinatario();
            return null;
        }).when(emailSender).enviar(any(br.com.compasso.shared.email.EmailMessage.class));

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        assertThat(encerradaNoEnvio[0]).isTrue();
        assertThat(emailNoBancoNoEnvio[0]).isEqualTo("encerrado-" + usuarioId + "@conta-encerrada.invalid");
        assertThat(emailNoBancoNoEnvio[0]).isNotEqualTo(emailOriginal);
        assertThat(destinatario[0]).isEqualTo(emailOriginal);
        verify(emailSender, org.mockito.Mockito.times(1)).enviar(any(br.com.compasso.shared.email.EmailMessage.class));
    }

    @Test
    void falhaNoCallbackPosCommit_naoMantemEmailOriginalNoBanco() throws Exception {
        ContaTeste conta = contaAutenticada();
        String emailOriginal = conta.email();
        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, emailOriginal);

        org.mockito.Mockito.doThrow(new RuntimeException("falha pós-commit"))
                .when(sessionRegistry).getAllSessions(any(), anyBoolean());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        String emailNoBanco = jdbcTemplate.queryForObject("SELECT email FROM usuario WHERE id_usuario = ?",
                String.class, usuarioId);
        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
        assertThat(encerrada).isTrue();
        assertThat(emailNoBanco).isEqualTo("encerrado-" + usuarioId + "@conta-encerrada.invalid");
        assertThat(emailNoBanco).isNotEqualTo(emailOriginal);
    }

    @Test
    void invalidaTodasSessoesDoUsuarioEExpiraCookie() throws Exception {
        ContaTeste conta = contaAutenticada();
        Csrf csrf2 = csrf();
        SessaoAutenticada segunda = login(conta.email(), SENHA_PADRAO, csrf2);
        aceitarDocumentosLegais(conta);

        MvcResult resultado = postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent())
                .andReturn();

        String setCookie = resultado.getResponse().getHeader("Set-Cookie");
        assertThat(setCookie).contains("JSESSIONID=");
        assertThat(setCookie).contains("Max-Age=0");

        getJson("/api/v1/auth/me", conta.sessao()).andExpect(status().isUnauthorized());
        getJson("/api/v1/auth/me", segunda.sessao()).andExpect(status().isUnauthorized());
    }

    @Test
    void encerraContaComPlanoIniciadoEPlanoFuturoPreservandoIntegridade() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, conta.email());
        UUID professorId = jdbcTemplate.queryForObject("SELECT id_professor FROM professor WHERE id_usuario = ?",
                UUID.class, usuarioId);

        UUID alunoIniciado = criarAluno(conta, "Aluno Iniciado", true);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        UUID planoIniciado = criarPlanoMensal(conta, alunoIniciado, modalidadeId);

        UUID alunoFuturo = criarAluno(conta, "Aluno Futuro", true);
        java.time.LocalDate inicioFuturo = java.time.LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo")).plusDays(15);
        String respostaPlanoFuturo = postJson("/api/v1/alunos/" + alunoFuturo + "/planos", Map.of(
                "modalidadeId", modalidadeId.toString(),
                "frequenciaCobranca", "MENSAL",
                "valor", "120.00",
                "duracaoMinutos", 60,
                "diaVencimento", Math.min(inicioFuturo.getDayOfMonth(), 28),
                "inicioEm", inicioFuturo.toString()), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID planoFuturo = UUID.fromString(objectMapper.readTree(respostaPlanoFuturo).get("id").asText());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        assertThat(jdbcTemplate.queryForObject(
                "SELECT encerrado_em IS NOT NULL FROM plano_pagamento WHERE id_plano = ?", Boolean.class, planoIniciado))
                .isTrue();
        Map<String, Object> planoFuturoDb = jdbcTemplate.queryForMap(
                "SELECT inicio_em, encerrado_em FROM plano_pagamento WHERE id_plano = ?", planoFuturo);
        assertThat(planoFuturoDb.get("encerrado_em")).isNotNull();
        java.sql.Date inicioEm = (java.sql.Date) planoFuturoDb.get("inicio_em");
        java.sql.Date encerradoEm = (java.sql.Date) planoFuturoDb.get("encerrado_em");
        assertThat(encerradoEm.toLocalDate()).isEqualTo(inicioEm.toLocalDate());
        assertThat(encerradoEm.toLocalDate()).isEqualTo(inicioFuturo);

        // RF44/RF15: alunos ativos são inativados e depois anonimizados no encerramento da conta.
        assertThat(jdbcTemplate.queryForObject(
                "SELECT anonimizado_em IS NOT NULL FROM aluno WHERE id_aluno = ?", Boolean.class, alunoIniciado))
                .isTrue();
        assertThat(jdbcTemplate.queryForObject(
                "SELECT anonimizado_em IS NOT NULL FROM aluno WHERE id_aluno = ?", Boolean.class, alunoFuturo))
                .isTrue();

        assertThat(jdbcTemplate.queryForObject(
                "SELECT count(*) FROM plano_pagamento WHERE professor_id = ? AND encerrado_em IS NULL",
                Integer.class, professorId)).isZero();
    }

    private UUID criarAluno(ContaTeste conta, String nome, boolean comNascimento) throws Exception {
        Map<String, Object> corpo = new java.util.HashMap<>();
        corpo.put("nome", nome);
        corpo.put("telefone", "11999999999");
        corpo.put("email", nome.toLowerCase().replace(" ", "") + "@exemplo.test");
        corpo.put("dataNascimento", "2000-01-01");
        String resposta = postJson("/api/v1/alunos", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode json = objectMapper.readTree(resposta);
        return UUID.fromString(json.get("id").asText());
    }

    private UUID criarModalidade(UUID professorId, String nome) {
        UUID modalidadeId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula
                    (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, NULL, 60, NULL, TRUE)
                """, modalidadeId, professorId, nome);
        return modalidadeId;
    }

    private UUID criarPlanoMensal(ContaTeste conta, UUID alunoId, UUID modalidadeId) throws Exception {
        String resposta = postJson("/api/v1/alunos/" + alunoId + "/planos", Map.of(
                "modalidadeId", modalidadeId.toString(),
                "frequenciaCobranca", "MENSAL",
                "valor", "100.00",
                "duracaoMinutos", 60,
                "diaVencimento", 10,
                "inicioEm", "2026-01-01"), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(resposta).get("id").asText());
    }

    private UUID criarPlanoPorAula(ContaTeste conta, UUID alunoId, UUID modalidadeId) throws Exception {
        String resposta = postJson("/api/v1/alunos/" + alunoId + "/planos", Map.of(
                "modalidadeId", modalidadeId.toString(),
                "frequenciaCobranca", "POR_AULA",
                "valor", "80.00",
                "duracaoMinutos", 60,
                "prazoVencimentoDias", 7,
                "inicioEm", "2026-01-01"), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(resposta).get("id").asText());
    }

    private UUID criarAulaFuturaAgendada(UUID professorId, UUID alunoId, UUID modalidadeId, UUID planoId) {
        UUID aulaId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO aula (id_aula, professor_id, aluno_id, modalidade_id, plano_id, inicio_em, fim_em, status,
                    observacoes, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, now() + interval '7 days', now() + interval '7 days' + interval '1 hour',
                    'agendada', 'observacao pessoal', now(), now())
                """, aulaId, professorId, alunoId, modalidadeId, planoId);
        return aulaId;
    }

    private UUID criarCobrancaPendente(UUID professorId, UUID alunoId, UUID planoId, UUID aulaId) {
        UUID cobrancaId = UUID.randomUUID();
        java.math.BigDecimal valor = jdbcTemplate.queryForObject("SELECT valor FROM plano_pagamento WHERE id_plano = ?",
                java.math.BigDecimal.class, planoId);
        if (aulaId != null) {
            jdbcTemplate.update("""
                    INSERT INTO pagamento (id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor, vencimento_em,
                        periodo_inicio, periodo_fim, status, descricao, criado_em, atualizado_em)
                    SELECT ?, ?, ?, ?, ?, ?,
                        ((a.inicio_em AT TIME ZONE 'America/Sao_Paulo')::date + p.prazo_vencimento_dias),
                        (a.inicio_em AT TIME ZONE 'America/Sao_Paulo')::date,
                        (a.inicio_em AT TIME ZONE 'America/Sao_Paulo')::date,
                        'pendente', 'descrição', now(), now()
                    FROM aula a
                    JOIN plano_pagamento p ON p.id_plano = ?
                    WHERE a.id_aula = ?
                    """, cobrancaId, professorId, alunoId, planoId, aulaId, valor, planoId, aulaId);
        } else {
            jdbcTemplate.update("""
                    INSERT INTO pagamento (id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor, vencimento_em,
                        periodo_inicio, periodo_fim, status, descricao, criado_em, atualizado_em)
                    VALUES (?, ?, ?, ?, ?, ?, '2026-02-10', '2026-02-01', '2026-02-28', 'pendente', 'descrição', now(), now())
                    """, cobrancaId, professorId, alunoId, planoId, aulaId, valor);
        }
        return cobrancaId;
    }

    private UUID criarAulaPassada(UUID professorId, UUID alunoId, UUID modalidadeId, UUID planoId) {
        UUID aulaId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO aula (id_aula, professor_id, aluno_id, modalidade_id, plano_id, inicio_em, fim_em, status,
                    observacoes, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, now() - interval '30 days', now() - interval '30 days' + interval '1 hour',
                    'dada', 'obs passada', now(), now())
                """, aulaId, professorId, alunoId, modalidadeId, planoId);
        return aulaId;
    }

    private UUID criarCobrancaPaga(UUID professorId, UUID alunoId, UUID planoId, UUID aulaId) {
        UUID cobrancaId = UUID.randomUUID();
        java.math.BigDecimal valor = jdbcTemplate.queryForObject("SELECT valor FROM plano_pagamento WHERE id_plano = ?",
                java.math.BigDecimal.class, planoId);
        jdbcTemplate.update("""
                INSERT INTO pagamento (id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor, vencimento_em,
                    periodo_inicio, periodo_fim, status, data_pagamento, forma_pagamento, descricao, criado_em, atualizado_em)
                SELECT ?, ?, ?, ?, ?, ?,
                    ((a.inicio_em AT TIME ZONE 'America/Sao_Paulo')::date + p.prazo_vencimento_dias),
                    (a.inicio_em AT TIME ZONE 'America/Sao_Paulo')::date,
                    (a.inicio_em AT TIME ZONE 'America/Sao_Paulo')::date,
                    'pago',
                    ((a.inicio_em AT TIME ZONE 'America/Sao_Paulo')::date),
                    'pix', 'paga', now(), now()
                FROM aula a
                JOIN plano_pagamento p ON p.id_plano = ?
                WHERE a.id_aula = ?
                """, cobrancaId, professorId, alunoId, planoId, aulaId, valor, planoId, aulaId);
        return cobrancaId;
    }
}
