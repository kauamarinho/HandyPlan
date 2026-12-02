import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFinancasStore } from '../stores/financasStore'
import { FinLancamentos } from './Financas'
import { StatementImport } from './StatementImport'

const CSV = 'Data;Descrição;Valor\n01/11/2026;Salário;5.200,00\n03/11/2026;Mercado;-152,35\n04/11/2026;Sem valor;\n'

/** Arquivo cujo texto só fica pronto quando o teste mandar (para ver o estado "lendo"). */
function slowFile(name: string, content: string) {
  const file = new File([content], name)
  let release: () => void = () => undefined
  const ready = new Promise<string>((resolve) => {
    release = () => resolve(content)
  })
  Object.defineProperty(file, 'text', { value: () => ready })
  return { file, release }
}

function openAndChoose(file: File) {
  fireEvent.click(screen.getByRole('button', { name: /Importar extrato/ }))
  const dialog = screen.getByRole('dialog', { name: 'Importar extrato' })
  fireEvent.change(within(dialog).getByLabelText('Arquivo do extrato'), { target: { files: [file] } })
  return dialog
}

// Nenhum número ou "nenhum" pode aparecer antes de a leitura terminar bem
const countsShown = (dialog: HTMLElement) => within(dialog).queryByText(/novos|Nenhum lançamento novo/)

beforeEach(() => {
  useFinancasStore.setState({ lancamentos: [] })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('importar extrato', () => {
  it('o botão fica no componente Lançamentos', () => {
    render(<FinLancamentos />)
    expect(screen.getByRole('button', { name: /Importar extrato/ })).toBeInTheDocument()
  })

  it('carregando: mostra que está lendo, sem contagem', async () => {
    render(<StatementImport />)
    const { file, release } = slowFile('extrato.csv', CSV)
    const dialog = openAndChoose(file)
    expect(within(dialog).getByRole('status')).toHaveTextContent('Lendo extrato.csv')
    expect(countsShown(dialog)).toBeNull()
    expect(within(dialog).queryByText('0')).toBeNull()
    release()
    await waitFor(() => expect(within(dialog).getByText('novos')).toBeInTheDocument())
  })

  it('erro: mensagem em português, sem contagem e sem gravar nada', async () => {
    render(<StatementImport />)
    const dialog = openAndChoose(new File(['%PDF-1.4'], 'extrato.pdf'))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Formato não aceito. Escolha um extrato em CSV ou OFX')
    expect(countsShown(dialog)).toBeNull()
    expect(within(dialog).queryByText('0')).toBeNull()
    expect(useFinancasStore.getState().lancamentos).toEqual([])
  })

  it('prévia com contagem e confirmação: os lançamentos entram nas finanças', async () => {
    render(<StatementImport />)
    const dialog = openAndChoose(new File([CSV], 'extrato.csv'))
    await within(dialog).findByText('novos')
    expect(within(dialog).getByText('novos').nextSibling).toHaveTextContent('2')
    expect(within(dialog).getByText('inválidos').nextSibling).toHaveTextContent('1')
    // Nada é gravado antes de confirmar
    expect(useFinancasStore.getState().lancamentos).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: 'Importar 2 lançamentos' }))
    expect(useFinancasStore.getState().lancamentos.map((l) => [l.tipo, l.descricao, l.valor, l.data])).toEqual([
      ['receita', 'Salário', 5200, '2026-11-01'],
      ['despesa', 'Mercado', 152.35, '2026-11-03'],
    ])
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('sucesso vazio: "nenhum lançamento novo" só depois de ler, quando tudo já existe', async () => {
    useFinancasStore.setState({
      lancamentos: [
        { id: 'a', tipo: 'receita', descricao: 'Salário', valor: 5200, categoria: 'Salário', data: '2026-11-01' },
        { id: 'b', tipo: 'despesa', descricao: 'Mercado', valor: 152.35, categoria: 'Alimentação', data: '2026-11-03' },
      ],
    })
    render(<StatementImport />)
    const dialog = openAndChoose(new File([CSV], 'extrato.csv'))
    expect(await within(dialog).findByText(/Nenhum lançamento novo/)).toBeInTheDocument()
    expect(within(dialog).getByText('repetidos (ignorados)').nextSibling).toHaveTextContent('2')
    expect(within(dialog).queryByRole('button', { name: /^Importar \d/ })).toBeNull()
  })

  it('o conteúdo do extrato não sai do navegador: nenhuma requisição na leitura nem na confirmação', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open')
    const xhrSend = vi.spyOn(XMLHttpRequest.prototype, 'send')
    const beacon = vi.fn(() => true)
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
    render(<StatementImport />)
    const dialog = openAndChoose(new File([CSV], 'extrato.csv'))
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Importar 2 lançamentos' }))
    expect(useFinancasStore.getState().lancamentos).toHaveLength(2)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(xhrOpen).not.toHaveBeenCalled()
    expect(xhrSend).not.toHaveBeenCalled()
    expect(beacon).not.toHaveBeenCalled()
  })

  it('a área de importação leva à página Segurança', () => {
    location.hash = ''
    render(<StatementImport />)
    fireEvent.click(screen.getByRole('button', { name: /Importar extrato/ }))
    fireEvent.click(screen.getByRole('button', { name: /Como seus dados são protegidos/ }))
    expect(location.hash).toBe('#/seguranca')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
