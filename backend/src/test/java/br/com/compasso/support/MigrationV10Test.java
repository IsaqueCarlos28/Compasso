package br.com.compasso.support;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.UUID;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.Test;

/**
 * Valida a migration V10 nos dois caminhos exigidos: banco vazio até a última
 * versão e banco já na V9 recebendo apenas a V10.
 */
class MigrationV10Test extends AbstractApiIntegrationTest {

    @Test
    void v10AplicaDesdeBancoVazioESobreBancoNaV9() throws Exception {
        String adminUrl = POSTGRES.getJdbcUrl();
        String usuario = POSTGRES.getUsername();
        String senha = POSTGRES.getPassword();
        String urlSemQuery = adminUrl.split("\\?")[0];
        String sufixoQuery = adminUrl.substring(urlSemQuery.length());
        String base = urlSemQuery.substring(0, urlSemQuery.lastIndexOf('/'));
        String nomeBanco = "v10_" + UUID.randomUUID().toString().replace("-", "");
        String url = base + "/" + nomeBanco + sufixoQuery;

        try (Connection conexao = DriverManager.getConnection(adminUrl, usuario, senha);
                Statement comando = conexao.createStatement()) {
            comando.execute("CREATE DATABASE " + nomeBanco);
        }

        try {
            // Banco vazio até a V9: a coluna ainda aceita nulo.
            Flyway.configure()
                    .dataSource(url, usuario, senha)
                    .target(MigrationVersion.fromVersion("9"))
                    .load()
                    .migrate();
            assertThat(anulabilidadeFimEm(url, usuario, senha)).isEqualTo("YES");

            // V9 -> V10: apenas a restrição de não nulabilidade é aplicada.
            Flyway.configure()
                    .dataSource(url, usuario, senha)
                    .load()
                    .migrate();
            assertThat(anulabilidadeFimEm(url, usuario, senha)).isEqualTo("NO");
        } finally {
            try (Connection conexao = DriverManager.getConnection(adminUrl, usuario, senha);
                    Statement comando = conexao.createStatement()) {
                comando.execute("DROP DATABASE IF EXISTS " + nomeBanco + " WITH (FORCE)");
            }
        }
    }

    private String anulabilidadeFimEm(String url, String usuario, String senha) throws Exception {
        try (Connection conexao = DriverManager.getConnection(url, usuario, senha);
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
