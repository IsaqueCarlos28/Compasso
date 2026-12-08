-- V11: alinha o vencimento da cobrança mensal ao início do ciclo.
-- A aplicação passou a usar a primeira data com o dia configurado igual ou
-- posterior ao início do ciclo, avançando para o mês seguinte quando o dia
-- cair antes. O gatilho ainda validava a regra anterior
-- (GREATEST(inicio_em, dia no mês do ciclo)) e é redefinido para acompanhar.
-- Não é destrutiva: apenas CREATE OR REPLACE FUNCTION; as demais invariantes
-- (plano, aula, valor, imutabilidade e transições) permanecem inalteradas.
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

        -- Vencimento: primeira data com o dia configurado igual ou posterior
        -- ao inicio do ciclo; se o dia cair antes, usa o mes seguinte
        -- (com ajuste de fim de mes). A regra e a mesma da aplicacao.
        v_vencimento := make_date(
            EXTRACT(YEAR FROM v_inicio_ciclo)::INTEGER,
            EXTRACT(MONTH FROM v_inicio_ciclo)::INTEGER,
            LEAST(
                COALESCE(v_plano.dia_vencimento, 1),
                EXTRACT(DAY FROM (date_trunc('month', v_inicio_ciclo) + INTERVAL '1 month - 1 day'))::INTEGER
            )
        );

        IF v_vencimento < v_inicio_ciclo THEN
            v_vencimento := make_date(
                EXTRACT(YEAR FROM (v_inicio_ciclo + INTERVAL '1 month'))::INTEGER,
                EXTRACT(MONTH FROM (v_inicio_ciclo + INTERVAL '1 month'))::INTEGER,
                LEAST(
                    COALESCE(v_plano.dia_vencimento, 1),
                    EXTRACT(DAY FROM (date_trunc('month', v_inicio_ciclo + INTERVAL '1 month') + INTERVAL '1 month - 1 day'))::INTEGER
                )
            );
        END IF;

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
