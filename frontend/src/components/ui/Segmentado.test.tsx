import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Segmentado } from './Segmentado'

describe('Segmentado', () => {
  it('marca a opção ativa e devolve o valor com o tipo original', async () => {
    const onChange = vi.fn()
    render(
      <Segmentado rotulo="Período" valor={30} onChange={onChange} opcoes={[7, 30, 90].map((p) => ({ valor: p, rotulo: `${p}d` }))} />,
    )
    expect(screen.getByRole('tab', { name: '30d' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('tab', { name: '7d' }))
    expect(onChange).toHaveBeenCalledWith(7)
  })
})
