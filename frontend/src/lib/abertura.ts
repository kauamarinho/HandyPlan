export const CHAVE_ABERTURA = 'handyplan-abertura'

/** A abertura toca uma vez por sessão do navegador: recarregar não repete, uma aba nova sim. */
export function deveAbrir(): boolean {
  try {
    return !sessionStorage.getItem(CHAVE_ABERTURA)
  } catch {
    return true
  }
}
