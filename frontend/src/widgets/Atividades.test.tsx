import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Tarefa } from '../types'
import { DiasMaisAtivos } from './Atividades'
import { usePeriodosStore } from './graficos'

const tarefa = (id: number, inicio: string) => ({ id, titulo: `T${id}`, inicio, status: 'PENDENTE' }) as Tarefa

// Hoje: qui, 12/11/2026. Semana de 5/10: 3 atividades; semanas de 2/11 e 9/11: 2 cada. Outubro: 3; novembro: 4.
// Por dia da semana: terça tem 3 (6/10, 3/11, 10/11).
const tarefas = [
  tarefa(1, '2026-10-05T10:00:00-03:00'),
  tarefa(2, '2026-10-06T10:00:00-03:00'),
  tarefa(3, '2026-10-07T10:00:00-03:00'),
  tarefa(4, '2026-11-03T10:00:00-03:00'),
  tarefa(5, '2026-11-04T10:00:00-03:00'),
  tarefa(6, '2026-11-09T10:00:00-03:00'),
  tarefa(7, '2026-11-10T10:00:00-03:00'),
  tarefa(8, '2026-11-20T10:00:00-03:00'), // ainda não aconteceu: não conta
]
vi.mock('../api/useTarefas', () => ({ useTarefasPeriodo: () => ({ data: tarefas, isLoading: false, isError: false, refetch: vi.fn() }) }))

describe('atividades por dia, semana e mês', () => {
  beforeEach(() => {
    usePeriodosStore.setState({ porWidget: {} })
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 12, 12))
  })
  afterEach(() => vi.useRealTimers())

  it('no dia, aponta o dia da semana mais cheio', () => {
    render(<DiasMaisAtivos />)
    expect(screen.getByText('Dias com mais atividades')).toBeInTheDocument()
    expect(screen.getByText('O dia mais cheio é terça')).toBeInTheDocument()
  })

  it('na semana, aponta a semana mais cheia', () => {
    render(<DiasMaisAtivos opcoes={{ periodo: 'semana' }} />)
    expect(screen.getByText('Mais atividades: semana de 5 de out')).toBeInTheDocument()
  })

  it('no mês, aponta o mês mais cheio, sem contar o que ainda não aconteceu', () => {
    render(<DiasMaisAtivos opcoes={{ periodo: 'mes' }} />)
    expect(screen.getByText('Mais atividades: novembro de 2026')).toBeInTheDocument()
  })

  it('o ícone de período troca a visão do widget', async () => {
    // O jsdom não tem captura de ponteiro nem rolagem, que o menu do Radix usa ao abrir
    Element.prototype.hasPointerCapture ??= () => false
    Element.prototype.releasePointerCapture ??= () => {}
    Element.prototype.scrollIntoView ??= () => {}
    render(<DiasMaisAtivos />)
    await userEvent.click(screen.getByRole('combobox', { name: 'Período' }))
    await userEvent.click(await screen.findByRole('option', { name: /Mês/ }))
    expect(screen.getByText('Meses com mais atividades')).toBeInTheDocument()
  })
})
