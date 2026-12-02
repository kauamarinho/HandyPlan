import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ler } from '../../lib/rota'
import { PAGINAS } from '../layout/navegacao'
import { Seguranca } from './Seguranca'

describe('página Segurança', () => {
  it('é uma aba fixa, com rota própria', () => {
    expect(PAGINAS.find((p) => p.rota === 'seguranca')?.rotulo).toBe('Segurança')
    expect(ler('#/seguranca')).toEqual({ nome: 'seguranca', param: undefined })
  })

  it('explica extrato, finanças, backup, sessão e limites', () => {
    render(<Seguranca />)
    for (const titulo of ['O extrato não sai do aparelho', 'Finanças ficam só neste aparelho', 'Backup e como apagar', 'Login, cookies e sessão', 'O que não é garantido']) {
      expect(screen.getByRole('heading', { name: titulo })).toBeInTheDocument()
    }
    expect(screen.getByText('Sem cifra no aparelho')).toBeInTheDocument()
    expect(screen.getByText(/Sair e apagar os dados deste aparelho/)).toBeInTheDocument()
  })
})
