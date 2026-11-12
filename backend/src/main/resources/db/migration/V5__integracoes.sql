-- Plugins de comunicação (Google Agenda, Telegram, e-mail): um registro por usuário e tipo.
CREATE TABLE integracoes (
    id                    BIGSERIAL PRIMARY KEY,
    usuario_id            BIGINT       NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    tipo                  VARCHAR(20)  NOT NULL,
    ativo                 BOOLEAN      NOT NULL DEFAULT FALSE,
    -- E-mail de destino (e-mail) ou conta conectada (Google)
    destino               VARCHAR(200),
    -- Telegram: conversa vinculada e o código de uso único que faz o vínculo
    chat_id               BIGINT,
    codigo_vinculo        VARCHAR(40)  UNIQUE,
    -- Google: o refresh token dá acesso só a criar eventos no Google Agenda (escopo calendar.events)
    google_refresh_token  TEXT,
    atualizado_em         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_integracoes_usuario_tipo UNIQUE (usuario_id, tipo)
);
CREATE INDEX idx_integracoes_chat ON integracoes (chat_id);
