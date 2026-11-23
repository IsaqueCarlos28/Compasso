package br.com.compasso.application.exportacao;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import br.com.compasso.aluno.dto.AlunoExportacaoDados;
import br.com.compasso.application.dto.ExportacaoContaArquivo;
import br.com.compasso.financeiro.dto.CobrancaExportacaoDados;
import br.com.compasso.financeiro.dto.PlanoPagamentoExportacaoDados;
import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.professor.dto.ProfessorExportacaoDados;

class ExportacaoContaCsvSerializerTest {

    private final ExportacaoContaCsvSerializer serializer = new ExportacaoContaCsvSerializer();

    @Test
    void cabecalhoTem39ColunasNaOrdemAprovada() {
        String csv = csv(professor(), "conta@exemplo.test", List.of(), List.of(), List.of());
        String[] linhas = csv.split("\r\n", -1);
        String cabecalho = linhas[0].substring(1); // remove BOM
        assertThat(cabecalho.split(",", -1)).containsExactly(
                "tipoRegistro", "professorId", "usuarioId", "alunoId", "planoId", "cobrancaId", "aulaId",
                "nome", "razaoSocial", "cnpj", "emailAcesso", "emailContato", "telefoneContato", "instagramUrl",
                "telefone", "email", "dataNascimento", "observacoes", "responsavelNome", "responsavelContato",
                "responsavelInformadoEm", "ativo", "inativadoEm", "anonimizadoEm", "periodicidade", "valor",
                "diaVencimento", "prazoVencimentoDias", "inicioEm", "encerradoEm", "vencimentoEm",
                "periodoInicio", "periodoFim", "dataPagamento", "status", "formaPagamento", "descricao",
                "criadoEm", "atualizadoEm");
    }

    @Test
    void geraBomUtf8CrlfEQuatroTiposDeRegistro() {
        ExportacaoContaArquivo arquivo = serializer.serializar(
                professor(), "conta@exemplo.test",
                List.of(alunoAtivo()),
                List.of(planoMensal()),
                List.of(cobrancaPaga()),
                Instant.parse("2026-11-23T15:00:00Z"));

        assertThat(arquivo.nomeArquivo()).isEqualTo("compasso-exportacao-conta-20261123.csv");
        byte[] bytes = arquivo.conteudo();
        assertThat(bytes[0]).isEqualTo((byte) 0xEF);
        assertThat(bytes[1]).isEqualTo((byte) 0xBB);
        assertThat(bytes[2]).isEqualTo((byte) 0xBF);

        String csv = new String(bytes, StandardCharsets.UTF_8);
        assertThat(csv).contains("\r\n");
        assertThat(csv).doesNotContain("\n\n");
        String[] linhas = csv.substring(1).split("\r\n");
        assertThat(linhas).hasSize(5);
        assertThat(linhas[1]).startsWith("PROFESSOR_CONTA,");
        assertThat(linhas[2]).startsWith("ALUNO,");
        assertThat(linhas[3]).startsWith("PLANO_PAGAMENTO,");
        assertThat(linhas[4]).startsWith("PAGAMENTO,");
        for (String linha : linhas) {
            assertThat(linha.split(",", -1)).hasSize(39);
        }
    }

    @Test
    void formataNulosDatasInstantesEnumsEMonetarios() {
        AlunoExportacaoDados aluno = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                "Aluno", null, null, null, null, null, null, null,
                false, null, Instant.parse("2026-11-20T12:00:00.123456Z"),
                Instant.parse("2026-02-01T12:00:00Z"), Instant.parse("2026-11-20T12:00:00Z"));
        PlanoPagamentoExportacaoDados plano = new PlanoPagamentoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000004"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                PeriodicidadePlano.POR_AULA, new BigDecimal("120.50"), null, 2,
                LocalDate.parse("2026-03-01"), null,
                Instant.parse("2026-03-01T12:00:00Z"), Instant.parse("2026-11-20T12:00:00Z"));
        CobrancaExportacaoDados cobranca = new CobrancaExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000005"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000004"),
                null, new BigDecimal("120.50"),
                LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"),
                null, CobrancaStatus.PENDENTE, null, null,
                Instant.parse("2026-11-01T12:00:00Z"), Instant.parse("2026-11-10T12:00:00Z"));

        String csv = csv(professor(), "conta@exemplo.test", List.of(aluno), List.of(plano), List.of(cobranca));
        String[] linhas = csv.substring(1).split("\r\n");

        String[] alunoCols = linhas[2].split(",", -1);
        assertThat(alunoCols[14]).isEmpty(); // telefone nulo
        assertThat(alunoCols[16]).isEmpty(); // dataNascimento nula
        assertThat(alunoCols[21]).isEqualTo("false");
        assertThat(alunoCols[23]).isEqualTo("2026-11-20T12:00:00.123456Z");

        String[] planoCols = linhas[3].split(",", -1);
        assertThat(planoCols[24]).isEqualTo("POR_AULA");
        assertThat(planoCols[25]).isEqualTo("120.50");
        assertThat(planoCols[26]).isEmpty();
        assertThat(planoCols[27]).isEqualTo("2");

        String[] pagCols = linhas[4].split(",", -1);
        assertThat(pagCols[6]).isEmpty(); // aulaId nula
        assertThat(pagCols[33]).isEmpty(); // dataPagamento nula
        assertThat(pagCols[34]).isEqualTo("PENDENTE");
        assertThat(pagCols[36]).isEmpty(); // descricao nula
        assertThat(csv).doesNotContain(",null,");
        assertThat(csv).doesNotContain(",null\r\n");
    }

    @Test
    void neutralizaFormulaEmCamposTextuaisAntesDoEscaping() {
        AlunoExportacaoDados aluno = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                " =SUM(A1:A2)", "11999990000", "aluno@exemplo.test",
                LocalDate.parse("2010-05-20"), "@malicioso",
                "\t+cmd", " -referencia", Instant.parse("2026-01-01T00:00:00Z"),
                true, null, null, Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));

        String csv = csv(professor(), "conta@exemplo.test", List.of(aluno), List.of(), List.of());
        String linhaAluno = csv.substring(1).split("\r\n")[2];
        assertThat(linhaAluno).contains("' =SUM(A1:A2)");
        assertThat(linhaAluno).contains("'@malicioso");
        assertThat(linhaAluno).contains("'\t+cmd");
        assertThat(linhaAluno).contains("' -referencia");

        // Neutralização antes do escaping RFC 4180: '=1,2' vira campo citado "'=1,2"
        AlunoExportacaoDados aluno2 = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                "=1,2", "11999990000", "aluno@exemplo.test", null, "=a\"b",
                null, null, null, true, null, null,
                Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));
        String csv2 = csv(professor(), "conta@exemplo.test", List.of(aluno2), List.of(), List.of());
        assertThat(csv2).contains("\"'=1,2\"");
        assertThat(csv2).contains("\"'=a\"\"b\"");
    }

    @Test
    void preservaValoresLegitimosENaoNeutralizaCamposCanonicos() {
        CobrancaExportacaoDados cobranca = new CobrancaExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000005"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000004"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000006"),
                new BigDecimal("0.00"),
                LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"),
                LocalDate.parse("2026-11-10"), CobrancaStatus.PAGO, "PIX", "Mensalidade",
                Instant.parse("2026-11-01T12:00:00Z"), Instant.parse("2026-11-10T12:00:00Z"));

        String csv = csv(professor(), "maria@exemplo.test", List.of(), List.of(), List.of(cobranca));
        String[] linhas = csv.substring(1).split("\r\n");
        String[] pagamento = linhas[2].split(",", -1);
        assertThat(pagamento[6]).isEqualTo("019b9f2d-0000-7000-8000-000000000006");
        assertThat(pagamento[25]).isEqualTo("0.00");
        assertThat(pagamento[34]).isEqualTo("PAGO");
        assertThat(pagamento[35]).isEqualTo("PIX");
        assertThat(pagamento[36]).isEqualTo("Mensalidade");
        assertThat(linhas[1]).contains("maria@exemplo.test");
    }

    @Test
    void escapaAspasVirgulasEQuebrasDeLinha() {
        AlunoExportacaoDados aluno = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                "Aluno", "11999990000", "aluno@exemplo.test",
                LocalDate.parse("2010-05-20"), "linha 1\nlinha \"2\", fim",
                null, null, null, true, null, null,
                Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));

        String csv = csv(professor(), "conta@exemplo.test", List.of(aluno), List.of(), List.of());
        assertThat(csv).contains("\"linha 1\nlinha \"\"2\"\", fim\"");
    }

    @Test
    void nomeArquivoUsaDataCivilDeSaoPaulo() {
        assertThat(serializer.nomeArquivo(Instant.parse("2026-11-24T02:30:00Z")))
                .isEqualTo("compasso-exportacao-conta-20261123.csv");
        assertThat(serializer.nomeArquivo(Instant.parse("2026-11-23T03:00:00Z")))
                .isEqualTo("compasso-exportacao-conta-20261123.csv");
    }

    private String csv(ProfessorExportacaoDados professor, String emailAcesso,
            List<AlunoExportacaoDados> alunos, List<PlanoPagamentoExportacaoDados> planos,
            List<CobrancaExportacaoDados> cobrancas) {
        ExportacaoContaArquivo arquivo = serializer.serializar(professor, emailAcesso, alunos, planos, cobrancas,
                Instant.parse("2026-11-23T12:00:00Z"));
        return new String(arquivo.conteudo(), StandardCharsets.UTF_8);
    }

    private ProfessorExportacaoDados professor() {
        return new ProfessorExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000002"),
                "Maria Silva", "Escola Exemplo LTDA", "12345678000195",
                "contato@exemplo.test", "11999990000", "https://instagram.com/exemplo",
                Instant.parse("2026-01-10T12:00:00Z"), Instant.parse("2026-11-20T12:00:00Z"));
    }

    private AlunoExportacaoDados alunoAtivo() {
        return new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                "Aluno Exemplo", "11988887777", "aluno@exemplo.test",
                LocalDate.parse("2010-05-20"), "Obs", null, null, null,
                true, null, null,
                Instant.parse("2026-02-01T12:00:00Z"), Instant.parse("2026-11-20T12:00:00Z"));
    }

    private PlanoPagamentoExportacaoDados planoMensal() {
        return new PlanoPagamentoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000004"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                PeriodicidadePlano.MENSAL, new BigDecimal("150.00"), 5, null,
                LocalDate.parse("2026-03-01"), null,
                Instant.parse("2026-03-01T12:00:00Z"), Instant.parse("2026-11-20T12:00:00Z"));
    }

    private CobrancaExportacaoDados cobrancaPaga() {
        return new CobrancaExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000005"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000004"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000006"),
                new BigDecimal("150.00"),
                LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"),
                LocalDate.parse("2026-11-10"), CobrancaStatus.PAGO, "PIX", "Mensalidade",
                Instant.parse("2026-11-01T12:00:00Z"), Instant.parse("2026-11-10T12:00:00Z"));
    }
}
