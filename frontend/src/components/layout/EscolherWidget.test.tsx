import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/catalogo', () => ({
  useCatalogo: () => [
    { id: 'agenda', nome: 'Agenda', itens: [{ tipo: 'calendario', icone: null, titulo: 'Calendário', descricao: '' }] },
    { id: 'tarefas', nome: 'Tarefas', itens: [{ tipo: 'tarefas', icone: null, titulo: 'Lista de tarefas', descricao: '' }] },
  ],
}))

import { EscolherWidget } from './EscolherWidget'

const grupo = (nome: string) => screen.getByRole('button', { name: new RegExp(nome) })

describe('EscolherWidget', () => {
  it('abre só o primeiro grupo no início', () => {
    render(<EscolherWidget aoEscolher={vi.fn()} />)
    expect(grupo('Agenda').getAttribute('aria-expanded')).toBe('true')
    expect(grupo('Tarefas').getAttribute('aria-expanded')).toBe('false')
  })

  it('fecha o grupo aberto ao abrir outro', () => {
    render(<EscolherWidget aoEscolher={vi.fn()} />)
    fireEvent.click(grupo('Tarefas'))
    expect(grupo('Tarefas').getAttribute('aria-expanded')).toBe('true')
    expect(grupo('Agenda').getAttribute('aria-expanded')).toBe('false')
  })

  it('fecha o grupo ao clicar nele de novo', () => {
    render(<EscolherWidget aoEscolher={vi.fn()} />)
    fireEvent.click(grupo('Agenda'))
    expect(grupo('Agenda').getAttribute('aria-expanded')).toBe('false')
    expect(grupo('Tarefas').getAttribute('aria-expanded')).toBe('false')
  })
})
