-- F-05: toda aula cadastrada possui início e fim.
--
-- A coluna fim_em existe desde a V1 como anulável (o CHECK aceitava NULL) e a
-- aplicação sempre exigiu o valor nas validações de escrita. A V8 truncou os
-- dados de negócio e, desde então, as aulas são criadas apenas pela aplicação
-- com fim_em preenchido. Esta migration garante a regra também no banco.
--
-- Se houver qualquer registro nulo, o PostgreSQL aborta a migration inteira e
-- reverte a transação, sem alterar ou preencher dados. Não há verificação
-- adicional em DO block porque o próprio SET NOT NULL já valida a tabela de
-- forma atômica e com mensagem explícita ("column fim_em contains null values").
ALTER TABLE aula
    ALTER COLUMN fim_em SET NOT NULL;
