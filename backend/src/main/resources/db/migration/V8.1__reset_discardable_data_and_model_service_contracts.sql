-- V8: reinicializa dados descartáveis e estabelece o modelo de domínio por modalidade.
--
-- PREMISSAS OPERACIONAIS:
-- 1. Todos os registros das tabelas de aplicação listadas abaixo são descartáveis,
--    conforme autorização expressa do responsável pelo projeto.
-- 2. Não há backfill: as tabelas ficam vazias antes de qualquer alteração estrutural.
-- 3. flyway_schema_history, roles, grants, schemas, configurações de Runtime/Migration
--    e objetos estruturais existentes são preservados.
-- 4. A lista do TRUNCATE é intencionalmente explícita e não usa CASCADE. Se existir
--    uma FK externa não contemplada, a migration falhará e fará rollback em vez de
--    apagar uma tabela inesperada.
--
-- O Flyway executa esta migration em transação no PostgreSQL. Em caso de erro,
-- o TRUNCATE, o DDL e os seeds são revertidos em conjunto.

-- 1. Limpeza explícita dos dados de aplicação.
-- Todos os lados das FKs existentes entre estas tabelas estão incluídos.
-- UUIDs são gerados pela aplicação; não há sequences para reiniciar.
TRUNCATE TABLE
    aceite_documento_legal,
    evento_analytics,
    pagamento,
    aula,
    plano_pagamento,
    token_conta,
    sessao,
    modalidade_aula,
    perfil_publico,
    aluno,
    versao_documento_legal,
    professor,
    usuario;

-- 2. Catálogo interno: modalidade passa a representar somente um serviço.
ALTER TABLE modalidade_aula
    DROP CONSTRAINT ck_modalidade_formato;

ALTER TABLE modalidade_aula
    DROP COLUMN formato,
    DROP COLUMN valor_atualizado_em,
    DROP COLUMN publicada,
    ADD COLUMN frequencia_cobranca_padrao VARCHAR(20),
    ADD COLUMN ativa BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE modalidade_aula
    ADD CONSTRAINT ck_modalidade_frequencia_padrao
        CHECK (
            frequencia_cobranca_padrao IS NULL
            OR frequencia_cobranca_padrao IN ('mensal', 'por_aula')
        );

-- 3. Contratação aluno–modalidade: condições comerciais próprias e imutáveis
--    depois da primeira cobrança, conforme as regras já existentes.
ALTER TABLE plano_pagamento
    DROP CONSTRAINT ck_plano_periodicidade,
    DROP CONSTRAINT ck_plano_vencimento_por_periodicidade;

ALTER TABLE plano_pagamento
    RENAME COLUMN periodicidade TO frequencia_cobranca;

ALTER TABLE plano_pagamento
    ADD COLUMN modalidade_id UUID NOT NULL,
    ADD COLUMN duracao_minutos SMALLINT NOT NULL;

ALTER TABLE plano_pagamento
    ADD CONSTRAINT ck_plano_frequencia_cobranca
        CHECK (frequencia_cobranca IN ('mensal', 'por_aula')),
    ADD CONSTRAINT ck_plano_duracao
        CHECK (duracao_minutos > 0),
    ADD CONSTRAINT ck_plano_vencimento_por_frequencia
        CHECK (
            (frequencia_cobranca = 'mensal'
                AND dia_vencimento IS NOT NULL
                AND prazo_vencimento_dias IS NULL)
            OR
            (frequencia_cobranca = 'por_aula'
                AND dia_vencimento IS NULL
                AND prazo_vencimento_dias IS NOT NULL)
        ),
    ADD CONSTRAINT fk_plano_modalidade_professor
        FOREIGN KEY (modalidade_id, professor_id)
        REFERENCES modalidade_aula (id_modalidade, professor_id),
    ADD CONSTRAINT uq_plano_id_aluno_professor_modalidade
        UNIQUE (id_plano, aluno_id, professor_id, modalidade_id);

DROP INDEX uq_plano_ativo_por_aluno;

CREATE UNIQUE INDEX uq_plano_ativo_por_aluno_modalidade
    ON plano_pagamento (aluno_id, modalidade_id)
    WHERE encerrado_em IS NULL;

CREATE INDEX idx_plano_modalidade_professor
    ON plano_pagamento (modalidade_id, professor_id);

-- 4. Toda aula pertence obrigatoriamente à contratação que originou suas
--    condições. A FK composta impede divergência entre aluno, professor,
--    modalidade e plano, sem depender somente da validação Java.
ALTER TABLE aula
    ALTER COLUMN modalidade_id SET NOT NULL,
    ADD COLUMN plano_id UUID NOT NULL,
    ADD CONSTRAINT fk_aula_plano_aluno_professor_modalidade
        FOREIGN KEY (plano_id, aluno_id, professor_id, modalidade_id)
        REFERENCES plano_pagamento (id_plano, aluno_id, professor_id, modalidade_id),
    ADD CONSTRAINT uq_aula_id_aluno_professor_plano
        UNIQUE (id_aula, aluno_id, professor_id, plano_id);

CREATE INDEX idx_aula_plano
    ON aula (plano_id, professor_id, aluno_id);

-- 5. Uma cobrança vinculada a aula precisa apontar para o mesmo plano da aula.
--    A FK composta transforma essa regra em integridade relacional.
ALTER TABLE pagamento
    DROP CONSTRAINT fk_pagamento_aula_aluno_professor;

ALTER TABLE pagamento
    ADD CONSTRAINT fk_pagamento_aula_aluno_professor_plano
        FOREIGN KEY (aula_id, aluno_id, professor_id, plano_id)
        REFERENCES aula (id_aula, aluno_id, professor_id, plano_id);

-- A unicidade mensal por aluno/período impediria duas modalidades diferentes
-- do mesmo aluno de gerarem cobrança no mesmo período. V5 já garante a
-- idempotência correta por plano e início do período, inclusive canceladas.
DROP INDEX uq_pagamento_aluno_periodo_ativo;

-- 6. Página pública: cópias independentes do catálogo interno.
--    Nenhuma coluna referencia modalidade_aula ou guarda ID de origem.
CREATE TABLE perfil_publico_modalidade (
    id_modalidade_publica UUID PRIMARY KEY,
    perfil_id UUID NOT NULL,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    valor_referencia NUMERIC(10, 2),
    duracao_minutos SMALLINT,
    publicada BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_perfil_publico_modalidade_valor
        CHECK (valor_referencia IS NULL OR valor_referencia >= 0),
    CONSTRAINT ck_perfil_publico_modalidade_duracao
        CHECK (duracao_minutos IS NULL OR duracao_minutos > 0),
    CONSTRAINT uq_perfil_publico_modalidade_id_perfil
        UNIQUE (id_modalidade_publica, perfil_id),
    CONSTRAINT fk_perfil_publico_modalidade_perfil
        FOREIGN KEY (perfil_id) REFERENCES perfil_publico (id_perfil)
);

CREATE INDEX idx_perfil_publico_modalidade_perfil_publicada
    ON perfil_publico_modalidade (perfil_id, publicada);

CREATE TABLE perfil_publico_modalidade_formato (
    modalidade_publica_id UUID NOT NULL,
    formato_publico VARCHAR(20) NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_perfil_publico_modalidade_formato
        PRIMARY KEY (modalidade_publica_id, formato_publico),
    CONSTRAINT ck_perfil_publico_modalidade_formato
        CHECK (formato_publico IN ('PARTICULAR', 'GRUPO')),
    CONSTRAINT fk_perfil_publico_modalidade_formato_modalidade
        FOREIGN KEY (modalidade_publica_id)
        REFERENCES perfil_publico_modalidade (id_modalidade_publica)
        ON DELETE CASCADE
);

-- A cópia deve possuir ao menos um tipo de divulgação. A validação é diferida
-- para permitir inserir a cópia e seus tipos na mesma transação.
CREATE OR REPLACE FUNCTION verificar_perfil_publico_modalidade_com_formato()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_ids UUID[];
    v_id UUID;
BEGIN
    IF TG_TABLE_NAME = 'perfil_publico_modalidade' THEN
        IF TG_OP = 'DELETE' THEN
            RETURN NULL;
        END IF;
        v_ids := ARRAY[NEW.id_modalidade_publica];
    ELSIF TG_OP = 'DELETE' THEN
        v_ids := ARRAY[OLD.modalidade_publica_id];
    ELSIF TG_OP = 'UPDATE' THEN
        v_ids := ARRAY[OLD.modalidade_publica_id, NEW.modalidade_publica_id];
    ELSE
        v_ids := ARRAY[NEW.modalidade_publica_id];
    END IF;

    FOREACH v_id IN ARRAY v_ids LOOP
        IF v_id IS NOT NULL
           AND EXISTS (
               SELECT 1
               FROM perfil_publico_modalidade m
               WHERE m.id_modalidade_publica = v_id
           )
           AND NOT EXISTS (
               SELECT 1
               FROM perfil_publico_modalidade_formato f
               WHERE f.modalidade_publica_id = v_id
           ) THEN
            RAISE EXCEPTION 'Uma cópia de serviço da Página pública precisa ter ao menos um tipo de divulgação.'
                USING ERRCODE = 'check_violation';
        END IF;
    END LOOP;

    RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_perfil_publico_modalidade_requer_formato
    AFTER INSERT OR UPDATE ON perfil_publico_modalidade
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW
    EXECUTE FUNCTION verificar_perfil_publico_modalidade_com_formato();

CREATE CONSTRAINT TRIGGER trg_perfil_publico_modalidade_formato_obrigatorio
    AFTER INSERT OR UPDATE OR DELETE ON perfil_publico_modalidade_formato
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW
    EXECUTE FUNCTION verificar_perfil_publico_modalidade_com_formato();

-- 7. Recria as versões legais obrigatórias. Os IDs e o conteúdo lógico da
--    seed original V3 são mantidos; apenas os aceites antigos foram descartados.
INSERT INTO versao_documento_legal (id_versao, tipo, versao, publicada_em)
VALUES
    ('0199c9d4-8a00-7000-8000-000000000001', 'termos_uso', '1.0', TIMESTAMPTZ '2026-11-15 00:00:00+00'),
    ('0199c9d4-8a00-7000-8000-000000000002', 'politica_privacidade', '1.0', TIMESTAMPTZ '2026-11-15 00:00:00+00');

-- 8. Atualiza a proteção de configuração para os novos campos contratuais.
CREATE OR REPLACE FUNCTION proteger_configuracao_plano()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_possui_cobrancas BOOLEAN;
BEGIN
    IF ROW(NEW.id_plano, NEW.professor_id, NEW.aluno_id, NEW.modalidade_id)
       IS DISTINCT FROM
       ROW(OLD.id_plano, OLD.professor_id, OLD.aluno_id, OLD.modalidade_id) THEN
        RAISE EXCEPTION 'A identidade e a modalidade de uma contratação não podem ser alteradas.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF OLD.encerrado_em IS NOT NULL THEN
        IF NEW.encerrado_em IS NULL THEN
            RAISE EXCEPTION 'Um plano encerrado não pode ser reativado.'
                USING ERRCODE = 'check_violation';
        END IF;

        IF ROW(
            NEW.frequencia_cobranca,
            NEW.valor,
            NEW.duracao_minutos,
            NEW.dia_vencimento,
            NEW.prazo_vencimento_dias,
            NEW.inicio_em
        ) IS DISTINCT FROM ROW(
            OLD.frequencia_cobranca,
            OLD.valor,
            OLD.duracao_minutos,
            OLD.dia_vencimento,
            OLD.prazo_vencimento_dias,
            OLD.inicio_em
        ) THEN
            RAISE EXCEPTION 'As configurações de uma contratação encerrada são imutáveis.'
                USING ERRCODE = 'check_violation';
        END IF;

        RETURN NEW;
    END IF;

    IF ROW(
        NEW.frequencia_cobranca,
        NEW.valor,
        NEW.duracao_minutos,
        NEW.dia_vencimento,
        NEW.prazo_vencimento_dias,
        NEW.inicio_em
    ) IS DISTINCT FROM ROW(
        OLD.frequencia_cobranca,
        OLD.valor,
        OLD.duracao_minutos,
        OLD.dia_vencimento,
        OLD.prazo_vencimento_dias,
        OLD.inicio_em
    ) THEN
        SELECT EXISTS (
            SELECT 1
            FROM pagamento p
            WHERE p.plano_id = OLD.id_plano
        )
        INTO v_possui_cobrancas;

        IF v_possui_cobrancas THEN
            RAISE EXCEPTION 'As configurações de uma contratação com cobranças não podem ser alteradas. Encerre-a e crie outra.'
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

-- 9. Atualiza a validação financeira para a nova coluna e reforça que cobrança
--    por aula usa exatamente o plano que a aula referencia.
-- Permite exceção controlada para anonimização RF40: limpar descricao de cobrança
-- cancelada (não nula -> NULL), sem alterar qualquer outro dado financeiro.
-- Demais invariantes de validar_e_proteger_pagamento permanecem inalterados.
CREATE OR REPLACE FUNCTION validar_e_proteger_pagamento()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_plano plano_pagamento%ROWTYPE;
    v_aula aula%ROWTYPE;
    v_data_aula DATE;
    v_diferenca_meses INTEGER;
    v_inicio_ciclo DATE;
    v_proximo_ciclo DATE;
    v_fim_ciclo DATE;
    v_vencimento DATE;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF OLD.status = 'cancelado' THEN
            -- Exceção RF40: anonimização pode limpar somente a descrição textual.
            -- A cobrança deve permanecer cancelada e todos os demais campos protegidos
            -- devem permanecer idênticos; atualizado_em pode mudar pelo mecanismo normal.
            IF NEW.status = 'cancelado'
               AND OLD.descricao IS NOT NULL
               AND NEW.descricao IS NULL
               AND ROW(
                   NEW.id_pagamento,
                   NEW.professor_id,
                   NEW.aluno_id,
                   NEW.plano_id,
                   NEW.aula_id,
                   NEW.valor,
                   NEW.vencimento_em,
                   NEW.periodo_inicio,
                   NEW.periodo_fim,
                   NEW.data_pagamento,
                   NEW.forma_pagamento,
                   NEW.criado_em
               ) IS NOT DISTINCT FROM ROW(
                   OLD.id_pagamento,
                   OLD.professor_id,
                   OLD.aluno_id,
                   OLD.plano_id,
                   OLD.aula_id,
                   OLD.valor,
                   OLD.vencimento_em,
                   OLD.periodo_inicio,
                   OLD.periodo_fim,
                   OLD.data_pagamento,
                   OLD.forma_pagamento,
                   OLD.criado_em
               ) THEN
                RETURN NEW;
            END IF;

            RAISE EXCEPTION 'Uma cobrança cancelada é imutável.'
                USING ERRCODE = 'check_violation';
        END IF;

        IF OLD.status = 'pago' THEN
            IF ROW(
                NEW.id_pagamento,
                NEW.professor_id,
                NEW.aluno_id,
                NEW.plano_id,
                NEW.aula_id,
                NEW.valor,
                NEW.vencimento_em,
                NEW.periodo_inicio,
                NEW.periodo_fim,
                NEW.data_pagamento,
                NEW.status,
                NEW.criado_em
            ) IS DISTINCT FROM ROW(
                OLD.id_pagamento,
                OLD.professor_id,
                OLD.aluno_id,
                OLD.plano_id,
                OLD.aula_id,
                OLD.valor,
                OLD.vencimento_em,
                OLD.periodo_inicio,
                OLD.periodo_fim,
                OLD.data_pagamento,
                OLD.status,
                OLD.criado_em
            ) THEN
                RAISE EXCEPTION 'Uma cobrança paga só permite alterar descrição e forma de pagamento.'
                    USING ERRCODE = 'check_violation';
            END IF;

            RETURN NEW;
        END IF;

        IF ROW(
            NEW.id_pagamento,
            NEW.professor_id,
            NEW.aluno_id,
            NEW.plano_id,
            NEW.aula_id,
            NEW.valor,
            NEW.criado_em
        ) IS DISTINCT FROM ROW(
            OLD.id_pagamento,
            OLD.professor_id,
            OLD.aluno_id,
            OLD.plano_id,
            OLD.aula_id,
            OLD.valor,
            OLD.criado_em
        ) THEN
            RAISE EXCEPTION 'Os vínculos e o valor de uma cobrança não podem ser alterados.'
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    -- A aplicação deve adquirir os bloqueios nesta ordem: plano, aula e cobrança.
    SELECT *
    INTO v_plano
    FROM plano_pagamento
    WHERE id_plano = NEW.plano_id
      AND aluno_id = NEW.aluno_id
      AND professor_id = NEW.professor_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'O plano informado não pertence ao aluno e professor da cobrança.'
            USING ERRCODE = 'foreign_key_violation';
    END IF;

    IF NEW.valor IS DISTINCT FROM v_plano.valor THEN
        RAISE EXCEPTION 'O valor da cobrança deve corresponder ao valor do plano de origem.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF v_plano.frequencia_cobranca = 'mensal' THEN
        IF NEW.aula_id IS NOT NULL THEN
            RAISE EXCEPTION 'Uma cobrança mensal não pode estar vinculada a uma aula.'
                USING ERRCODE = 'check_violation';
        END IF;

        IF TG_OP = 'UPDATE'
           AND OLD.status = 'pendente'
           AND ROW(NEW.vencimento_em, NEW.periodo_inicio, NEW.periodo_fim)
               IS DISTINCT FROM
               ROW(OLD.vencimento_em, OLD.periodo_inicio, OLD.periodo_fim) THEN
            RAISE EXCEPTION 'As datas de uma cobrança mensal não podem ser alteradas após sua criação.'
                USING ERRCODE = 'check_violation';
        END IF;

        v_diferenca_meses :=
            (EXTRACT(YEAR FROM NEW.periodo_inicio)::INTEGER
                - EXTRACT(YEAR FROM v_plano.inicio_em)::INTEGER) * 12
            + EXTRACT(MONTH FROM NEW.periodo_inicio)::INTEGER
                - EXTRACT(MONTH FROM v_plano.inicio_em)::INTEGER;

        IF v_diferenca_meses < 0 THEN
            RAISE EXCEPTION 'O período da cobrança mensal não pode começar antes do plano.'
                USING ERRCODE = 'check_violation';
        END IF;

        -- Sempre calcula a partir do início original do plano, evitando deriva
        -- em ciclos iniciados no dia 29, 30 ou 31.
        v_inicio_ciclo :=
            (v_plano.inicio_em + make_interval(months => v_diferenca_meses))::DATE;
        v_proximo_ciclo :=
            (v_plano.inicio_em + make_interval(months => v_diferenca_meses + 1))::DATE;
        v_fim_ciclo := v_proximo_ciclo - 1;

        v_vencimento := make_date(
            EXTRACT(YEAR FROM v_inicio_ciclo)::INTEGER,
            EXTRACT(MONTH FROM v_inicio_ciclo)::INTEGER,
            v_plano.dia_vencimento
        );

        v_vencimento := GREATEST(v_plano.inicio_em, v_vencimento);

        IF NEW.periodo_inicio IS DISTINCT FROM v_inicio_ciclo
           OR NEW.periodo_fim IS DISTINCT FROM v_fim_ciclo
           OR NEW.vencimento_em IS DISTINCT FROM v_vencimento THEN
            RAISE EXCEPTION 'O período ou vencimento da cobrança mensal não corresponde ao ciclo definido pelo plano.'
                USING ERRCODE = 'check_violation';
        END IF;
    ELSIF v_plano.frequencia_cobranca = 'por_aula' THEN
        IF NEW.aula_id IS NULL THEN
            RAISE EXCEPTION 'Uma cobrança por aula precisa estar vinculada a uma aula.'
                USING ERRCODE = 'check_violation';
        END IF;

        SELECT *
        INTO v_aula
        FROM aula
        WHERE id_aula = NEW.aula_id
          AND aluno_id = NEW.aluno_id
          AND professor_id = NEW.professor_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'A aula da cobrança não pertence ao mesmo aluno e professor.'
                USING ERRCODE = 'foreign_key_violation';
        END IF;

        IF v_aula.plano_id IS DISTINCT FROM NEW.plano_id THEN
            RAISE EXCEPTION 'A cobrança por aula deve usar o mesmo plano associado à aula.'
                USING ERRCODE = 'check_violation';
        END IF;

        IF v_aula.status = 'cancelada' AND NEW.status IN ('pendente', 'pago') THEN
            IF TG_OP = 'INSERT' THEN
                RAISE EXCEPTION 'Uma aula cancelada não pode receber nem reativar uma cobrança.'
                    USING ERRCODE = 'check_violation';
            ELSIF OLD.status = 'pendente' THEN
                RAISE EXCEPTION 'Uma aula cancelada não pode receber nem reativar uma cobrança.'
                    USING ERRCODE = 'check_violation';
            END IF;
        END IF;

        v_data_aula := (v_aula.inicio_em AT TIME ZONE 'America/Sao_Paulo')::DATE;
        v_vencimento := v_data_aula + v_plano.prazo_vencimento_dias;

        IF NEW.periodo_inicio IS DISTINCT FROM v_data_aula
           OR NEW.periodo_fim IS DISTINCT FROM v_data_aula
           OR NEW.vencimento_em IS DISTINCT FROM v_vencimento THEN
            RAISE EXCEPTION 'O período e vencimento da cobrança devem corresponder à data local da aula e ao prazo do plano.'
                USING ERRCODE = 'check_violation';
        END IF;
    ELSE
        RAISE EXCEPTION 'Frequência de cobrança não reconhecida.'
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$;


-- 10. Atualiza a trigger diferida de remarcação/cancelamento para consultar
--     a frequência contratada após o rename da coluna.
CREATE OR REPLACE FUNCTION verificar_integridade_aula_pagamento()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_inicio_em TIMESTAMPTZ;
    v_status VARCHAR(20);
    v_data_aula DATE;
    v_pagamento_inconsistente UUID;
BEGIN
    SELECT inicio_em, status
    INTO v_inicio_em, v_status
    FROM aula
    WHERE id_aula = NEW.id_aula;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    IF v_status = 'cancelada' THEN
        SELECT p.id_pagamento
        INTO v_pagamento_inconsistente
        FROM pagamento p
        WHERE p.aula_id = NEW.id_aula
          AND p.status = 'pendente'
        LIMIT 1;

        IF FOUND THEN
            RAISE EXCEPTION 'A cobrança pendente da aula precisa ser cancelada na mesma transação.'
                USING ERRCODE = 'check_violation';
        END IF;

        RETURN NULL;
    END IF;

    v_data_aula := (v_inicio_em AT TIME ZONE 'America/Sao_Paulo')::DATE;

    SELECT p.id_pagamento
    INTO v_pagamento_inconsistente
    FROM pagamento p
    JOIN plano_pagamento pl ON pl.id_plano = p.plano_id
    WHERE p.aula_id = NEW.id_aula
      AND p.status = 'pendente'
      AND pl.frequencia_cobranca = 'por_aula'
      AND (
          p.periodo_inicio IS DISTINCT FROM v_data_aula
          OR p.periodo_fim IS DISTINCT FROM v_data_aula
          OR p.vencimento_em IS DISTINCT FROM
              (v_data_aula + pl.prazo_vencimento_dias)
      )
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'A remarcação da aula e a atualização da cobrança pendente devem ocorrer na mesma transação.'
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NULL;
END;
$$;

-- 11. Grants explícitos para as novas tabelas. Os grants dos objetos existentes,
--     inclusive os REVOKE de DELETE em plano_pagamento/pagamento, permanecem.
GRANT SELECT, INSERT, UPDATE, DELETE
    ON TABLE perfil_publico_modalidade, perfil_publico_modalidade_formato
    TO compasso_runtime;
