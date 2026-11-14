import { describe, expect, it } from 'vitest'
import { LIMITE } from '../stores/guiasStore'
import { ajustarPorTeclado } from './tecladoPainel'

const g = { x: 0.2, y: 0.2, w: 0.4, h: 0.3 }

describe('widgets pelo teclado', () => {
  it('setas movem 2% da tela', () => {
    expect(ajustarPorTeclado(g, 'ArrowRight', false, 1, 1)).toEqual({ ...g, x: 0.2 + 0.02 })
    expect(ajustarPorTeclado(g, 'ArrowUp', false, 1, 1)).toEqual({ ...g, y: 0.2 - 0.02 })
  })

  it('Shift + setas mudam o tamanho', () => {
    expect(ajustarPorTeclado(g, 'ArrowRight', true, 1, 1)?.w).toBeCloseTo(0.42)
    expect(ajustarPorTeclado(g, 'ArrowDown', true, 1, 1)?.h).toBeCloseTo(0.32)
  })

  it('não sai do quadro nem fica menor que o mínimo', () => {
    expect(ajustarPorTeclado({ ...g, x: 0 }, 'ArrowLeft', false, 1, 1)?.x).toBe(0)
    expect(ajustarPorTeclado({ ...g, x: 0.6 }, 'ArrowRight', false, 1, 1)?.x).toBeCloseTo(0.6)
    expect(ajustarPorTeclado({ ...g, w: LIMITE.minW }, 'ArrowLeft', true, 1, 1)?.w).toBe(LIMITE.minW)
    expect(ajustarPorTeclado({ ...g, x: 0.5, w: 0.5 }, 'ArrowRight', true, 1, 1)?.w).toBe(0.5)
  })

  it('outras teclas não fazem nada', () => {
    expect(ajustarPorTeclado(g, 'a', false, 1, 1)).toBeNull()
  })
})
