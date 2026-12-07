package br.com.compasso.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.FlywayException;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.Test;

/**
 * Valida a migration V10 nos caminhos exigidos: banco vazio até a última
 * versão, banco já na V9 recebendo apenas a V10 e falha segura (rollback)
 * quando existem aulas com fim_em nulo antes da V10.
 */
class MigrationV10Test extends AbstractApiIntegrationTest {

    @Test
    void v10AplicaDesdeBancoVazioESobreBancoNaV9() throws Exception {
        String adminUrl = POSTGRES.getJdbcUrl();
        String usuario = POSTGRES.getUsername();
        String senha = POSTGRES.getPassword();
        String nomeBanco = novoNomeDeBanco();
        String url = urlDoBanco(adminUrl, nomeBanco);

        criarBanco(adminUrl, usuario, senha, nomeBanco);
        try {
            // Banco vazio até a V9: a coluna ainda aceita nulo.
            migrar(url, usuario, senha, "9");
            assertThat(anulabilidadeFimEm(url, usuario, senha)).isEqualTo("YES");

            // V9 -> V10: apenas a restrição de não nulabilidade é aplicada.
            migrar(url, usuario, senha, null);
            assertThat(anulabilidadeFimEm(url, usuario, senha)).isEqualTo("NO");
        } finally {
            removerBanco(adminUrl, usuario, senha, nomeBanco);
        }
    }

    @Test
    void v10FalhaComRollbackQuandoExisteAulaComFimEmNulo() throws Exception {
        String adminUrl = POSTGRES.getJdbcUrl();
        String usuario = POSTGRES.getUsername();
        String senha = POSTGRES.getPassword();
        String nomeBanco = novoNomeDeBanco();
        String url = urlDoBanco(adminUrl, nomeBanco);

        criarBanco(adminUrl, usuario, senha, nomeBanco);
        try {
            migrar(url, usuario, senha, "9");
            assertThat(anulabilidadeFimEm(url, usuario, senha)).isEqualTo("YES");

            UUID aulaId = inserirAulaValidaEAnularFim(url, usuario, senha);

            assertThat(contar(url, usuario, senha,
                    "SELECT COUNT(*) FROM aula WHERE id_aula = '" + aulaId + "' AND fim_em IS NULL"))
                    .isEqualTo(1);

            // A V10 deve falhar e reverter a transação inteira no PostgreSQL.
            Throwable falha = catchThrowable(() -> migrar(url, usuario, senha, null));
            assertThat(falha).isInstanceOf(FlywayException.class);
            assertThat(mensagens(falha)).anyMatch(mensagem -> mensagem.contains("fim_em"));

            // Nenhuma alteração parcial: schema, dados e histórico na V9.
            assertThat(anulabilidadeFimEm(url, usuario, senha)).isEqualTo("YES");
            assertThat(contar(url, usuario, senha,
                    "SELECT COUNT(*) FROM aula WHERE id_aula = '" + aulaId + "' AND fim_em IS NULL"))
                    .isEqualTo(1);
            assertThat(contar(url, usuario, senha,
                    "SELECT COUNT(*) FROM flyway_schema_history WHERE success AND version = '9'"))
                    .isEqualTo(1);
            assertThat(contar(url, usuario, senha,
                    "SELECT COUNT(*) FROM flyway_schema_history WHERE success AND version = '10'"))
                    .isZero();
        } finally {
            removerBanco(adminUrl, usuario, senha, nomeBanco);
        }
    }

    private String novoNomeDeBanco() {
        return "v10_" + UUID.randomUUID().toString().replace("-", "");
    }

    private String urlDoBanco(String adminUrl, String nomeBanco) {
        String urlSemQuery = adminUrl.split("\\?")[0];
        String sufixoQuery = adminUrl.substring(urlSemQuery.length());
        String base = urlSemQuery.substring(0, urlSemQuery.lastIndexOf('/'));
        return base + "/" + nomeBanco + sufixoQuery;
    }

    private void criarBanco(String adminUrl, String usuario, String senha, String nomeBanco) throws Exception {
        try (Connection conexao = DriverManager.getConnection(adminUrl, usuario, senha);
                Statement comando = conexao.createStatement()) {
            comando.execute("CREATE DATABASE " + nomeBanco);
        }
    }

    private void removerBanco(String adminUrl, String usuario, String senha, String nomeBanco) throws Exception {
        try (Connection conexao = DriverManager.getConnection(adminUrl, usuario, senha);
                Statement comando = conexao.createStatement()) {
            comando.execute("DROP DATABASE IF EXISTS " + nomeBanco + " WITH (FORCE)");
        }
    }

    private void migrar(String url, String usuario, String senha, String versaoAlvo) {
        var configuracao = Flyway.configure().dataSource(url, usuario, senha);
        if (versaoAlvo != null) {
            configuracao = configuracao.target(MigrationVersion.fromVersion(versaoAlvo));
        }
        configuracao.load().migrate();
    }

    /**
     * Insere professor, aluno, modalidade, plano e aula válidos na V9 e então
     * anula fim_em enquanto a coluna ainda permite nulo.
     */
    private UUID inserirAulaValidaEAnularFim(String url, String usuario, String senha) throws Exception {
        UUID usuarioId = UUID.randomUUID();
        UUID professorId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        UUID modalidadeId = UUID.randomUUID();
        UUID planoId = UUID.randomUUID();
        UUID aulaId = UUID.randomUUID();
        long sufixo = Math.abs(ThreadLocalRandom.current().nextLong() % 100_000_000_000_000L);
        String email = "v10+" + usuarioId + "@teste.local";
        String cnpj = String.format("%014d", sufixo);

        try (Connection conexao = DriverManager.getConnection(url, usuario, senha)) {
            conexao.setAutoCommit(true);
            executar(conexao, "INSERT INTO usuario (id_usuario, email, senha_hash) VALUES (?, ?, ?)",
                    usuarioId, email, "hash");
            executar(conexao, """
                    INSERT INTO professor (id_professor, id_usuario, nome, razao_social, cnpj)
                    VALUES (?, ?, ?, ?, ?)
                    """, professorId, usuarioId, "Professor V10", "Razao V10", cnpj);
            executar(conexao, """
                    INSERT INTO aluno (id_aluno, professor_id, nome, telefone, data_nascimento)
                    VALUES (?, ?, ?, ?, DATE '1990-01-01')
                    """, alunoId, professorId, "Aluno V10", "11999999999");
            executar(conexao, """
                    INSERT INTO modalidade_aula (id_modalidade, professor_id, nome)
                    VALUES (?, ?, ?)
                    """, modalidadeId, professorId, "Piano V10");
            executar(conexao, """
                    INSERT INTO plano_pagamento
                        (id_plano, professor_id, aluno_id, modalidade_id, duracao_minutos,
                         frequencia_cobranca, valor, prazo_vencimento_dias, inicio_em)
                    VALUES (?, ?, ?, ?, 60, 'por_aula', 100.00, 0, DATE '2026-01-01')
                    """, planoId, professorId, alunoId, modalidadeId);
            executar(conexao, """
                    INSERT INTO aula
                        (id_aula, professor_id, aluno_id, modalidade_id, plano_id, inicio_em, fim_em, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'agendada')
                    """, aulaId, professorId, alunoId, modalidadeId, planoId,
                    Timestamp.from(Instant.parse("2026-02-10T13:00:00Z")),
                    Timestamp.from(Instant.parse("2026-02-10T14:00:00Z")));
            executar(conexao, "UPDATE aula SET fim_em = NULL WHERE id_aula = ?", aulaId);
        }
        return aulaId;
    }

    private void executar(Connection conexao, String sql, Object... parametros) throws Exception {
        try (PreparedStatement comando = conexao.prepareStatement(sql)) {
            for (int i = 0; i < parametros.length; i++) {
                comando.setObject(i + 1, parametros[i]);
            }
            comando.executeUpdate();
        }
    }

    private long contar(String url, String usuario, String senha, String sql) throws Exception {
        try (Connection conexao = DriverManager.getConnection(url, usuario, senha);
                Statement comando = conexao.createStatement();
                ResultSet resultado = comando.executeQuery(sql)) {
            assertThat(resultado.next()).isTrue();
            return resultado.getLong(1);
        }
    }

    private List<String> mensagens(Throwable falha) {
        List<String> mensagens = new ArrayList<>();
        for (Throwable atual = falha; atual != null; atual = atual.getCause()) {
            if (atual.getMessage() != null) {
                mensagens.add(atual.getMessage());
            }
        }
        return mensagens;
    }

    private String anulabilidadeFimEm(String url, String usuario, String senha) throws Exception {        try (Connection conexao = DriverManager.getConnection(url, usuario, senha);
                Statement comando = conexao.createStatement();
                ResultSet resultado = comando.executeQuery("""
                        SELECT is_nullable
                          FROM information_schema.columns
                         WHERE table_schema = 'public'
                           AND table_name = 'aula'
                           AND column_name = 'fim_em'
                        """)) {
            assertThat(resultado.next()).isTrue();
            return resultado.getString(1);
        }
    }
}
