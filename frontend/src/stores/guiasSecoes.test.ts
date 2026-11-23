import { beforeEach, describe, expect, it } from 'vitest'
import { useGuiasStore } from './guiasStore'

const nomes = () => useGuiasStore.getState().guias.map((g) => `${g.nome}${g.livre ? '*' : ''}`)

describe('mover guia entre as seções Guias e Modo livre', () => {
  beforeEach(() => {
    useGuiasStore.setState(useGuiasStore.getInitialState(), true)
  })

  it('leva uma guia para o Modo livre, antes de outra ou no fim', () => {
    const { guias, criarAreaLivre, moverParaSecao } = useGuiasStore.getState()
    criarAreaLivre()
    const [a, b] = guias
    const area = useGuiasStore.getState().guias.find((g) => g.livre)
    expect(area).toBeDefined()
    moverParaSecao(a.id, true, area?.id)
    expect(nomes().filter((n) => n.endsWith('*'))).toEqual([`${a.nome}*`, 'Área livre 1*'])
    moverParaSecao(b.id, true)
    expect(nomes().at(-1)).toBe(`${b.nome}*`)
    const movida = useGuiasStore.getState().guias.find((g) => g.id === a.id)
    expect(movida).toMatchObject({ livre: true, convertida: true })
  })

  it('traz uma guia de volta para as Guias; uma área livre vira guia comum', () => {
    const { criarAreaLivre, moverParaSecao } = useGuiasStore.getState()
    criarAreaLivre()
    const area = useGuiasStore.getState().guias.find((g) => g.livre)
    if (!area) throw new Error('sem área livre')
    moverParaSecao(area.id, false)
    const g = useGuiasStore.getState().guias.find((x) => x.id === area.id)
    expect(g?.livre).toBeUndefined()
    expect(g?.convertida).toBeUndefined()
  })

  it('soltar na mesma seção, ou uma guia que não existe, não muda nada', () => {
    const { guias, moverParaSecao } = useGuiasStore.getState()
    const antes = nomes()
    moverParaSecao(guias[0].id, false)
    moverParaSecao('inexistente', true)
    expect(nomes()).toEqual(antes)
  })

  it('mantém a guia ativa', () => {
    const { guias, definirAtiva, moverParaSecao } = useGuiasStore.getState()
    definirAtiva(guias[1].id)
    moverParaSecao(guias[1].id, true)
    expect(useGuiasStore.getState().ativa).toBe(guias[1].id)
  })
})
