/**
 * Cursor da borracha: o mesmo ícone da barra de desenho (Eraser, do Lucide) em branco, com um contorno escuro fino
 * por baixo para continuar visível em fundo claro. Vai como SVG em data URI.
 *
 * Tamanho: 24x24 px (o recomendado é até 32; o limite dos navegadores é 128). O SVG é vetorial e o navegador o
 * rasteriza na densidade da tela, então fica nítido em telas de alta densidade.
 *
 * Ponta ativa (hotspot): (6, 19), no canto inferior esquerdo do corpo da borracha, que é a parte que "apaga".
 */
const CAMINHOS = [
  'M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21',
  'm5.082 11.09 8.828 8.828',
]

const DESENHO = (cor: string, largura: number) =>
  CAMINHOS.map((d) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">${DESENHO('#0f172a', 4)}${DESENHO('#ffffff', 2)}</svg>`

export const HOTSPOT_BORRACHA = { x: 6, y: 19 }

/** Valor para a propriedade CSS `cursor`; o crosshair vale se o SVG não carregar. */
export const CURSOR_BORRACHA = `url("data:image/svg+xml,${encodeURIComponent(SVG)}") ${HOTSPOT_BORRACHA.x} ${HOTSPOT_BORRACHA.y}, crosshair`
