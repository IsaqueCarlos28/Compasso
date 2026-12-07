package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import br.com.compasso.application.usecase.AnonimizarAlunoUseCase;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.pagina_publica.service.PerfilPublicoService;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.service.TokenContaService;
import br.com.compasso.usuario.service.UsuarioService;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class EncerrarContaAtomicidadeIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO = "/api/v1/account/encerramento";

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoSpyBean
    private ProfessorService professorService;

    @MockitoSpyBean
    private AnonimizarAlunoUseCase anonimizarAlunoUseCase;

    @MockitoSpyBean
    private FinanceiroService financeiroService;

    @MockitoSpyBean
    private TokenContaService tokenContaService;

    @MockitoSpyBean
    private PerfilPublicoService perfilPublicoService;

    @MockitoSpyBean
    private UsuarioService usuarioService;

    @AfterEach
    void restaurarSpies() {
        doCallRealMethod().when(professorService).anonimizarParaEncerramento(any());
        doCallRealMethod().when(anonimizarAlunoUseCase).anonimizar(any(), any(), any());
        doCallRealMethod().when(financeiroService).cancelarCobrancasPendentesPorAulasParaInativacao(any(), any(), any());
        doCallRealMethod().when(financeiroService).encerrarPlanoAtivoParaInativacao(any(), any(), any());
        doCallRealMethod().when(tokenContaService).removerTodosPorUsuario(any());
        doCallRealMethod().when(perfilPublicoService).removerPorProfessorId(any());
        doCallRealMethod().when(usuarioService).gerarSenhaInutilizavel();
    }

    @Test
    void falhaDuranteAnonimizacaoDeAluno_reverteTudo() throws Exception {
        Cenario c = prepararCenario();
        doThrow(new RuntimeException("falha aluno")).when(anonimizarAlunoUseCase).anonimizar(any(), any(), any());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta().csrf(), c.conta().sessao())
                .andExpect(status().is5xxServerError());

        assertSemEncerramentoParcial(c);
    }

    @Test
    void falhaDuranteTratamentoFinanceiro_reverteTudo() throws Exception {
        Cenario c = prepararCenario();
        doThrow(new RuntimeException("falha financeiro")).when(financeiroService)
                .cancelarCobrancasPendentesPorAulasParaInativacao(any(), any(), any());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta().csrf(), c.conta().sessao())
                .andExpect(status().is5xxServerError());

        assertSemEncerramentoParcial(c);
    }

    @Test
    void falhaDuranteEncerramentoDePlano_reverteTudo() throws Exception {
        Cenario c = prepararCenario();
        doThrow(new RuntimeException("falha encerramento plano")).when(financeiroService)
                .encerrarPlanoAtivoParaInativacao(any(), any(), any());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta().csrf(), c.conta().sessao())
                .andExpect(status().is5xxServerError());

        assertSemEncerramentoParcial(c);
        Integer planosEncerrados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM plano_pagamento WHERE professor_id = ? AND encerrado_em IS NOT NULL",
                Integer.class, c.professorId());
        assertThat(planosEncerrados).isZero();
    }

    @Test
    void falhaDuranteRemocaoDeTokens_reverteTudo() throws Exception {
        Cenario c = prepararCenario();
        doThrow(new RuntimeException("falha tokens")).when(tokenContaService).removerTodosPorUsuario(any());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta().csrf(), c.conta().sessao())
                .andExpect(status().is5xxServerError());

        assertSemEncerramentoParcial(c);
    }

    @Test
    void falhaDuranteRemocaoDePerfil_reverteTudo() throws Exception {
        Cenario c = prepararCenario();
        doThrow(new RuntimeException("falha perfil")).when(perfilPublicoService).removerPorProfessorId(any());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta().csrf(), c.conta().sessao())
                .andExpect(status().is5xxServerError());

        assertSemEncerramentoParcial(c);
    }

    @Test
    void falhaDuranteDestinacaoDoProfessor_reverteTudo() throws Exception {
        Cenario c = prepararCenario();
        doThrow(new RuntimeException("falha professor")).when(professorService).anonimizarParaEncerramento(any());

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta().csrf(), c.conta().sessao())
                .andExpect(status().is5xxServerError());

        assertSemEncerramentoParcial(c);
    }

    @Test
    void falhaAntesDoCommitNaEtapaFinal_reverteTudo() throws Exception {
        Cenario c = prepararCenario();
        doThrow(new RuntimeException("falha final")).when(usuarioService).gerarSenhaInutilizavel();

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta().csrf(), c.conta().sessao())
                .andExpect(status().is5xxServerError());

        assertSemEncerramentoParcial(c);
    }

    private Cenario prepararCenario() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        UUID usuarioId = jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, conta.email());
        UUID professorId = jdbcTemplate.queryForObject("SELECT id_professor FROM professor WHERE id_usuario = ?",
                UUID.class, usuarioId);

        UUID alunoAtivo = criarAluno(conta, "Aluno Ativo");
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        UUID planoId = criarPlanoMensal(conta, alunoAtivo, modalidadeId);
        criarCobrancaPendente(professorId, alunoAtivo, planoId);

        jdbcTemplate.update("""
                INSERT INTO perfil_publico (id_perfil, professor_id, slug, titulo, apresentacao, whatsapp_numero,
                    whatsapp_mensagem, mostrar_valores, publicado, publicado_em, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, ?, ?, false, true, now(), now(), now())
                ON CONFLICT (professor_id) DO UPDATE SET slug = EXCLUDED.slug, publicado = true
                """, UUID.randomUUID(), professorId, "slug-rb-" + UUID.randomUUID().toString().substring(0, 12),
                "Titulo", "Apresentacao", "11999999999", "Oi");
        UUID perfilId = jdbcTemplate.queryForObject("SELECT id_perfil FROM perfil_publico WHERE professor_id = ?",
                UUID.class, professorId);
        jdbcTemplate.update("""
                INSERT INTO evento_analytics (id_evento, professor_id, perfil_id, tipo_evento, data_hora)
                VALUES (?, ?, ?, 'visualizacao', now())
                """, UUID.randomUUID(), professorId, perfilId);
        jdbcTemplate.update("""
                INSERT INTO token_conta (id_token, usuario_id, tipo, token_hash, expira_em, criado_em)
                VALUES (?, ?, 'recuperacao_senha', ?, now() + interval '1 hour', now())
                """, UUID.randomUUID(), usuarioId, "hash-" + UUID.randomUUID());

        return new Cenario(conta, usuarioId, professorId, alunoAtivo);
    }

    private void assertSemEncerramentoParcial(Cenario c) throws Exception {
        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, c.usuarioId());
        assertThat(encerrada).as("usuario não deve estar encerrado").isFalse();

        String nomeProfessor = jdbcTemplate.queryForObject(
                "SELECT nome FROM professor WHERE id_usuario = ?", String.class, c.usuarioId());
        assertThat(nomeProfessor).as("professor não deve ser anonimizado").isNotEqualTo("Professor encerrado");

        Integer alunosNaoAnonimizados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM aluno WHERE professor_id = ? AND anonimizado_em IS NULL",
                Integer.class, c.professorId());
        assertThat(alunosNaoAnonimizados).as("alunos não devem ser anonimizados parcialmente").isGreaterThan(0);

        Integer tokens = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM token_conta WHERE usuario_id = ?", Integer.class, c.usuarioId());
        assertThat(tokens).as("tokens não devem ser removidos parcialmente").isGreaterThan(0);

        Integer perfis = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, c.professorId());
        assertThat(perfis).as("perfil não deve ser removido parcialmente").isGreaterThan(0);

        Integer eventos = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM evento_analytics WHERE professor_id = ?", Integer.class, c.professorId());
        assertThat(eventos).as("analytics não devem ser removidos parcialmente").isGreaterThan(0);

        getJson("/api/v1/auth/me", c.conta().sessao()).andExpect(status().isOk());
    }

    private UUID criarAluno(ContaTeste conta, String nome) throws Exception {
        Map<String, Object> corpo = new java.util.HashMap<>();
        corpo.put("nome", nome);
        corpo.put("telefone", "11999999999");
        corpo.put("email", nome.toLowerCase().replace(" ", "") + "@exemplo.test");
        corpo.put("dataNascimento", "2000-01-01");
        String resposta = postJson("/api/v1/alunos", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(resposta).get("id").asText());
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

    private void criarCobrancaPendente(UUID professorId, UUID alunoId, UUID planoId) {
        jdbcTemplate.update("""
                INSERT INTO pagamento (id_pagamento, professor_id, aluno_id, plano_id, valor, vencimento_em,
                    periodo_inicio, periodo_fim, status, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, 100.00, '2026-02-10', '2026-02-01', '2026-02-28', 'pendente', now(), now())
                """, UUID.randomUUID(), professorId, alunoId, planoId);
    }

    private record Cenario(ContaTeste conta, UUID usuarioId, UUID professorId, UUID alunoAtivo) {
    }
}
