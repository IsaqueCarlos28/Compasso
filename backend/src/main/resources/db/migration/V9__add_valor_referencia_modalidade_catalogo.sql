-- V9: adiciona valor_referencia padrão no catálogo interno de modalidade (alinhamento OpenAPI V8+ / Etapa 9).
ALTER TABLE modalidade_aula
    ADD COLUMN IF NOT EXISTS valor_referencia NUMERIC(10, 2);

ALTER TABLE modalidade_aula
    ADD CONSTRAINT ck_modalidade_valor_referencia
        CHECK (valor_referencia IS NULL OR valor_referencia >= 0);
