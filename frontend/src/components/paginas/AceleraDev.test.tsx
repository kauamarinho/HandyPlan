import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AceleraDev, LINK_ACELERADEV } from './AceleraDev'
import { ler } from '../../lib/rota'

describe('AceleraDev', () => {
  it('mostra a frase de destaque, a logo com texto alternativo e o botão que abre em nova aba com segurança', () => {
    render(<AceleraDev />)
    const titulo = screen.getByRole('heading', { level: 1 })
    // as quebras de linha (br) não têm texto: compara sem espaços
    expect(titulo.textContent?.replace(/\s+/g, '')).toBe('Umamãozinhaparachegarnaprimeiravaga.')
    expect(titulo.querySelector('em')?.textContent).toBe('mãozinha')
    expect(screen.getByRole('img', { name: 'Logo do AceleraDev' })).toBeTruthy()
    for (const botao of screen.getAllByRole('link', { name: /Conhecer o AceleraDev/ })) {
      expect(botao.getAttribute('href')).toBe(LINK_ACELERADEV)
      expect(botao.getAttribute('target')).toBe('_blank')
      expect(botao.getAttribute('rel')).toBe('noopener noreferrer')
    }
  })

  it('não repete preço, desconto nem prazo da oferta', () => {
    render(<AceleraDev />)
    expect(document.body.textContent).not.toMatch(/R\$|%|Black Friday/i)
  })

  it('a rota #/aceleradev existe', () => {
    expect(ler('#/aceleradev')).toEqual({ nome: 'aceleradev', param: undefined })
  })
})
