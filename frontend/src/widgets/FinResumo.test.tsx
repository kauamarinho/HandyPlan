import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FinResumo } from './Financas'

describe('Resumo financeiro', () => {
  it('três cartões em fileira, cada um com o próprio contorno, dentro da moldura branca do widget', () => {
    render(<FinResumo className="h-full" />)
    const widget = screen.getByRole('heading', { name: /Resumo financeiro/ }).closest('section') as HTMLElement
    // A moldura do widget (fundo, borda e sombra da classe card) fica
    expect(widget.className).toMatch(/\bcard\b/)
    expect(widget.className).not.toMatch(/!border-0|!shadow-none|!bg-transparent/)
    // O widget ocupa a vaga inteira, então no modo editar a proporção acompanha a caixa: nada de altura nem largura fixas
    expect(widget.className).toMatch(/\bh-full\b/)
    expect(widget.className).not.toMatch(/!h-auto|max-w-\[|mx-auto/)

    const cartoes = ['Saldo do mês', 'Receitas', 'Despesas'].map((r) => screen.getByText(r).parentElement as HTMLElement)
    expect(cartoes[0].parentElement?.className).toMatch(/\bflex\b/)
    expect(new Set(cartoes.map((c) => c.parentElement))).toHaveProperty('size', 1)
    for (const c of cartoes) {
      expect(c.className).toMatch(/\bborder\b/)
      // Altura mínima compacta, a da prévia, e os cartões crescem com a vaga
      expect(c.className).toMatch(/min-h-\[74px\]/)
      expect(c.className).not.toMatch(/(^|\s)h-\[74px\]/)
      expect(c.parentElement?.className).toMatch(/min-h-full/)
      // O conteúdo escala com o cartão (unidades de contêiner), em vez de ficar pequeno no meio dele
      expect(c.className).toMatch(/container-type:size/)
    }
  })
})
