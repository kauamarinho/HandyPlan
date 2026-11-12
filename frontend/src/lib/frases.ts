/**
 * Divide o texto do Handy em frases curtas, para chegarem uma de cada vez no chat, como numa conversa.
 * Separa por linha e por fim de frase (. ! ?) quando a próxima frase começa com letra maiúscula, aspas ou parêntese:
 * "17h. depois" e "7h" não são fins de frase.
 */
export function dividirFrases(texto: string): string[] {
  return texto
    .split(/\n+/)
    .flatMap((linha) => linha.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú"“(])/))
    .map((f) => f.trim())
    .filter(Boolean)
}
