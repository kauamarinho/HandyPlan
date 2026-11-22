import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Abertura } from './Abertura'

const video = (c: HTMLElement) => c.querySelector('video') as HTMLVideoElement

describe('Abertura (vídeo)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
    sessionStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('toca o vídeo sem som, em tela cheia, e só entrega o app depois do esmaecer', () => {
    const fim = vi.fn()
    const { container } = render(<Abertura aoTerminar={fim} />)
    const v = video(container)
    expect(v.muted).toBe(true)
    expect(v.autoplay).toBe(true)
    fireEvent.ended(v)
    act(() => vi.advanceTimersByTime(200))
    expect(fim).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(250))
    expect(fim).toHaveBeenCalledTimes(1)
    expect(sessionStorage.getItem('handyplan-abertura')).toBe('1')
  })

  it('clicar ou apertar uma tecla pula a abertura', () => {
    const fim = vi.fn()
    const { container } = render(<Abertura aoTerminar={fim} />)
    fireEvent.click(container.firstElementChild as Element)
    act(() => vi.advanceTimersByTime(450))
    expect(fim).toHaveBeenCalledTimes(1)
  })

  it('se o vídeo falhar, não prende a pessoa na abertura', () => {
    const fim = vi.fn()
    const { container } = render(<Abertura aoTerminar={fim} />)
    fireEvent.error(video(container))
    act(() => vi.advanceTimersByTime(450))
    expect(fim).toHaveBeenCalledTimes(1)
  })

  it('com movimento reduzido, pula sozinha', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    const fim = vi.fn()
    render(<Abertura aoTerminar={fim} />)
    act(() => vi.advanceTimersByTime(450))
    expect(fim).toHaveBeenCalledTimes(1)
  })
})
