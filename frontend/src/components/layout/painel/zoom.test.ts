import { beforeEach, describe, expect, it } from 'vitest'
import { useZoomPainel, ZOOM_MAX, ZOOM_MIN } from './zoom'

describe('zoom do modo livre', () => {
  beforeEach(() => useZoomPainel.setState({ niveis: {} }))

  it('cada guia guarda o próprio zoom e começa em 100%', () => {
    const { definirNivel } = useZoomPainel.getState()
    definirNivel('a', 0.5)
    expect(useZoomPainel.getState().niveis).toEqual({ a: 0.5 })
    expect(useZoomPainel.getState().niveis.b ?? 1).toBe(1)
  })

  it('o zoom fica entre 30% e 100%', () => {
    const { definirNivel } = useZoomPainel.getState()
    definirNivel('a', 0.01)
    expect(useZoomPainel.getState().niveis.a).toBe(ZOOM_MIN)
    definirNivel('a', 5)
    expect(useZoomPainel.getState().niveis.a).toBe(ZOOM_MAX)
  })

  it('o zoom da guia fica guardado', () => {
    useZoomPainel.getState().definirNivel('a', 0.6)
    expect(useZoomPainel.getState().niveis.a).toBe(0.6)
  })
})
