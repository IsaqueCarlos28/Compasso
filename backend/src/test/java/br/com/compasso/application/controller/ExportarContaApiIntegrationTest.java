package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.repository.AlunoRepository;
import br.com.compasso.financeiro.entity.Cobranca;
import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.entity.PlanoPagamento;
import br.com.compasso.financeiro.repository.CobrancaRepository;
import br.com.compasso.financeiro.repository.PlanoPagamentoRepository;
import br.com.compasso.professor.repository.ProfessorRepository;
import br.com.compasso.usuario.repository.UsuarioRepository;
import br.com.compasso.support.AbstractApiIntegrationTest;

class ExportarContaApiIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO = "/api/v1/account/exportacao";

    @Autowired
    private AlunoRepository alunoRepository;
    @Autowired
    private PlanoPagamentoRepository planoPagamentoRepository;
    @Autowired
    private CobrancaRepository cobrancaRepository;
    @Autowired
    private ProfessorRepository professorRepository;
    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private br.com.compasso.pagina_publica.repository.ModalidadeAulaRepository modalidadeAulaRepository;

    @Test
    void semSessao_retorna401() throws Exception {
        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO), csrf(), null)
                .andExpect(status().isUnauthorized());
    }

    @Test
    void senhaInvalida_retorna403ProblemDetail() throws Exception {
        ContaTeste conta = contaComAceite();

        MvcResult resultado = postJson(CAMINHO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                .andExpect(status().isForbidden())
                .andReturn();

        assertThat(resultado.getResponse().getContentType()).contains("application/problem+json");
        var body = json(resultado);
        assertThat(body.get("status").asInt()).isEqualTo(403);
        assertThat(body.get("code").asText()).isEqualTo("FORBIDDEN");
    }

    @Test
    void senhaValida_retornaCsvComContratoESemMutacao() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID usuarioId = usuarioRepository.findByEmail(conta.email()).orElseThrow().getId();
        UUID professorId = professorRepository.findByIdUsuario(usuarioId).orElseThrow().getId();
        Aluno aluno = alunoRepository.save(new Aluno(professorId, "Aluno Export", "11999990000",
                LocalDate.of(2000, 1, 1), "aluno@exemplo.test", "obs", null, null, null));
        br.com.compasso.pagina_publica.entity.ModalidadeAula modalidade = modalidadeAulaRepository.save(
                new br.com.compasso.pagina_publica.entity.ModalidadeAula(professorId, "Modalidade", null, 60, null, true));
        PlanoPagamento plano = planoPagamentoRepository.save(new PlanoPagamento(professorId, aluno.getId(),
                modalidade.getId(), 60, PeriodicidadePlano.MENSAL, new BigDecimal("150.00"), LocalDate.of(2026, 1, 1), 10, null));
        Cobranca cobranca = cobrancaRepository.save(new Cobranca(professorId, aluno.getId(), plano.getId(), null,
                new BigDecimal("150.00"), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 1),
                LocalDate.of(2026, 1, 31), CobrancaStatus.PENDENTE));

        long alunosAntes = alunoRepository.count();
        long planosAntes = planoPagamentoRepository.count();
        long cobrancasAntes = cobrancaRepository.count();

        MvcResult resultado = postJson(CAMINHO, Map.of("senha", SENHA_PADRAO), conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        assertThat(resultado.getResponse().getContentType()).isEqualTo("text/csv;charset=UTF-8");
        String disposition = resultado.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION);
        assertThat(disposition).contains("attachment;");
        assertThat(disposition).containsPattern("compasso-exportacao-conta-\\d{8}\\.csv");

        byte[] bytes = resultado.getResponse().getContentAsByteArray();
        assertThat(bytes[0]).isEqualTo((byte) 0xEF);
        assertThat(bytes[1]).isEqualTo((byte) 0xBB);
        assertThat(bytes[2]).isEqualTo((byte) 0xBF);

        String csv = new String(bytes, StandardCharsets.UTF_8);
        String[] linhas = csv.substring(1).split("\r\n");
        assertThat(linhas[0]).startsWith("tipoRegistro,professorId,usuarioId");
        assertThat(linhas[0].split(",", -1)).hasSize(39);
        assertThat(csv).contains("PROFESSOR_CONTA");
        assertThat(csv).contains("ALUNO");
        assertThat(csv).contains("PLANO_PAGAMENTO");
        assertThat(csv).contains("PAGAMENTO");
        assertThat(csv).contains(aluno.getId().toString());
        assertThat(csv).contains(plano.getId().toString());
        assertThat(csv).contains(cobranca.getId().toString());

        assertThat(alunoRepository.count()).isEqualTo(alunosAntes);
        assertThat(planoPagamentoRepository.count()).isEqualTo(planosAntes);
        assertThat(cobrancaRepository.count()).isEqualTo(cobrancasAntes);
    }

    @Test
    void csrfAusenteOuInvalido_retornaBloqueio() throws Exception {
        ContaTeste conta = contaComAceite();

        mockMvc.perform(post(CAMINHO)
                .session(conta.sessao())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("senha", SENHA_PADRAO))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post(CAMINHO)
                .session(conta.sessao())
                .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", "cookie-token"))
                .header("X-XSRF-TOKEN", "header-diferente")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("senha", SENHA_PADRAO))))
                .andExpect(status().isForbidden());
    }

    @Test
    void aceiteLegalPendente_permiteExportacao() throws Exception {
        ContaTeste conta = contaAutenticada(); // sem aceite

        postJson(CAMINHO, Map.of("senha", SENHA_PADRAO), conta.csrf(), conta.sessao())
                .andExpect(status().isOk());
    }

    @Test
    void acceptIncompativel_retorna406ProblemDetail() throws Exception {
        ContaTeste conta = contaComAceite();

        MvcResult resultado = mockMvc.perform(post(CAMINHO)
                .session(conta.sessao())
                .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()))
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("senha", SENHA_PADRAO))))
                .andExpect(status().isNotAcceptable())
                .andReturn();

        assertThat(resultado.getResponse().getContentType()).contains("application/problem+json");
        var body = json(resultado);
        assertThat(body.get("status").asInt()).isEqualTo(406);
        assertThat(body.get("code").asText()).isEqualTo("NOT_ACCEPTABLE");
    }

    @Test
    void naoExpoeDadosDeOutroProfessor() throws Exception {
        ContaTeste contaA = contaComAceite();
        ContaTeste contaB = contaComAceite();

        UUID usuarioA = usuarioRepository.findByEmail(contaA.email()).orElseThrow().getId();
        UUID usuarioB = usuarioRepository.findByEmail(contaB.email()).orElseThrow().getId();
        UUID professorA = professorRepository.findByIdUsuario(usuarioA).orElseThrow().getId();
        UUID professorB = professorRepository.findByIdUsuario(usuarioB).orElseThrow().getId();

        Aluno alunoB = alunoRepository.save(new Aluno(professorB, "Aluno B", "11999990000",
                LocalDate.of(2000, 1, 1), "b@exemplo.test", null, null, null, null));

        MvcResult resultado = postJson(CAMINHO, Map.of("senha", SENHA_PADRAO), contaA.csrf(), contaA.sessao())
                .andExpect(status().isOk())
                .andReturn();

        String csv = new String(resultado.getResponse().getContentAsByteArray(), StandardCharsets.UTF_8);
        assertThat(csv).contains(professorA.toString());
        assertThat(csv).doesNotContain(professorB.toString());
        assertThat(csv).doesNotContain(alunoB.getId().toString());
        assertThat(csv).doesNotContain("Aluno B");
        assertThat(csv).doesNotContain(contaB.email());
    }

    private ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }
}
