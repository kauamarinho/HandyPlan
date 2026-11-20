import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGuiasStore, type Guia } from '../../stores/guiasStore'
import { useZoomPainel } from './painel/zoom'

vi.mock('../../widgets/registro', () => ({
  WIDGETS: new Proxy({}, { get: () => ({ titulo: 'Bloco', icone: null, descricao: '', categoria: 'conteudo', w: 4, h: 4, Componente: () => null }) }),
}))

import { Painel } from './Painel'

const guia: Guia = {
  id: 'g1',
  nome: 'Livre',
  modelo: 'branco',
  livre: true,
  widgets: [
    { id: 'a', tipo: 'texto', x: 0.05, y: 0.05, w: 0.2, h: 0.2 },
    { id: 'b', tipo: 'texto', x: 0.5, y: 0.5, w: 0.2, h: 0.2 },
  ],
  conexoes: [{ id: 'c1', de: 'a', para: 'b', ladoDe: 'direita', ladoPara: 'esquerda' }],
}

const seta = () => document.querySelector<SVGPathElement>('path[stroke="transparent"]') as SVGPathElement

beforeEach(() => {
  HTMLElement.prototype.scrollTo = vi.fn() as unknown as typeof HTMLElement.prototype.scrollTo
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia
  useZoomPainel.setState({ livre: true })
  useGuiasStore.setState({ guias: [structuredClone(guia)], ativa: 'g1', editando: false })
})

describe('setas do modo livre', () => {
  it('selecionar uma seta e apertar Delete a apaga', () => {
    render(<Painel />)
    fireEvent.pointerDown(seta())
    fireEvent.keyDown(window, { key: 'Delete' })
    expect(useGuiasStore.getState().guias[0].conexoes).toEqual([])
  })

  it('Backspace também apaga a seta selecionada', () => {
    render(<Painel />)
    fireEvent.pointerDown(seta())
    fireEvent.keyDown(window, { key: 'Backspace' })
    expect(useGuiasStore.getState().guias[0].conexoes).toEqual([])
  })

  it('sem seta selecionada, Delete não apaga nada', () => {
    render(<Painel />)
    fireEvent.keyDown(window, { key: 'Delete' })
    expect(useGuiasStore.getState().guias[0].conexoes).toHaveLength(1)
  })

  it('digitando num campo, Delete não apaga a seta', () => {
    render(
      <>
        <Painel />
        <input aria-label="campo" />
      </>,
    )
    fireEvent.pointerDown(seta())
    fireEvent.keyDown(screen.getByLabelText('campo'), { key: 'Delete' })
    expect(useGuiasStore.getState().guias[0].conexoes).toHaveLength(1)
  })

  it('com um diálogo aberto, Delete não apaga a seta', () => {
    render(
      <>
        <Painel />
        <div role="dialog" aria-label="Detalhes" />
      </>,
    )
    fireEvent.pointerDown(seta())
    fireEvent.keyDown(window, { key: 'Delete' })
    expect(useGuiasStore.getState().guias[0].conexoes).toHaveLength(1)
  })

  it('a seta selecionada não ganha botão de apagar', () => {
    render(<Painel />)
    fireEvent.pointerDown(seta())
    expect(screen.queryByRole('button', { name: /apagar a seta/i })).toBeNull()
  })
})
