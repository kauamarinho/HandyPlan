-- Sem login: o usuário não tem mais senha.
ALTER TABLE usuarios DROP COLUMN senha_hash;
