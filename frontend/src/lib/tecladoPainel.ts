import { LIMITE, type Geometria } from '../stores/guiasStore'

const PASSO = 0.02
const SETAS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/**
 * Mover e redimensionar um widget só com o teclado (a alternativa ao arrasto do mouse).
 * Setas movem 2% da tela; Shift + setas mudam a largura (← →) e a altura (↑ ↓). Sempre dentro do quadro
 * ({@code telas} de altura, {@code colunas} de largura, que começa em -{@code origem}). Devolve null se a tecla não é uma seta.
 */
export function ajustarPorTeclado(g: Geometria, tecla: string, redimensionar: boolean, telas: number, colunas: number, origem = { x: 0, y: 0 }): Geometria | null {
  const seta = SETAS[tecla]
  if (!seta) return null
  const [dx, dy] = [seta[0] * PASSO, seta[1] * PASSO]
  if (redimensionar) {
    return { ...g, w: entre(g.w + dx, LIMITE.minW, colunas - origem.x - g.x), h: entre(g.h + dy, LIMITE.minH, telas - origem.y - g.y) }
  }
  return { ...g, x: entre(g.x + dx, 0 - origem.x, colunas - origem.x - g.w), y: entre(g.y + dy, 0 - origem.y, telas - origem.y - g.h) }
}
