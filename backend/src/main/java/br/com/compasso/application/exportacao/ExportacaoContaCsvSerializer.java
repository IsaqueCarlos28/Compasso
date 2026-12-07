package br.com.compasso.application.exportacao;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Component;

import br.com.compasso.aluno.dto.AlunoExportacaoDados;
import br.com.compasso.application.dto.ExportacaoContaArquivo;
import br.com.compasso.financeiro.dto.CobrancaExportacaoDados;
import br.com.compasso.financeiro.dto.PlanoPagamentoExportacaoDados;
import br.com.compasso.professor.dto.ProfessorExportacaoDados;

/**
 * Serializa a exportação de conta RF44 em um único CSV.
 *
 * <p>Contrato: UTF-8 com BOM, vírgula, CRLF, RFC 4180, cabeçalho fixo de 39 colunas.
 * Neutralização de CSV Injection aplicada apenas a campos textuais, antes do escaping
 * RFC 4180; campos canônicos tipados (UUID, booleano, data, instante, enum, decimal, inteiro)
 * não são neutralizados. Não há garantia universal contra todos os vetores de planilhas.</p>
 */
@Component
public class ExportacaoContaCsvSerializer {

    static final String BOM_UTF8 = "\uFEFF";
    static final String TERMINADOR_LINHA = "\r\n";
    static final ZoneId ZONA_NOME_ARQUIVO = ZoneId.of("America/Sao_Paulo");
    private static final char DELIMITADOR = ',';
    private static final String GATILHOS_FORMULA = "=+-@\t";

    static final List<String> CABECALHO = List.of(
            "tipoRegistro", "professorId", "usuarioId", "alunoId", "planoId", "cobrancaId", "aulaId",
            "nome", "razaoSocial", "cnpj", "emailAcesso", "emailContato", "telefoneContato", "instagramUrl",
            "telefone", "email", "dataNascimento", "observacoes", "responsavelNome", "responsavelContato",
            "responsavelInformadoEm", "ativo", "inativadoEm", "anonimizadoEm", "periodicidade", "valor",
            "diaVencimento", "prazoVencimentoDias", "inicioEm", "encerradoEm", "vencimentoEm",
            "periodoInicio", "periodoFim", "dataPagamento", "status", "formaPagamento", "descricao",
            "criadoEm", "atualizadoEm");

    public ExportacaoContaArquivo serializar(ProfessorExportacaoDados professor, String emailAcesso,
            List<AlunoExportacaoDados> alunos, List<PlanoPagamentoExportacaoDados> planos,
            List<CobrancaExportacaoDados> cobrancas, Instant momentoGeracao) {
        StringBuilder csv = new StringBuilder();
        csv.append(BOM_UTF8);
        escreverLinha(csv, CABECALHO);

        escreverLinha(csv, linhaProfessor(professor, emailAcesso));
        for (AlunoExportacaoDados aluno : alunos) {
            escreverLinha(csv, linhaAluno(aluno));
        }
        for (PlanoPagamentoExportacaoDados plano : planos) {
            escreverLinha(csv, linhaPlano(plano));
        }
        for (CobrancaExportacaoDados cobranca : cobrancas) {
            escreverLinha(csv, linhaCobranca(cobranca));
        }

        String nomeArquivo = nomeArquivo(momentoGeracao);
        return new ExportacaoContaArquivo(nomeArquivo, csv.toString().getBytes(StandardCharsets.UTF_8));
    }

    String nomeArquivo(Instant momentoGeracao) {
        String data = DateTimeFormatter.BASIC_ISO_DATE.format(momentoGeracao.atZone(ZONA_NOME_ARQUIVO).toLocalDate());
        return "compasso-exportacao-conta-" + data + ".csv";
    }

    List<String> linhaProfessor(ProfessorExportacaoDados p, String emailAcesso) {
        return colunas(
                texto("PROFESSOR_CONTA"),
                uuid(p.id()),
                uuid(p.idUsuario()),
                vazio(), vazio(), vazio(), vazio(),
                texto(p.nome()),
                texto(p.razaoSocial()),
                texto(p.cnpj()),
                texto(emailAcesso),
                texto(p.emailContato()),
                texto(p.telefoneContato()),
                texto(p.instagramUrl()),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(), vazio(),
                instante(p.criadoEm()),
                instante(p.atualizadoEm()));
    }

    List<String> linhaAluno(AlunoExportacaoDados a) {
        return colunas(
                texto("ALUNO"),
                uuid(a.professorId()),
                vazio(),
                uuid(a.id()),
                vazio(), vazio(), vazio(),
                texto(a.nome()),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                texto(a.telefone()),
                texto(a.email()),
                data(a.dataNascimento()),
                texto(a.observacoes()),
                texto(a.responsavelNome()),
                texto(a.responsavelContato()),
                instante(a.responsavelInformadoEm()),
                bool(a.ativo()),
                instante(a.inativadoEm()),
                instante(a.anonimizadoEm()),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                instante(a.criadoEm()),
                instante(a.atualizadoEm()));
    }

    List<String> linhaPlano(PlanoPagamentoExportacaoDados p) {
        return colunas(
                texto("PLANO_PAGAMENTO"),
                uuid(p.professorId()),
                vazio(),
                uuid(p.alunoId()),
                uuid(p.id()),
                vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(),
                enumValor(p.frequenciaCobranca() == null ? null : p.frequenciaCobranca().name()),
                decimal(p.valor()),
                inteiro(p.diaVencimento()),
                inteiro(p.prazoVencimentoDias()),
                data(p.inicioEm()),
                data(p.encerradoEm()),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                instante(p.criadoEm()),
                instante(p.atualizadoEm()));
    }

    List<String> linhaCobranca(CobrancaExportacaoDados c) {
        return colunas(
                texto("PAGAMENTO"),
                uuid(c.professorId()),
                vazio(),
                uuid(c.alunoId()),
                uuid(c.planoId()),
                uuid(c.id()),
                uuid(c.aulaId()),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(), vazio(), vazio(),
                vazio(), vazio(), vazio(), vazio(),
                vazio(),
                decimal(c.valor()),
                vazio(), vazio(), vazio(), vazio(),
                data(c.vencimentoEm()),
                data(c.periodoInicio()),
                data(c.periodoFim()),
                data(c.dataPagamento()),
                enumValor(c.status() == null ? null : c.status().name()),
                texto(c.formaPagamento()),
                texto(c.descricao()),
                instante(c.criadoEm()),
                instante(c.atualizadoEm()));
    }

    private List<String> colunas(String... valores) {
        if (valores.length != CABECALHO.size()) {
            throw new IllegalArgumentException(
                    "Linha RF44 deve ter " + CABECALHO.size() + " colunas, mas teve " + valores.length);
        }
        return List.of(valores);
    }

    void escreverLinha(StringBuilder csv, List<String> valores) {
        if (valores.size() != CABECALHO.size()) {
            throw new IllegalArgumentException(
                    "Linha RF44 deve ter " + CABECALHO.size() + " colunas, mas teve " + valores.size());
        }
        for (int i = 0; i < valores.size(); i++) {
            if (i > 0) {
                csv.append(DELIMITADOR);
            }
            csv.append(escaparRfc4180(valores.get(i)));
        }
        csv.append(TERMINADOR_LINHA);
    }

    String escaparRfc4180(String valor) {
        if (valor == null || valor.isEmpty()) {
            return "";
        }
        boolean precisaAspas = valor.indexOf(DELIMITADOR) >= 0
                || valor.indexOf('"') >= 0
                || valor.indexOf('\n') >= 0
                || valor.indexOf('\r') >= 0;
        if (!precisaAspas) {
            return valor;
        }
        return '"' + valor.replace("\"", "\"\"") + '"';
    }

    /**
     * Neutraliza fórmula em campo textual antes do escaping RFC 4180. Inspeciona o
     * primeiro code point significativo, ignorando espaços Unicode (isWhitespace/isSpaceChar),
     * controles ISO e caracteres Unicode FORMAT anteriores, exceto gatilhos perigosos.
     * Não é garantia universal para todos os produtos de planilha.
     */
    String neutralizarTexto(String valor) {
        if (valor == null || valor.isEmpty()) {
            return "";
        }
        for (int i = 0; i < valor.length(); ) {
            int codePoint = valor.codePointAt(i);
            if (GATILHOS_FORMULA.indexOf(codePoint) >= 0) {
                return "'" + valor;
            }
            if (Character.isWhitespace(codePoint) || Character.isSpaceChar(codePoint)
                    || Character.isISOControl(codePoint) || Character.getType(codePoint) == Character.FORMAT) {
                i += Character.charCount(codePoint);
                continue;
            }
            return valor;
        }
        return valor;
    }

    String texto(String valor) {
        if (valor == null) {
            return "";
        }
        return neutralizarTexto(valor);
    }

    String uuid(UUID valor) {
        return valor == null ? "" : valor.toString();
    }

    String data(LocalDate valor) {
        return valor == null ? "" : valor.toString();
    }

    String instante(Instant valor) {
        return valor == null ? "" : valor.toString();
    }

    String decimal(BigDecimal valor) {
        if (valor == null) {
            return "";
        }
        return valor.setScale(2, RoundingMode.UNNECESSARY).toPlainString();
    }

    String inteiro(Integer valor) {
        return valor == null ? "" : valor.toString();
    }

    String bool(boolean valor) {
        return Boolean.toString(valor);
    }

    String enumValor(String valor) {
        return valor == null ? "" : valor;
    }

    String vazio() {
        return "";
    }
}
