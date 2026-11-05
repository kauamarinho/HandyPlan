import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SeletorData, SeletorHora } from './SeletoresData'

describe('SeletorHora', () => {
  it('mostra a hora e troca hora e minuto separadamente', async () => {
    const onChange = vi.fn()
    render(<SeletorHora valor="18:00" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /18:00/ }))

    await userEvent.click(screen.getByRole('option', { name: '09' }))
    expect(onChange).toHaveBeenLastCalledWith('09:00')

    await userEvent.click(screen.getByRole('option', { name: '45' }))
    expect(onChange).toHaveBeenLastCalledWith('18:45')
  })
})

describe('SeletorData', () => {
  it('abre o calendário em português e escolhe um dia', async () => {
    const onChange = vi.fn()
    render(<SeletorData valor="2026-11-05" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /5 de nov/i }))

    expect(screen.getByText(/novembro 2026/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /20 de novembro/i }))
    expect(onChange).toHaveBeenCalledWith('2026-11-20')
  })
})
