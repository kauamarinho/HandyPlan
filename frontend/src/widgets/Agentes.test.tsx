import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { criarWidgetDoAgente } from './Agentes'
import { AGENTES } from './agentes.config'
import { WIDGETS } from './registro'

describe('widgets dos agentes', () => {
  it('cada agente do config é um widget próprio na categoria Programação', () => {
    for (const a of AGENTES) {
      const def = WIDGETS[`agente-${a.id}`]
      expect(def.categoria).toBe('programacao')
      expect(def.titulo).toBe(a.nome)
    }
    expect(new Set(AGENTES.map((a) => a.id)).size).toBe(AGENTES.length)
  })

  it('mostra avatar, nome e descrição; com imagem usa a imagem, sem imagem usa o avatar padrão', () => {
    const Com = criarWidgetDoAgente({ ...AGENTES[0], avatar: '/agentes/x.webp' })
    const { container, rerender } = render(<Com />)
    expect(screen.getByText(AGENTES[0].nome)).toBeInTheDocument()
    expect(screen.getByText(AGENTES[0].descricao)).toBeInTheDocument()
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/agentes/x.webp')
    const Sem = criarWidgetDoAgente({ ...AGENTES[0], avatar: undefined })
    rerender(<Sem />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg.lucide-user-round')).not.toBeNull()
  })

  it('abre a descrição completa ao clicar e fecha com Esc, com o X e clicando fora', () => {
    const W = criarWidgetDoAgente(AGENTES[0])
    render(<W />)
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
