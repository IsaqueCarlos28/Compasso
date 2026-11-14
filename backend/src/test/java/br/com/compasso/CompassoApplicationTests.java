package br.com.compasso;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.utility.DockerImageName;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
@SpringBootTest(properties = {
        "DB_URL=jdbc:postgresql://localhost:5432/compasso_test",
        "DB_USERNAME=test",
        "DB_PASSWORD=test",
        "spring.flyway.enabled=true"
})
class CompassoApplicationTests {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres =
            new PostgreSQLContainer(DockerImageName.parse(
                    System.getenv().getOrDefault("POSTGRES_TEST_IMAGE", "postgres:17.11-alpine")
            )).withInitScript("db/create-test-roles.sql");

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void contextLoads() {
    }

    @Test
    void migrationCreatesExpectedTablesAndView() {
        assertThat(tableExists("usuario")).isTrue();
        assertThat(tableExists("professor")).isTrue();
        assertThat(tableExists("sessao")).isTrue();
        assertThat(tableExists("versao_documento_legal")).isTrue();
        assertThat(tableExists("aceite_documento_legal")).isTrue();
        assertThat(tableExists("token_conta")).isTrue();
        assertThat(tableExists("aluno")).isTrue();
        assertThat(tableExists("modalidade_aula")).isTrue();
        assertThat(tableExists("aula")).isTrue();
        assertThat(tableExists("plano_pagamento")).isTrue();
        assertThat(tableExists("pagamento")).isTrue();
        assertThat(tableExists("perfil_publico")).isTrue();
        assertThat(tableExists("evento_analytics")).isTrue();

        Integer viewCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM information_schema.views
                WHERE table_schema = 'public'
                  AND table_name = 'vw_pagamento_situacao'
                """,
                Integer.class
        );

        assertThat(viewCount).isEqualTo(1);

        Integer indexCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM pg_indexes
                WHERE schemaname = 'public'
                  AND indexname IN (
                    'uq_plano_ativo_por_aluno',
                    'uq_pagamento_aluno_periodo_ativo',
                    'uq_pagamento_aula_ativo',
                    'idx_sessao_usuario',
                    'idx_aceite_usuario',
                    'idx_token_conta_usuario_tipo',
                    'idx_aluno_professor_ativo_nome',
                    'idx_aula_professor_inicio',
                    'idx_aula_aluno_inicio',
                    'idx_plano_professor_aluno',
                    'idx_pagamento_professor_status_vencimento',
                    'idx_pagamento_aluno_periodo',
                    'idx_evento_professor_data_hora'
                  )
                """,
                Integer.class
        );

        assertThat(indexCount).isEqualTo(13);
    }


    @Test
    void runtimeRoleHasOnlyApplicationDataPrivileges() {
        assertThat(hasPrivilege("public.usuario", "SELECT")).isTrue();
        assertThat(hasPrivilege("public.usuario", "INSERT")).isTrue();
        assertThat(hasPrivilege("public.usuario", "UPDATE")).isTrue();
        assertThat(hasPrivilege("public.usuario", "DELETE")).isTrue();
        assertThat(hasPrivilege("public.vw_pagamento_situacao", "SELECT")).isTrue();

        assertThat(jdbcTemplate.queryForObject(
                "SELECT has_schema_privilege('compasso_runtime', 'public', 'CREATE')",
                Boolean.class
        )).isFalse();

        assertThat(hasPrivilege("public.flyway_schema_history", "SELECT")).isFalse();

        jdbcTemplate.execute(
                "CREATE TABLE public.permission_future_test (id UUID PRIMARY KEY)"
        );
        try {
            assertThat(hasPrivilege("public.permission_future_test", "SELECT")).isTrue();
            assertThat(hasPrivilege("public.permission_future_test", "INSERT")).isTrue();
            assertThat(hasPrivilege("public.permission_future_test", "UPDATE")).isTrue();
            assertThat(hasPrivilege("public.permission_future_test", "DELETE")).isTrue();
        } finally {
            jdbcTemplate.execute("DROP TABLE public.permission_future_test");
        }
    }

    private boolean hasPrivilege(String table, String privilege) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT has_table_privilege('compasso_runtime', ?, ?)",
                Boolean.class,
                table,
                privilege
        ));
    }

    @Test
    void databaseRejectsRelationshipsAcrossDifferentProfessors() {
        UUID userA = uuid(1);
        UUID userB = uuid(2);
        UUID professorA = uuid(3);
        UUID professorB = uuid(4);
        UUID studentA = uuid(5);

        insertProfessor(userA, professorA, "prof-a@example.test", "00000000000001");
        insertProfessor(userB, professorB, "prof-b@example.test", "00000000000002");
        insertStudent(studentA, professorA);

        assertThatThrownBy(() -> jdbcTemplate.update(
                """
                INSERT INTO aula (id_aula, professor_id, aluno_id, inicio_em, status)
                VALUES (?, ?, ?, ?, 'agendada')
                """,
                uuid(6), professorB, studentA,
                Timestamp.from(Instant.parse("2026-11-12T12:00:00Z"))
        )).isInstanceOf(DataAccessException.class);
    }

    @Test
    void databaseRejectsCrossProfessorReferencesInPlansPaymentsAndAnalytics() {
        UUID userA = uuid(50);
        UUID userB = uuid(51);
        UUID professorA = uuid(52);
        UUID professorB = uuid(53);
        UUID studentA = uuid(54);
        UUID planA = uuid(55);
        UUID profileA = uuid(56);

        insertProfessor(userA, professorA, "prof-integrity-a@example.test", "00000000000007");
        insertProfessor(userB, professorB, "prof-integrity-b@example.test", "00000000000008");
        insertStudent(studentA, professorA);
        insertMonthlyPlan(planA, professorA, studentA);

        jdbcTemplate.update(
                """
                INSERT INTO perfil_publico (id_perfil, professor_id, slug)
                VALUES (?, ?, 'perfil-integridade-a')
                """,
                profileA, professorA
        );

        assertThatThrownBy(() -> insertMonthlyPlan(uuid(57), professorB, studentA))
                .isInstanceOf(DataAccessException.class);

        assertThatThrownBy(() -> jdbcTemplate.update(
                """
                INSERT INTO pagamento (
                    id_pagamento, professor_id, aluno_id, plano_id, valor,
                    vencimento_em, periodo_inicio, periodo_fim, status
                )
                VALUES (?, ?, ?, ?, 100.00, DATE '2026-01-10',
                        DATE '2026-01-01', DATE '2026-01-31', 'pendente')
                """,
                uuid(58), professorB, studentA, planA
        )).isInstanceOf(DataAccessException.class);

        assertThatThrownBy(() -> jdbcTemplate.update(
                """
                INSERT INTO evento_analytics (id_evento, professor_id, perfil_id, tipo_evento)
                VALUES (?, ?, ?, 'visualizacao')
                """,
                uuid(59), professorB, profileA
        )).isInstanceOf(DataAccessException.class);
    }

    @Test
    void canceledClassCannotReturnToAnotherStatus() {
        UUID user = uuid(10);
        UUID professor = uuid(11);
        UUID student = uuid(12);
        UUID lesson = uuid(13);

        insertProfessor(user, professor, "prof-cancel@example.test", "00000000000003");
        insertStudent(student, professor);

        jdbcTemplate.update(
                """
                INSERT INTO aula (id_aula, professor_id, aluno_id, inicio_em, status)
                VALUES (?, ?, ?, ?, 'cancelada')
                """,
                lesson, professor, student,
                Timestamp.from(Instant.parse("2026-11-12T12:00:00Z"))
        );

        assertThatThrownBy(() -> jdbcTemplate.update(
                "UPDATE aula SET status = 'agendada' WHERE id_aula = ?",
                lesson
        )).isInstanceOf(DataAccessException.class);
    }

    @Test
    void studentCannotHaveTwoActivePaymentPlans() {
        UUID user = uuid(20);
        UUID professor = uuid(21);
        UUID student = uuid(22);

        insertProfessor(user, professor, "prof-plan@example.test", "00000000000004");
        insertStudent(student, professor);
        insertMonthlyPlan(uuid(23), professor, student);

        assertThatThrownBy(() -> insertMonthlyPlan(uuid(24), professor, student))
                .isInstanceOf(DataAccessException.class);
    }

    @Test
    void activeMonthlyChargeCannotDuplicateTheSameStudentPeriod() {
        UUID user = uuid(40);
        UUID professor = uuid(41);
        UUID student = uuid(42);
        UUID plan = uuid(43);

        insertProfessor(user, professor, "prof-period@example.test", "00000000000006");
        insertStudent(student, professor);
        insertMonthlyPlan(plan, professor, student);
        insertPendingMonthlyPayment(uuid(44), professor, student, plan);

        assertThatThrownBy(() ->
                insertPendingMonthlyPayment(uuid(45), professor, student, plan))
                .isInstanceOf(DataAccessException.class);
    }

    @Test
    void overdueStatusIsCalculatedByTheDatabaseView() {
        UUID user = uuid(30);
        UUID professor = uuid(31);
        UUID student = uuid(32);
        UUID plan = uuid(33);
        UUID payment = uuid(34);

        insertProfessor(user, professor, "prof-payment@example.test", "00000000000005");
        insertStudent(student, professor);
        insertMonthlyPlan(plan, professor, student);

        jdbcTemplate.update(
                """
                INSERT INTO pagamento (
                    id_pagamento, professor_id, aluno_id, plano_id, valor,
                    vencimento_em, periodo_inicio, periodo_fim, status
                )
                VALUES (?, ?, ?, ?, 100.00, DATE '2000-01-10',
                        DATE '2000-01-01', DATE '2000-01-31', 'pendente')
                """,
                payment, professor, student, plan
        );

        String situacao = jdbcTemplate.queryForObject(
                "SELECT situacao FROM vw_pagamento_situacao WHERE id_pagamento = ?",
                String.class,
                payment
        );

        assertThat(situacao).isEqualTo("em_atraso");
    }

    private boolean tableExists(String tableName) {
        Integer count = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_type = 'BASE TABLE'
                  AND table_name = ?
                """,
                Integer.class,
                tableName
        );

        return count != null && count == 1;
    }

    private void insertProfessor(UUID userId, UUID professorId, String email, String cnpj) {
        jdbcTemplate.update(
                "INSERT INTO usuario (id_usuario, email, senha_hash) VALUES (?, ?, ?)",
                userId, email, "test-hash"
        );

        jdbcTemplate.update(
                """
                INSERT INTO professor (id_professor, id_usuario, nome, razao_social, cnpj)
                VALUES (?, ?, 'Professor de teste', 'Razao social de teste', ?)
                """,
                professorId, userId, cnpj
        );
    }

    private void insertStudent(UUID studentId, UUID professorId) {
        jdbcTemplate.update(
                """
                INSERT INTO aluno (id_aluno, professor_id, nome, telefone, data_nascimento)
                VALUES (?, ?, 'Aluno ficticio', '11999990000', DATE '2000-01-01')
                """,
                studentId, professorId
        );
    }

    private void insertMonthlyPlan(UUID planId, UUID professorId, UUID studentId) {
        jdbcTemplate.update(
                """
                INSERT INTO plano_pagamento (
                    id_plano, professor_id, aluno_id, periodicidade, valor,
                    dia_vencimento, inicio_em
                )
                VALUES (?, ?, ?, 'mensal', 100.00, 10, DATE '2026-01-01')
                """,
                planId, professorId, studentId
        );
    }


    private void insertPerLessonPlan(
            UUID planId, UUID professorId, UUID studentId, double value, int dueDays) {
        jdbcTemplate.update(
                """
                INSERT INTO plano_pagamento (
                    id_plano, professor_id, aluno_id, periodicidade, valor,
                    prazo_vencimento_dias, inicio_em
                )
                VALUES (?, ?, ?, 'por_aula', ?, ?, DATE '2026-01-01')
                """,
                planId, professorId, studentId, value, dueDays
        );
    }

    private void insertLesson(
            UUID lessonId, UUID professorId, UUID studentId, String startInstant) {
        jdbcTemplate.update(
                """
                INSERT INTO aula (id_aula, professor_id, aluno_id, inicio_em, status)
                VALUES (?, ?, ?, ?, 'agendada')
                """,
                lessonId, professorId, studentId, Timestamp.from(Instant.parse(startInstant))
        );
    }

    private void insertPerLessonPayment(
            UUID paymentId, UUID professorId, UUID studentId, UUID planId, UUID lessonId,
            double value, String lessonDate, String dueDate) {
        jdbcTemplate.update(
                """
                INSERT INTO pagamento (
                    id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor,
                    vencimento_em, periodo_inicio, periodo_fim, status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?::date, ?::date, ?::date, 'pendente')
                """,
                paymentId, professorId, studentId, planId, lessonId, value,
                dueDate, lessonDate, lessonDate
        );
    }

    private void insertPendingMonthlyPayment(
            UUID paymentId, UUID professorId, UUID studentId, UUID planId) {
        jdbcTemplate.update(
                """
                INSERT INTO pagamento (
                    id_pagamento, professor_id, aluno_id, plano_id, valor,
                    vencimento_em, periodo_inicio, periodo_fim, status
                )
                VALUES (?, ?, ?, ?, 100.00, DATE '2026-01-10',
                        DATE '2026-01-01', DATE '2026-01-31', 'pendente')
                """,
                paymentId, professorId, studentId, planId
        );
    }

    private UUID uuid(int suffix) {
        return UUID.fromString(String.format(
                "018f0000-0000-7000-8000-%012d",
                suffix
        ));
    }
}
