package br.com.handyplan.dto;

/**
 * Situação de um plugin para o menu de Plugins.
 *
 * @param disponivel o servidor tem as credenciais do plugin (senão, {@code falta} diz o que configurar)
 * @param conectado  pronto para receber: e-mail com destino, Telegram vinculado, conta Google conectada
 */
public record IntegracaoResponse(String tipo, boolean disponivel, boolean ativo, boolean conectado, String destino, String falta) {
}
