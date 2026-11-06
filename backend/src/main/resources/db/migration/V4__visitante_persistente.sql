-- Visitante automático: o navegador guarda uma chave para voltar à mesma conta.
-- A limpeza passa a olhar o último acesso (30 dias sem uso), não a data de criação.
ALTER TABLE usuarios ADD COLUMN ultimo_acesso TIMESTAMP WITH TIME ZONE;
UPDATE usuarios SET ultimo_acesso = criado_em;
