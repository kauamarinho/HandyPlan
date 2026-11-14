import type { Geometria } from '../stores/guiasStore'

/** No modo livre há sempre esta folga (em telas) para a esquerda e para cima dos widgets, como na área do Miro. */
export const MARGEM_LIVRE = 3
/** E sobra sempre isto (em telas) além do widget mais afastado, em qualquer lado: a área cresce quando os widgets vão para a borda. */
export const SOBRA_LIVRE = 2

export interface Origem {
  x: number
  y: number
}

/**
 * Quanto o quadro se estende para a esquerda e para cima do ponto (0, 0), em telas. Os widgets guardam x e y a
 * partir desse ponto (e podem ser negativos); o quadro desenha tudo deslocado por esta origem, para nada ficar
 * fora da área rolável. Sem modo livre só entra o que já está em posição negativa; no modo livre, no mínimo a folga.
 */
export function origemDoQuadro(widgets: readonly Pick<Geometria, 'x' | 'y'>[], livre: boolean): Origem {
  const minX = Math.min(0, ...widgets.map((w) => w.x))
  const minY = Math.min(0, ...widgets.map((w) => w.y))
  return livre ? { x: Math.max(MARGEM_LIVRE, SOBRA_LIVRE - minX), y: Math.max(MARGEM_LIVRE, SOBRA_LIVRE - minY) } : { x: 0 - minX, y: 0 - minY }
}
