import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Agentes } from './Agentes'
import { AGENTES } from './agentes.config'

describe('Agentes', () => {
  it('mostra um cartão por agente, com nome e descrição curta', () => {
    render(<Agentes />)
    for (const a of AGENTES) {
      expect(screen.getByRole('button', { name: new RegExp(a.nome) })).toBeInTheDocument()
      expect(screen.getByText(a.descricao)).toBeInTheDocument()
    }
  })

  it('abre a descrição completa ao clicar e fecha com Esc, com o X e clicando fora', () => {
    render(<Agentes />)
    const abrir = () => fireEvent.click(screen.getByRole('button', { name: new RegExp(AGENTES[0].nome) }))
    abrir()
    expect(screen.getByRole('dialog', { name: AGENTES[0].nome })).toBeInTheDocument()
    expect(screen.getByText(AGENTES[0].descricaoCompleta.split(/\n\s*\n/)[0])).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()

    abrir()
    fireEvent.click(screen.getAllByRole('button', { name: 'Fechar' })[1])
    expect(screen.queryByRole('dialog')).toBeNull()

    abrir()
    fireEvent.click(screen.getAllByRole('button', { name: 'Fechar' })[0])
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
