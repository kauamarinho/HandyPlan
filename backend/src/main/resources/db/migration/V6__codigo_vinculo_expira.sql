-- O link de vínculo do Telegram passa a vencer (15 minutos); links antigos sem prazo deixam de valer.
ALTER TABLE integracoes ADD COLUMN codigo_vinculo_expira_em TIMESTAMP WITH TIME ZONE;
