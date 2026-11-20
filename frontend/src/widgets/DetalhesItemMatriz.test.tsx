import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { adicionarItem, adicionarItemChecklist, matrizPadrao } from '../lib/matriz'
import { useMatrizStore } from '../stores/quadrosStore'
import { Matriz } from './Matriz'

const ID = 'm1'

function semear(comChecklist = false) {
  let m = matrizPadrao()
  m = adicionarItem(m, m.linhas[0].id, m.colunas[0].id, 'Estudar')
  if (comChecklist) {
    const id = m.itens[0].id
    m = adicionarItemChecklist(m, id, 'Ler')
    m = adicionarItemChecklist(m, id, 'Resumir')
  }
  useMatrizStore.setState({ matrizes: { [ID]: m } })
}

const itemNaCelula = () => screen.getByRole('button', { name: /Estudar/ })

beforeEach(() => useMatrizStore.setState({ matrizes: {} }))

describe('detalhes do item da matriz', () => {
  it('Enter no item abre o painel com o foco no campo de texto', async () => {
    semear()
    const user = userEvent.setup()
    render(<Matriz widgetId={ID} />)
    itemNaCelula().focus()
    await user.keyboard('{Enter}')
    const painel = screen.getByRole('dialog', { name: 'Detalhes do item' })
    expect(within(painel).getByLabelText('Texto')).toHaveFocus()
  })

  it('Tab fica preso dentro do painel nos dois sentidos', async () => {
    semear()
    const user = userEvent.setup()
    render(<Matriz widgetId={ID} />)
    await user.click(itemNaCelula())
    const painel = screen.getByRole('dialog', { name: 'Detalhes do item' })
    const pronto = within(painel).getByRole('button', { name: 'Pronto' })
    pronto.focus()
    await user.tab()
    expect(painel).toContainElement(document.activeElement as HTMLElement)
    expect(within(painel).getByLabelText('Texto')).toHaveFocus()
    await user.tab({ shift: true })
    expect(pronto).toHaveFocus()
  })

  it('Esc fecha o painel e devolve o foco ao item', async () => {
    semear()
    const user = userEvent.setup()
    render(<Matriz widgetId={ID} />)
    await user.click(itemNaCelula())
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() => expect(itemNaCelula()).toHaveFocus())
  })

  it('marcar um passo do checklist atualiza o contador x/y', async () => {
    semear(true)
    const user = userEvent.setup()
    render(<Matriz widgetId={ID} />)
    await user.click(itemNaCelula())
    const painel = screen.getByRole('dialog', { name: 'Detalhes do item' })
    expect(within(painel).getByRole('heading', { name: 'Checklist (0/2)' })).toBeInTheDocument()
    await user.click(within(painel).getByLabelText('Feito: Ler'))
    expect(within(painel).getByRole('heading', { name: 'Checklist (1/2)' })).toBeInTheDocument()
    expect(itemNaCelula()).toHaveTextContent('1/2')
  })
})
