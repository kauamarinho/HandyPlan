import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ESTILO_PADRAO, type Elemento } from '../../../lib/desenho'
import { useDesenhoStore, useDesenhoUi } from '../../../stores/desenhoStore'
import { BarraDeDesenho } from './BarraDeDesenho'

const el = (id: string): Elemento => ({ ...ESTILO_PADRAO, id, tipo: 'retangulo', x: 0, y: 0, w: 50, h: 50, angulo: 0 })

describe('BarraDeDesenho', () => {
  beforeEach(() => {
    useDesenhoStore.setState({ porGuia: {} })
    useDesenhoUi.setState({ ferramenta: 'selecao', travada: false, selecao: [], editandoTexto: null, estilo: ESTILO_PADRAO })
  })

  it('tem as ferramentas na ordem do Excalidraw e nenhuma indicação de atalho', () => {
    const { container } = render(<BarraDeDesenho guiaId="g" />)
    const nomes = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(nomes.slice(0, 13)).toEqual([
      'Travar a ferramenta',
      'Mover a tela',
      'Seleção',
      'Retângulo',
      'Losango',
      'Elipse',
      'Seta',
      'Linha',
      'Desenho livre',
      'Texto',
      'Imagem',
      'Borracha',
      'Mais opções',
    ])
    expect(container.querySelector('kbd, [aria-keyshortcuts]')).toBeNull()
    expect(container.textContent).not.toMatch(/Ctrl|Alt|Hold/)
  })

  it('clicar de novo na ferramenta ativa a desmarca e o painel some', () => {
    render(<BarraDeDesenho guiaId="g" />)
    fireEvent.click(screen.getByRole('button', { name: 'Retângulo' }))
    expect(screen.getByRole('group', { name: 'Propriedades' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retângulo' }))
    expect(useDesenhoUi.getState().ferramenta).toBe('selecao')
    expect(screen.queryByRole('group', { name: 'Propriedades' })).toBeNull()
  })

  it('escolher uma ferramenta a ativa; a trava mantém a escolha', () => {
    render(<BarraDeDesenho guiaId="g" />)
    fireEvent.click(screen.getByRole('button', { name: 'Elipse' }))
    expect(useDesenhoUi.getState().ferramenta).toBe('elipse')
    fireEvent.click(screen.getByRole('button', { name: 'Travar a ferramenta' }))
    expect(useDesenhoUi.getState().travada).toBe(true)
  })

  it('não há seletor de cor do traço (ele segue o tema)', () => {
    useDesenhoStore.getState().confirmar('g', [el('a')])
    useDesenhoUi.setState({ selecao: ['a'] })
    render(<BarraDeDesenho guiaId="g" />)
    expect(screen.queryByRole('radiogroup', { name: 'Cor do traço' })).toBeNull()
    expect(screen.queryByText('Traço')).toBeNull()
  })

  it('o painel de propriedades muda o estilo do que está selecionado, com desfazer', () => {
    useDesenhoStore.getState().confirmar('g', [el('a')])
    useDesenhoUi.setState({ selecao: ['a'] })
    render(<BarraDeDesenho guiaId="g" />)
    fireEvent.click(screen.getByRole('radio', { name: '#ffc9c9' }))
    expect(useDesenhoStore.getState().porGuia.g[0].preenchimento).toBe('#ffc9c9')
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(useDesenhoStore.getState().porGuia.g[0].preenchimento).toBe('transparent')
  })

  it('duplica, agrupa, ordena e exclui pelos botões', () => {
    useDesenhoStore.getState().confirmar('g', [el('a'), el('b')])
    useDesenhoUi.setState({ selecao: ['a', 'b'] })
    render(<BarraDeDesenho guiaId="g" />)
    fireEvent.click(screen.getByRole('button', { name: 'Agrupar' }))
    const lista = useDesenhoStore.getState().porGuia.g
    expect(lista[0].grupo).toBeDefined()
    expect(lista[0].grupo).toBe(lista[1].grupo)
    fireEvent.click(screen.getByRole('button', { name: 'Duplicar' }))
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(4)
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(2)
  })
})
