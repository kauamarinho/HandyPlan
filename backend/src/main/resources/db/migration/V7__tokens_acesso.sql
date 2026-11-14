-- Tokens de acesso pessoais (ex.: plugin do Obsidian): só o hash SHA-256 é guardado, o token aparece uma vez na criação.
CREATE TABLE tokens_acesso (
    id          BIGSERIAL PRIMARY KEY,
    usuario_id  BIGINT       NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    nome        VARCHAR(60)  NOT NULL,
    prefixo     VARCHAR(12)  NOT NULL,
    hash        VARCHAR(64)  NOT NULL UNIQUE,
    criado_em   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    ultimo_uso  TIMESTAMP WITH TIME ZONE
);
CREATE INDEX idx_tokens_acesso_usuario ON tokens_acesso (usuario_id);
