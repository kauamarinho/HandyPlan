import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useFocoCalendario } from '../stores/calendarioStore'
import { useGuiasStore } from '../stores/guiasStore'
import { formatarDataCurta, inicioDaSemana } from '../lib/datas'
import { Calendario } from './Calendario'
import { Semana } from './Semana'

vi.mock('../api/useTarefas', () => ({ useTarefasPeriodo: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }) }))
vi.mock('../components/BotaoRemoverTarefa', () => ({ BotaoRemoverTarefa: () => null }))

const widget = (id: string) => ({ id, tipo: 'calendario' as const, x: 0, y: 0, w: 0.5, h: 0.5 })

describe('calendários da mesma guia', () => {
  beforeEach(() => {
    useFocoCalendario.setState({ porGrupo: {} })
    useGuiasStore.setState({
      guias: [
        { id: 'g1', nome: 'Um', modelo: 'branco', widgets: [widget('a'), widget('b')] },
        { id: 'g2', nome: 'Dois', modelo: 'branco', widgets: [widget('c')] },
      ],
      ativa: 'g1',
    })
  })

  it('navegar num calendário move os outros da mesma guia, e só eles', async () => {
    render(
      <>
        <Calendario widgetId="a" />
        <Calendario widgetId="b" />
        <Calendario widgetId="c" />
      </>,
    )
    const titulos = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    const [inicial] = titulos()

    await userEvent.click(screen.getAllByRole('button', { name: 'Próximo' })[0])

    const [a, b, c] = titulos()
    expect(a).not.toBe(inicial)
    expect(b).toBe(a)
    expect(c).toBe(inicial)
  })

  it('a programação semanal da guia acompanha o calendário', async () => {
    render(
      <>
        <Calendario widgetId="a" />
        <Semana widgetId="b" />
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }))

    // O calendário (mês) foi para o dia 1 do mês seguinte: a programação mostra a semana desse dia
    const hoje = new Date()
    const semana = inicioDaSemana(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1))
    expect(screen.getByText(new RegExp(`^${formatarDataCurta(semana)} –`))).toBeInTheDocument()
  })
})
