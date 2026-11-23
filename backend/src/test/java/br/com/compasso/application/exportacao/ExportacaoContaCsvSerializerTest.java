package br.com.compasso.application.exportacao;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.StringReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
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

    @Test
    void neutralizaEspacosUnicodeECaracteresFormatAntesDeGatilhos() throws Exception {
        String nbsp = "\u00A0";
        String figureSpace = "\u2007";
        String narrowNbsp = "\u202F";
        String bomFormat = "\uFEFF"; // FORMAT char in content (not file BOM)
        AlunoExportacaoDados aluno = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                nbsp + "=SUM(A1)", narrowNbsp + "+1", figureSpace + "@cmd",
                LocalDate.parse("2010-05-20"), bomFormat + "-formula",
                null, null, null, true, null, null,
                Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));

        ExportacaoContaArquivo arquivo = serializer.serializar(professor(), "conta@exemplo.test",
                List.of(aluno), List.of(), List.of(), Instant.parse("2026-11-23T12:00:00Z"));
        String csv = new String(arquivo.conteudo(), StandardCharsets.UTF_8);
        CSVRecord registro = registroPorTipo(csv, "ALUNO");

        assertThat(registro.get("nome")).isEqualTo("'" + nbsp + "=SUM(A1)");
        assertThat(registro.get("telefone")).isEqualTo("'" + narrowNbsp + "+1");
        assertThat(registro.get("email")).isEqualTo("'" + figureSpace + "@cmd");
        assertThat(registro.get("observacoes")).isEqualTo("'" + bomFormat + "-formula");

        // valor persistido na projeção/record não é alterado pela serialização
        assertThat(aluno.nome()).isEqualTo(nbsp + "=SUM(A1)");
    }

    @Test
    void neutralizaFormulaAposCaractereFormatSuplementar() {
        int codePoint = 0xE0001; // LANGUAGE TAG, categoria FORMAT (Cf), suplementar
        assertThat(Character.getType(codePoint)).isEqualTo(Character.FORMAT);
        assertThat(Character.isSupplementaryCodePoint(codePoint)).isTrue();

        String formatSuplementar = new String(Character.toChars(codePoint));
        String valor = formatSuplementar + "=1+1";

        assertThat(serializer.neutralizarTexto(valor)).isEqualTo("'" + valor);
    }

    @Test
    void naoNeutralizaTextoComumAposCaractereFormatSuplementar() {
        int codePoint = 0xE0001; // LANGUAGE TAG, categoria FORMAT (Cf), suplementar
        assertThat(Character.getType(codePoint)).isEqualTo(Character.FORMAT);

        String formatSuplementar = new String(Character.toChars(codePoint));
        String valor = formatSuplementar + "texto comum";

        assertThat(serializer.neutralizarTexto(valor)).isEqualTo(valor);
    }

    @Test
    void preservaCaracteresSuplementaresNoConteudoExportado() throws Exception {
        String musicalSymbol = new String(Character.toChars(0x1D11E)); // MUSICAL SYMBOL G CLEF
        String valor = "nota " + musicalSymbol + " ok";
        AlunoExportacaoDados aluno = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                "Aluno", "11999990000", "aluno@exemplo.test",
                LocalDate.parse("2010-05-20"), valor,
                null, null, null, true, null, null,
                Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));

        String csv = csv(professor(), "conta@exemplo.test", List.of(aluno), List.of(), List.of());
        CSVRecord registro = registroPorTipo(csv, "ALUNO");

        assertThat(registro.get("observacoes")).isEqualTo(valor);
    }

    @Test
    void telefoneComMaisENaoRemoveProtecaoMasCamposCanonicosNaoSaoNeutralizados() throws Exception {
        AlunoExportacaoDados aluno = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                "Aluno", "+5511999990000", "aluno@exemplo.test",
                LocalDate.parse("2010-05-20"), null, null, null, null,
                true, null, null, Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));
        CobrancaExportacaoDados cobranca = new CobrancaExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000005"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000004"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000006"),
                new BigDecimal("-1.00"), // canônico: não deve receber prefixo de texto
                LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"),
                LocalDate.parse("2026-11-10"), CobrancaStatus.PAGO, "PIX", "ok",
                Instant.parse("2026-11-01T12:00:00Z"), Instant.parse("2026-11-10T12:00:00Z"));

        String csv = csv(professor(), "conta@exemplo.test", List.of(aluno), List.of(), List.of(cobranca));
        CSVRecord alunoRec = registroPorTipo(csv, "ALUNO");
        CSVRecord pagRec = registroPorTipo(csv, "PAGAMENTO");

        // Defesa mantida em campo textual, mesmo sendo telefone legítimo.
        assertThat(alunoRec.get("telefone")).isEqualTo("'+5511999990000");
        // Campos canônicos tipados permanecem canônicos.
        assertThat(pagRec.get("cobrancaId")).isEqualTo("019b9f2d-0000-7000-8000-000000000005");
        assertThat(pagRec.get("aulaId")).isEqualTo("019b9f2d-0000-7000-8000-000000000006");
        assertThat(pagRec.get("valor")).isEqualTo("-1.00");
        assertThat(pagRec.get("vencimentoEm")).isEqualTo("2026-11-10");
        assertThat(pagRec.get("criadoEm")).isEqualTo("2026-11-01T12:00:00Z");
        assertThat(pagRec.get("status")).isEqualTo("PAGO");
    }

    @Test
    void roundTripCsvComParserValidaEstruturaEEscaping() throws Exception {
        String observacao = "linha 1\r\nlinha \"2\", com vírgula; acento: café; unicode: \u2603";
        AlunoExportacaoDados aluno = new AlunoExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                "Aluno, \"Especial\"", "11999990000", "aluno@exemplo.test",
                LocalDate.parse("2010-05-20"), observacao,
                null, null, null, true, null, null,
                Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));

        CobrancaExportacaoDados cobrancaComLf = new CobrancaExportacaoDados(
                UUID.fromString("019b9f2d-0000-7000-8000-000000000005"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000001"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000003"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000004"),
                UUID.fromString("019b9f2d-0000-7000-8000-000000000006"),
                new BigDecimal("150.00"),
                LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"), LocalDate.parse("2026-11-10"),
                LocalDate.parse("2026-11-10"), CobrancaStatus.PAGO, "PIX", "linhaA\nlinhaB",
                Instant.parse("2026-11-01T12:00:00Z"), Instant.parse("2026-11-10T12:00:00Z"));

        ExportacaoContaArquivo arquivo = serializer.serializar(professor(), "conta@exemplo.test",
                List.of(aluno), List.of(planoMensal()), List.of(cobrancaComLf),
                Instant.parse("2026-11-23T12:00:00Z"));

        byte[] bytes = arquivo.conteudo();
        assertThat(bytes[0]).isEqualTo((byte) 0xEF);
        assertThat(bytes[1]).isEqualTo((byte) 0xBB);
        assertThat(bytes[2]).isEqualTo((byte) 0xBF);
        String csv = new String(bytes, StandardCharsets.UTF_8);
        assertThat(csv).contains("\r\n");

        List<CSVRecord> registros = parseCsv(csv);
        assertThat(registros).hasSize(4); // sem cabeçalho
        for (CSVRecord r : registros) {
            assertThat(r.size()).isEqualTo(39);
        }

        List<String> cabecalho = cabecalhoCsv(csv);
        assertThat(cabecalho).hasSize(39);
        assertThat(cabecalho.get(0)).isEqualTo("tipoRegistro");
        assertThat(cabecalho.get(38)).isEqualTo("atualizadoEm");

        CSVRecord alunoRec = registros.stream().filter(r -> "ALUNO".equals(r.get("tipoRegistro"))).findFirst().orElseThrow();
        assertThat(alunoRec.get("nome")).isEqualTo("Aluno, \"Especial\"");
        assertThat(alunoRec.get("observacoes")).isEqualTo(observacao);
        assertThat(alunoRec.get("alunoId")).isEqualTo("019b9f2d-0000-7000-8000-000000000003");

        CSVRecord pagRec = registros.stream().filter(r -> "PAGAMENTO".equals(r.get("tipoRegistro"))).findFirst().orElseThrow();
        assertThat(pagRec.get("descricao")).isEqualTo("linhaA\nlinhaB");

        // Quebra de linha interna não cria registro extra; vírgula/aspas não criam coluna extra.
        long totalLinhasLogicas = registros.size() + 1; // + header
        assertThat(totalLinhasLogicas).isEqualTo(5);
    }

    private List<CSVRecord> parseCsv(String csv) throws IOException {
        try (CSVParser parser = CSVFormat.RFC4180.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .build()
                .parse(new StringReader(semBom(csv)))) {
            return parser.getRecords();
        }
    }

    private List<String> cabecalhoCsv(String csv) throws IOException {
        try (CSVParser parser = CSVFormat.RFC4180.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .build()
                .parse(new StringReader(semBom(csv)))) {
            return parser.getHeaderNames();
        }
    }

    private CSVRecord registroPorTipo(String csv, String tipoRegistro) throws IOException {
        return parseCsv(csv).stream()
                .filter(r -> tipoRegistro.equals(r.get("tipoRegistro")))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Registro não encontrado: " + tipoRegistro));
    }

    private String semBom(String csv) {
        return csv != null && !csv.isEmpty() && csv.charAt(0) == '\uFEFF' ? csv.substring(1) : csv;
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
