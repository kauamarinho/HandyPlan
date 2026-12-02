import { render, screen, within } from '@testing-library/react'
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

  it('mostra os projetos da comunidade num carrossel, cada um com link seguro para nova aba', () => {
    render(<AceleraDev />)
    const carrossel = screen.getByRole('region', { name: 'Projetos da comunidade Acelera Dev' })
    expect(carrossel.getAttribute('aria-roledescription')).toBe('carrossel')
    const abrir = screen.getAllByRole('link', { name: /Abrir o projeto/ })
    expect(abrir).toHaveLength(10)
    for (const a of abrir) {
      expect(a.getAttribute('target')).toBe('_blank')
      expect(a.getAttribute('rel')).toBe('noopener noreferrer')
    }
    expect(screen.getByRole('button', { name: 'Projetos anteriores' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Próximos projetos' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Acelera Hub/ }).getAttribute('href')).toBe('https://hub.aceleradev.com.br/')
  })

  it('o carrossel só tem setas e bolinhas: sem botão de play ou troca automática', () => {
    render(<AceleraDev />)
    const carrossel = screen.getByRole('region', { name: 'Projetos da comunidade Acelera Dev' })
    const botoes = within(carrossel).getAllByRole('button')
    const nomes = botoes.map((b) => b.getAttribute('aria-label') ?? b.textContent ?? '')
    expect(nomes.filter((n) => /^Ir para a página \d+ de \d+$/.test(n)).length).toBeGreaterThan(0)
    expect(nomes.filter((n) => !/^(Projetos anteriores|Próximos projetos|Ir para a página \d+ de \d+)$/.test(n))).toEqual([])
    expect(botoes.some((b) => b.hasAttribute('aria-pressed'))).toBe(false)
  })

  it('a rota #/aceleradev existe', () => {
    expect(ler('#/aceleradev')).toEqual({ nome: 'aceleradev', param: undefined })
  })
})
