CREATE TABLE dados_usuario (
    id            BIGSERIAL PRIMARY KEY,
    usuario_id    BIGINT      NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    chave         VARCHAR(60) NOT NULL,
    valor         TEXT        NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (usuario_id, chave)
);
