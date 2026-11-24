import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAgentesStore } from '../stores/agentesStore'
import { Agentes } from './Agentes'
import { ICONES_DE_AGENTE } from './agentes.config'
import { WIDGETS } from './registro'

const lista = () => useAgentesStore.getState().porWidget.w ?? []

describe('widget Assistente de IA, em lista', () => {
  beforeEach(() => useAgentesStore.setState({ porWidget: {}, modos: { w: 'lista' } }))

  it('é um widget só, na categoria Programação, do tamanho do Contato', () => {
    expect(WIDGETS.agentes.titulo).toBe('Assistente de IA')
    expect(WIDGETS.agentes.categoria).toBe('programacao')
    expect([WIDGETS.agentes.w, WIDGETS.agentes.h]).toEqual([WIDGETS.contato.w, WIDGETS.contato.h])
    expect(Object.keys(WIDGETS).filter((t) => t.startsWith('agente-'))).toHaveLength(0)
  })

  it('o + cria um agente vazio e abre a edição; salvar guarda ícone, nome e descrição livres', () => {
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Adicionar assistente' })[0])
    expect(lista()).toHaveLength(1)
    expect(lista()[0]).toMatchObject({ nome: '', descricao: '', icone: '' })
    const janela = screen.getByRole('dialog', { name: 'Novo assistente' })
    // a grade traz o padrão mais os ícones da config
    expect(within(janela).getAllByRole('radio')).toHaveLength(ICONES_DE_AGENTE.length + 1)
    fireEvent.click(within(janela).getByRole('radio', { name: ICONES_DE_AGENTE[2].rotulo }))
    fireEvent.change(within(janela).getByPlaceholderText('Nome do assistente'), { target: { value: 'Meu revisor' } })
    fireEvent.change(within(janela).getByPlaceholderText('O que esse assistente faz'), { target: { value: 'Lê o diff.\n\nE avisa.' } })
    fireEvent.click(within(janela).getByRole('button', { name: 'Salvar' }))
    expect(lista()[0]).toEqual({ id: expect.any(String), icone: ICONES_DE_AGENTE[2].caminho, nome: 'Meu revisor', descricao: 'Lê o diff.\n\nE avisa.' })
    expect(screen.getByText('Meu revisor')).toBeInTheDocument()
  })

  it('cancelar a edição de um agente recém-criado o descarta', () => {
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Adicionar assistente' })[0])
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

describe('widget Assistente de IA, um por cartão', () => {
  const um = () => useAgentesStore.getState().porWidget['w:um'] ?? []
  beforeEach(() => useAgentesStore.setState({ porWidget: {}, modos: {} }))

  it('começa em cartão individual e oferece criar o assistente', () => {
    render(<Agentes widgetId="w" />)
    expect(screen.getByText('Assistente de IA')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Criar assistente' })[0])
    const janela = screen.getByRole('dialog', { name: 'Novo assistente' })
    fireEvent.change(within(janela).getByPlaceholderText('Nome do assistente'), { target: { value: 'Revisor' } })
    fireEvent.change(within(janela).getByPlaceholderText('O que esse assistente faz'), { target: { value: 'Lê o diff.' } })
    fireEvent.click(within(janela).getByRole('button', { name: 'Salvar' }))
    expect(um()).toHaveLength(1)
    expect(screen.getByText('Revisor')).toBeInTheDocument()
    expect(screen.getByText('Lê o diff.')).toBeInTheDocument()
  })

  it('cancelar a criação não deixa assistente vazio', () => {
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Criar assistente' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(um()).toHaveLength(0)
  })

  it('a seta recolhe e abre a descrição, como no Contato', () => {
    const id = useAgentesStore.getState().adicionar('w:um')
    useAgentesStore.getState().editar('w:um', id, { nome: 'Ana', descricao: 'Revisa o código.' })
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getByRole('button', { name: 'Recolher Ana' }))
    expect(screen.queryByText('Revisa o código.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ver a descrição de Ana' }))
    expect(screen.getByText('Revisa o código.')).toBeInTheDocument()
  })

  it('o ícone do topo troca para a lista, e cada forma guarda os próprios assistentes', () => {
    const id = useAgentesStore.getState().adicionar('w:um')
    useAgentesStore.getState().editar('w:um', id, { nome: 'Ana' })
    render(<Agentes widgetId="w" />)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar como lista de assistentes' }))
    expect(screen.getByText('Assistentes de IA')).toBeInTheDocument()
    expect(screen.queryByText('Ana')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar um assistente só' }))
    expect(screen.getByText('Ana')).toBeInTheDocument()
  })

  it('um widget que já tinha assistentes continua em lista', () => {
    useAgentesStore.getState().adicionar('w')
    render(<Agentes widgetId="w" />)
    expect(screen.getByText('Assistentes de IA')).toBeInTheDocument()
  })
})
