import { describe, expect, it } from 'vitest'
import { CURSOR_BORRACHA, HOTSPOT_BORRACHA } from './cursorBorracha'

describe('cursor da borracha', () => {
  it('é um SVG em data URI com ponta ativa dentro do ícone e crosshair de reserva', () => {
    expect(CURSOR_BORRACHA).toMatch(/^url\("data:image\/svg\+xml,/)
    expect(CURSOR_BORRACHA.endsWith(`") ${HOTSPOT_BORRACHA.x} ${HOTSPOT_BORRACHA.y}, crosshair`)).toBe(true)
    expect(HOTSPOT_BORRACHA.x).toBeLessThan(24)
    expect(HOTSPOT_BORRACHA.y).toBeLessThan(24)
  })

  it('desenha o ícone em branco, com contorno escuro por baixo, em 24x24', () => {
    const svg = decodeURIComponent(CURSOR_BORRACHA.split('data:image/svg+xml,')[1].split('")')[0])
    expect(svg).toContain('width="24" height="24"')
    expect(svg.indexOf('stroke="#0f172a"')).toBeLessThan(svg.indexOf('stroke="#ffffff"'))
  })
})
