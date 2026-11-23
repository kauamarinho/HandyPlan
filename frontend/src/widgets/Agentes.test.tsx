import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAgentesStore } from '../stores/agentesStore'
import { Agentes } from './Agentes'
import { ICONES_DE_AGENTE } from './agentes.config'
import { WIDGETS } from './registro'

const lista = () => useAgentesStore.getState().porWidget.w ?? []

describe('widget Agentes', () => {
  beforeEach(() => useAgentesStore.setState({ porWidget: {} }))

  it('é um widget só, na categoria Programação', () => {
    expect(WIDGETS.agentes.categoria).toBe('programacao')
    expect(Object.keys(WIDGETS).filter((t) => t.startsWith('agente-'))).toHaveLength(0)
  })

  it('o + cria um agente vazio e abre a edição; salvar guarda ícone, nome e descrição livres', () => {
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Adicionar agente' })[0])
    expect(lista()).toHaveLength(1)
    expect(lista()[0]).toMatchObject({ nome: '', descricao: '', icone: '' })
    const janela = screen.getByRole('dialog', { name: 'Novo agente' })
    // a grade traz o padrão mais os ícones da config
    expect(within(janela).getAllByRole('radio')).toHaveLength(ICONES_DE_AGENTE.length + 1)
    fireEvent.click(within(janela).getByRole('radio', { name: ICONES_DE_AGENTE[2].rotulo }))
    fireEvent.change(within(janela).getByPlaceholderText('Nome do agente'), { target: { value: 'Meu revisor' } })
    fireEvent.change(within(janela).getByPlaceholderText('O que esse agente faz'), { target: { value: 'Lê o diff.\n\nE avisa.' } })
    fireEvent.click(within(janela).getByRole('button', { name: 'Salvar' }))
    expect(lista()[0]).toEqual({ id: expect.any(String), icone: ICONES_DE_AGENTE[2].caminho, nome: 'Meu revisor', descricao: 'Lê o diff.\n\nE avisa.' })
    expect(screen.getByText('Meu revisor')).toBeInTheDocument()
  })

  it('cancelar a edição de um agente recém-criado o descarta', () => {
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Adicionar agente' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(lista()).toHaveLength(0)
  })

  it('clicar no cartão abre a descrição completa, que fecha com Esc', () => {
    const id = useAgentesStore.getState().adicionar('w')
    useAgentesStore.getState().editar('w', id, { nome: 'Ana', descricao: 'Primeiro.\n\nSegundo.' })
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getByTitle('Ver a descrição completa'))
    const janela = screen.getByRole('dialog', { name: 'Ana' })
    expect(within(janela).getByText('Segundo.')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('só uma ação de editar por cartão, e excluir pede confirmação', () => {
    const id = useAgentesStore.getState().adicionar('w')
    useAgentesStore.getState().editar('w', id, { nome: 'Ana' })
    render(<Agentes widgetId="w" />)
    expect(screen.getAllByRole('button', { name: /^Editar/ })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Ana' }))
    expect(lista()).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(lista()).toHaveLength(0)
  })

  it('sem imagem usa o avatar padrão de perfil', () => {
    const id = useAgentesStore.getState().adicionar('w')
    useAgentesStore.getState().editar('w', id, { nome: 'Ana' })
    const { container } = render(<Agentes widgetId="w" />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg.lucide-user-round')).not.toBeNull()
  })
})
