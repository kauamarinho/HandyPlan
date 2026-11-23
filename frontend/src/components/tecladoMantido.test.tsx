import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './ui/Modal'
import { AbasGuias } from './layout/AbasGuias'
import { useGuiasStore } from '../stores/guiasStore'

/**
 * Os comportamentos de teclado que ficam (acessibilidade, não atalhos): Esc fecha modais e a confirmação de excluir aba.
 * (Os de setas+Shift no widget, Tab no detalhe da Matriz, Tab/Enter do Code e o colar imagem têm testes próprios
 * ou ficam nos componentes; os atalhos globais, como Ctrl K, foram removidos.)
 */
describe('teclado que continua valendo', () => {
  it('Esc fecha um modal', () => {
    const fechar = vi.fn()
    render(
      <Modal aberto titulo="Teste" onFechar={fechar}>
        conteúdo
      </Modal>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(fechar).toHaveBeenCalledTimes(1)
  })

  it('Esc cancela a confirmação de excluir aba', () => {
    const { guias } = useGuiasStore.getState()
    expect(guias.length).toBeGreaterThan(1)
    render(<AbasGuias vertical />)
    fireEvent.click(screen.getAllByRole('button', { name: /^Excluir guia/ })[0])
    const confirmar = screen.getByRole('button', { name: /lixeira/i })
    fireEvent.keyDown(confirmar, { key: 'Escape' })
    expect(screen.queryByRole('button', { name: /lixeira/i })).toBeNull()
  })

  it('não há atalho global: Ctrl K não abre nada', () => {
    const aoTeclar = vi.fn()
    window.addEventListener('keydown', aoTeclar)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    window.removeEventListener('keydown', aoTeclar)
    expect(document.querySelector('[role="combobox"]')).toBeNull()
  })
})
