import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Abertura, TEMPO } from './Abertura'

const logo = (c: HTMLElement) => c.querySelector('img[alt="AceleraDev"]') as HTMLImageElement
const nome = (c: HTMLElement) => c.querySelector('p') as HTMLParagraphElement
const avancar = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('Abertura (em código)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
    sessionStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('segue a sequência: Handy entra, o nome sai e recolhe, a logo aparece e a abertura esmaece para o app', () => {
    const fim = vi.fn()
    const { container } = render(<Abertura aoTerminar={fim} />)
    // chegando: o nome ainda está escondido e a logo não apareceu
    expect(nome(container).className).toContain('-translate-x-full')
    expect(logo(container).className).toContain('opacity-0')

    avancar(TEMPO.nome + 10)
    expect(nome(container).className).not.toContain('-translate-x-full')

    avancar(TEMPO.recolhe - TEMPO.nome)
    expect(nome(container).className).toContain('-translate-x-full')
    expect(logo(container).className).toContain('opacity-0')

    avancar(TEMPO.logo - TEMPO.recolhe)
    expect(logo(container).className).toContain('opacity-100')

    avancar(TEMPO.fim - TEMPO.logo)
    expect(fim).not.toHaveBeenCalled()
    avancar(TEMPO.saida)
    expect(fim).toHaveBeenCalledTimes(1)
    expect(sessionStorage.getItem('handyplan-abertura')).toBe('1')
  })

  it('clicar pula a abertura, mas ainda esmaece antes de entregar o app', () => {
    const fim = vi.fn()
    const { container } = render(<Abertura aoTerminar={fim} />)
    fireEvent.click(container.firstElementChild as Element)
    avancar(TEMPO.saida - 50)
    expect(fim).not.toHaveBeenCalled()
    avancar(100)
    expect(fim).toHaveBeenCalledTimes(1)
  })

  it('apertar uma tecla não pula a abertura (não há atalhos de teclado)', () => {
    const fim = vi.fn()
    render(<Abertura aoTerminar={fim} />)
    fireEvent.keyDown(window, { key: 'Enter' })
    avancar(TEMPO.saida + 10)
    expect(fim).not.toHaveBeenCalled()
  })

  it('com movimento reduzido, pula sozinha', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    const fim = vi.fn()
    render(<Abertura aoTerminar={fim} />)
    avancar(TEMPO.saida + 10)
    expect(fim).toHaveBeenCalledTimes(1)
  })
})
