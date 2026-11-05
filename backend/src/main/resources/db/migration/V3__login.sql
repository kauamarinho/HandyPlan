-- Login por e-mail e senha. Visitantes não têm senha e são contas temporárias (apagadas após 24 h).
ALTER TABLE usuarios ADD COLUMN senha_hash VARCHAR(100);
ALTER TABLE usuarios ADD COLUMN visitante BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX idx_usuarios_visitante ON usuarios (visitante, criado_em);
