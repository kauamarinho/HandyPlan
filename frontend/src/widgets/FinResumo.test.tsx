import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FinResumo } from './Financas'

describe('Resumo financeiro como a prévia', () => {
  it('três cartões em fileira, cada um com o próprio contorno, sem moldura do widget em volta', () => {
    render(<FinResumo className="h-full" />)
    const widget = screen.getByRole('heading', { name: /Resumo financeiro/ }).closest('section') as HTMLElement
    // A moldura do widget sai: sem borda, sem fundo e sem sombra, e não estica até o fim da vaga
    expect(widget.className).toMatch(/!border-0/)
    expect(widget.className).toMatch(/!shadow-none/)
    expect(widget.className).toMatch(/!bg-transparent/)
    expect(widget.className).toMatch(/!h-auto/)
    // Largura contida e centralizada, como a prévia (1040 px)
    expect(widget.className).toMatch(/max-w-\[1040px\]/)
    expect(widget.className).toMatch(/mx-auto/)

    const cartoes = ['Saldo do mês', 'Receitas', 'Despesas'].map((r) => screen.getByText(r).parentElement as HTMLElement)
    expect(cartoes[0].parentElement?.className).toMatch(/\bflex\b/)
    expect(new Set(cartoes.map((c) => c.parentElement))).toHaveProperty('size', 1)
    for (const c of cartoes) {
      expect(c.className).toMatch(/\bborder\b/)
      // Altura compacta, a da prévia: não estica com a vaga
      expect(c.className).toMatch(/h-\[74px\]/)
    }
  })
})
