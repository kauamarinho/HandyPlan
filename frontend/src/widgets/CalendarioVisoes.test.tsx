import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { VisaoLista, VisaoMeses, type PropsVisao } from './CalendarioVisoes'
import type { Tarefa } from '../types'

const tarefa = (id: number, titulo: string, inicio: string, extra: Partial<Tarefa> = {}): Tarefa => ({
  id,
  titulo,
  descricao: null,
  inicio,
  duracaoMin: 60,
  recorrencia: null,
  localOrigem: null,
  localDestino: null,
  modoTransporte: null,
  folgaMin: 0,
  status: 'PENDENTE',
  criadoEm: '2026-11-01T00:00:00.000Z',
  ...extra,
})

const hoje = new Date(2026, 10, 11)
const base = (extra: Partial<PropsVisao> = {}): PropsVisao => ({
  tarefas: [tarefa(1, 'Academia', '2026-11-11T17:00:00-03:00'), tarefa(2, 'Dentista', '2026-11-13T15:00:00-03:00'), tarefa(3, 'Cancelada', '2026-11-12T10:00:00-03:00', { status: 'CANCELADA' })],
  eventos: [{ id: 'e1', titulo: 'Prova', inicio: '2026-11-12T09:00:00-03:00', fim: '2026-11-12T11:00:00-03:00', cor: '#ef4444' }],
  hoje,
  corDe: () => '#2563eb',
  corDoConjunto: (h) => h,
  irParaDia: vi.fn(),
  editar: vi.fn(),
  ...extra,
})

describe('visões do calendário', () => {
  it('o trimestre mostra três meses e marca os dias com compromisso', async () => {
    const props = base()
    render(<VisaoMeses ano={2026} mesInicial={9} quantos={3} {...props} />)
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Outubro', 'Novembro', 'Dezembro'])
    // 11/11 tem 1 tarefa; 12/11 tem 1 evento (a tarefa cancelada não conta); 13/11 tem 1 tarefa
    expect(screen.getByRole('button', { name: /quarta-feira, 11 de novembro.*1 compromisso/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /quinta-feira, 12 de novembro.*1 compromisso/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /10 de novembro.*compromisso/i })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /13 de novembro/i }))
    expect(props.irParaDia).toHaveBeenCalledWith(expect.objectContaining({}))
    expect((props.irParaDia as ReturnType<typeof vi.fn>).mock.calls[0][0].getDate()).toBe(13)
  })

  it('o ano mostra os doze meses', () => {
    render(<VisaoMeses ano={2026} mesInicial={0} quantos={12} {...base()} />)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12)
  })

  it('a lista traz só os dias com compromisso, com o nome do dia e as tarefas', () => {
    render(<VisaoLista de={new Date(2026, 10, 10)} dias={10} {...base()} />)
    // dias 11 (tarefa), 12 (evento) e 13 (tarefa); o dia 12 da tarefa cancelada não vira item extra
    const dias = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent ?? '')
    expect(dias).toHaveLength(3)
    expect(dias[0]).toMatch(/quarta-feira/i)
    expect(dias[0]).toMatch(/11\/11\/26/)
    expect(screen.getByText('Academia')).toBeTruthy()
    expect(screen.getByText('Prova')).toBeTruthy()
    expect(screen.getByText('Dentista')).toBeTruthy()
    expect(screen.queryByText('Cancelada')).toBeNull()
  })

  it('a lista sem compromissos mostra um aviso', () => {
    render(<VisaoLista de={new Date(2026, 0, 1)} dias={5} {...base({ tarefas: [], eventos: [] })} />)
    expect(screen.getByText(/nada marcado/i)).toBeTruthy()
  })
})
