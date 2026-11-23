-- Cria perfis públicos iniciais para professores que ainda não possuem registro
-- em perfil_publico. A migration é idempotente quanto à existência do perfil:
-- professores que já possuem perfil são preservados.
INSERT INTO perfil_publico (
    id_perfil,
    professor_id,
    slug,
    titulo,
    apresentacao,
    whatsapp_numero,
    whatsapp_mensagem,
    mostrar_valores,
    publicado,
    publicado_em,
    criado_em,
    atualizado_em
)
SELECT
    gen_random_uuid(),
    p.id_professor,
    slug_final.slug,
    NULL,
    NULL,
    NULL,
    NULL,
    FALSE,
    FALSE,
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM professor p
CROSS JOIN LATERAL (
    SELECT left(replace(p.id_professor::text, '-', ''), 12) AS sufixo
) AS sufixo
CROSS JOIN LATERAL (
    SELECT regexp_replace(
        left(
            regexp_replace(
                regexp_replace(
                    lower(translate(COALESCE(p.nome, ''),
                        'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖòóôõöÙÚÛÜùúûüÇçÑñÝýŸÿ',
                        'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYyYy')),
                    '[^a-z0-9]+', '-', 'g'),
                '(^-+|-+$)', '', 'g'),
            120 - 1 - length(sufixo.sufixo)
        ),
        '-+$', '', 'g'
    ) AS base
) AS base_normalizada
CROSS JOIN LATERAL (
    SELECT CASE
        WHEN base_normalizada.base = '' THEN 'professor-' || sufixo.sufixo
        ELSE base_normalizada.base || '-' || sufixo.sufixo
    END AS slug
) AS slug_final
WHERE NOT EXISTS (
    SELECT 1
    FROM perfil_publico pp
    WHERE pp.professor_id = p.id_professor
)
ON CONFLICT (professor_id) DO NOTHING;
