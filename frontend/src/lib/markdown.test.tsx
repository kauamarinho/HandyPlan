import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { alternarTarefa, enderecoSeguro, renderizarMarkdown } from './markdown'

const html = (md: string) => render(<div>{renderizarMarkdown(md)}</div>).container

describe('markdown', () => {
  it('renderiza títulos, ênfases, código inline e citações', () => {
    const c = html('# Oi\n\nTexto **forte**, *leve* e `x`.\n\n> citado')
    expect(c.querySelector('h1')?.textContent).toBe('Oi')
    expect(c.querySelector('strong')?.textContent).toBe('forte')
    expect(c.querySelector('em')?.textContent).toBe('leve')
    expect(c.querySelector('code')?.textContent).toBe('x')
    expect(c.querySelector('blockquote')?.textContent).toBe('citado')
  })

  it('renderiza listas, listas aninhadas e de tarefas', () => {
    const c = html('- a\n  - b\n- c\n\n1. um\n2. dois\n\n- [x] feito\n- [ ] falta')
    expect(c.querySelectorAll('ul').length).toBeGreaterThanOrEqual(3)
    expect(c.querySelector('ol')?.querySelectorAll('li')).toHaveLength(2)
    const caixas = c.querySelectorAll<HTMLInputElement>('input[type=checkbox]')
    expect([...caixas].map((x) => x.checked)).toEqual([true, false])
  })

  it('renderiza bloco de código e tabela', () => {
    const c = html('```js\nconst a = 1 < 2\n```\n\n| A | B |\n|---|:-:|\n| 1 | 2 |')
    expect(c.querySelector('pre code')?.textContent).toBe('const a = 1 < 2')
    expect(c.querySelectorAll('th')).toHaveLength(2)
    expect(c.querySelector('td')?.textContent).toBe('1')
  })

  it('marcar uma tarefa devolve a linha certa', () => {
    const aoAlternar = vi.fn()
    const { container } = render(<div>{renderizarMarkdown('texto\n\n- [ ] a\n- [ ] b', { aoAlternarTarefa: aoAlternar })}</div>)
    fireEvent.click(container.querySelectorAll('input')[1])
    expect(aoAlternar).toHaveBeenCalledWith(3)
    expect(alternarTarefa('texto\n\n- [ ] a\n- [ ] b', 3)).toBe('texto\n\n- [ ] a\n- [x] b')
  })

  describe('segurança (XSS)', () => {
    it('HTML no texto aparece como texto, nunca como elemento', () => {
      const c = html('<img src=x onerror=alert(1)>\n\n<script>alert(1)</script>\n\n**<b>oi</b>**')
      expect(c.querySelector('img')).toBeNull()
      expect(c.querySelector('script')).toBeNull()
      expect(c.querySelector('b')).toBeNull()
      expect(c.textContent).toContain('<script>alert(1)</script>')
    })

    it('links perigosos não viram link', () => {
      const c = html('[a](javascript:alert(1)) [b](data:text/html,x) [c](vbscript:x) [ok](https://exemplo.com) [m](mailto:a@b.com)')
      expect([...c.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['https://exemplo.com', 'mailto:a@b.com'])
    })

    it('links abrem em outra aba, sem referência', () => {
      const c = html('[ok](https://exemplo.com)')
      const a = c.querySelector('a') as HTMLAnchorElement
      expect(a.target).toBe('_blank')
      expect(a.rel).toContain('noopener')
      expect(screen.queryByRole('script')).toBeNull()
    })

    it('enderecoSeguro', () => {
      expect(enderecoSeguro('JavaScript:alert(1)')).toBeNull()
      expect(enderecoSeguro(' javascript:alert(1)')).toBeNull()
      expect(enderecoSeguro('https://a.com')).toBe('https://a.com')
    })
  })
})
