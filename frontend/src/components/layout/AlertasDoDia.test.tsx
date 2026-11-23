import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const toast = vi.hoisted(() => Object.assign(vi.fn(), { dismiss: vi.fn() }))
vi.mock('sonner', () => ({ toast }))

const est = vi.hoisted(() => ({ tarefas: [] as unknown[], agora: new Date('2026-11-22T21:00:00') }))
vi.mock('../../api/useTarefas', () => ({ useTarefasHoje: () => ({ data: est.tarefas }) }))
vi.mock('../../lib/useAgora', () => ({ useAgora: () => est.agora }))

import { useAparenciaStore } from '../../lib/aparencia'
import { AlertasDoDia } from './AlertasDoDia'

describe('AlertasDoDia', () => {
  beforeEach(() => {
    toast.mockClear()
    toast.dismiss.mockClear()
    useAparenciaStore.setState({ alertas: true })
    est.tarefas = [{ id: 1, titulo: 'Jantar', status: 'PENDENTE', inicio: '2026-11-22T20:00:00', duracaoMin: 120 }]
  })

  it('mostra o evento em andamento como aviso flutuante, sem ocupar espaço na tela', () => {
    const { container } = render(<AlertasDoDia />)
    expect(container).toBeEmptyDOMElement()
    expect(toast).toHaveBeenCalledWith('“Jantar” está acontecendo', expect.objectContaining({ description: expect.stringContaining('vai até'), action: expect.objectContaining({ label: 'Abrir' }), cancel: expect.objectContaining({ label: 'Desativar alertas' }) }))
  })

  it('com os alertas desligados, não mostra nada', () => {
    useAparenciaStore.setState({ alertas: false })
    render(<AlertasDoDia />)
    expect(toast).not.toHaveBeenCalled()
  })

  it('"Desativar alertas" desliga a preferência', () => {
    render(<AlertasDoDia />)
    const { cancel } = toast.mock.calls[0][1] as { cancel: { onClick: () => void } }
    cancel.onClick()
    expect(useAparenciaStore.getState().alertas).toBe(false)
  })
})
