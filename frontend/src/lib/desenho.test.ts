import { beforeEach, describe, expect, it } from 'vitest'
import { useDesenhoStore } from '../stores/desenhoStore'
import {
  aceitaTextoDentro,
  agrupar,
  areaDoTexto,
  quebrarTexto,
  caixaDosPontos,
  caixaVisivel,
  comPontos,
  desagrupar,
  dentroDaCaixa,
  duplicar,
  ESTILO_PADRAO,
  esticar,
  girar,
  idsDoGrupo,
  mover,
  novoId,
  paraFrente,
  paraTras,
  redimensionarUm,
  type Elemento,
} from './desenho'

const el = (o: Partial<Elemento> = {}): Elemento => ({ ...ESTILO_PADRAO, id: novoId(), tipo: 'retangulo', x: 0, y: 0, w: 100, h: 50, angulo: 0, ...o })

describe('geometria do desenho', () => {
  it('move formas e linhas', () => {
    expect(mover(el(), 10, 5)).toMatchObject({ x: 10, y: 5 })
    const linha = comPontos(el({ tipo: 'linha' }), [[0, 0], [10, 20]])
    const m = mover(linha, 5, 5)
    expect(m.pontos).toEqual([[5, 5], [15, 25]])
    expect(m).toMatchObject({ x: 5, y: 5, w: 10, h: 20 })
  })

  it('a caixa visível considera o giro', () => {
    const girado = girar(el({ w: 100, h: 0 + 1 }), [50, 0.5], Math.PI / 2)
    const c = caixaVisivel(girado)
    expect(Math.round(c.h)).toBe(100)
  })

  it('redimensiona uma forma por uma alça, deixando o lado oposto parado', () => {
    const r = redimensionarUm(el(), [1, 1], [200, 100])
    expect(r).toMatchObject({ x: 0, y: 0, w: 200, h: 100 })
    const e = redimensionarUm(el(), [-1, -1], [-20, -10])
    expect(e).toMatchObject({ x: -20, y: -10, w: 120, h: 60 })
  })

  it('redimensiona uma forma girada no sistema dela', () => {
    const g = el({ angulo: Math.PI / 2 })
    // com 90°, a alça direita-de-baixo fica à esquerda-de-baixo na tela; arrastar para longe aumenta o tamanho
    const r = redimensionarUm(g, [1, 1], [-100, 100])
    expect(r.w).toBeGreaterThan(g.w)
  })

  it('estica um grupo de elementos', () => {
    const a = el({ x: 0, y: 0, w: 50, h: 50 })
    const b = el({ x: 50, y: 0, w: 50, h: 50 })
    const [a2, b2] = [a, b].map((e) => esticar(e, { x: 0, y: 0, w: 100, h: 50 }, { x: 0, y: 0, w: 200, h: 100 }))
    expect(a2).toMatchObject({ x: 0, w: 100, h: 100 })
    expect(b2).toMatchObject({ x: 100, w: 100 })
  })

  it('seleção por retângulo pega o que toca', () => {
    const a = el({ x: 0, y: 0 })
    const b = el({ x: 500, y: 500 })
    expect(dentroDaCaixa([a, b], { x: 90, y: 40, w: 30, h: 30 })).toEqual([a])
  })

  it('agrupa, desagrupa e seleciona o grupo todo', () => {
    const [a, b, c] = [el(), el(), el()]
    const g = agrupar([a, b, c], new Set([a.id, b.id]))
    expect(idsDoGrupo(g, a.id).sort()).toEqual([a.id, b.id].sort())
    expect(idsDoGrupo(g, c.id)).toEqual([c.id])
    const d = desagrupar(g, new Set([a.id, b.id]))
    expect(idsDoGrupo(d, a.id)).toEqual([a.id])
  })

  it('ordem: para frente e para trás', () => {
    const [a, b, c] = [el(), el(), el()]
    expect(paraFrente([a, b, c], new Set([a.id])).map((e) => e.id)).toEqual([b.id, c.id, a.id])
    expect(paraTras([a, b, c], new Set([c.id])).map((e) => e.id)).toEqual([c.id, a.id, b.id])
  })

  it('duplicar cria ids novos, desloca e mantém grupos separados do original', () => {
    const [a, b] = [el(), el()]
    const g = agrupar([a, b], new Set([a.id, b.id]))
    const { todos, novos } = duplicar(g, new Set([a.id, b.id]))
    expect(todos).toHaveLength(4)
    expect(novos.every((n) => n.x === 24)).toBe(true)
    expect(novos[0].grupo).toBeDefined()
    expect(novos[0].grupo).not.toBe(g[0].grupo)
    expect(novos[0].grupo).toBe(novos[1].grupo)
  })

  it('caixa dos pontos', () => {
    expect(caixaDosPontos([[5, 5], [1, 9], [3, 2]])).toEqual({ x: 1, y: 2, w: 4, h: 7 })
  })
})

describe('desfazer e refazer', () => {
  beforeEach(() => useDesenhoStore.setState({ porGuia: {} }))

  it('cada confirmação é um passo; desfazer e refazer andam por eles', () => {
    const { confirmar, desfazer, refazer } = useDesenhoStore.getState()
    const a = el()
    const b = el()
    confirmar('g', [a])
    confirmar('g', [a, b])
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(2)
    desfazer('g')
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(1)
    desfazer('g')
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(0)
    refazer('g')
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(1)
    confirmar('g', [])
    refazer('g')
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(0)
  })

  it('limpar pode ser desfeito', () => {
    const { confirmar, limpar, desfazer } = useDesenhoStore.getState()
    confirmar('g', [el()])
    limpar('g')
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(0)
    desfazer('g')
    expect(useDesenhoStore.getState().porGuia.g).toHaveLength(1)
  })
})

describe('texto dentro das formas', () => {
  it('só retângulo, losango e elipse aceitam texto', () => {
    expect(['retangulo', 'losango', 'elipse'].every((tipo) => aceitaTextoDentro({ tipo: tipo as Elemento['tipo'] }))).toBe(true)
    expect(['seta', 'linha', 'lapis', 'texto', 'imagem'].some((tipo) => aceitaTextoDentro({ tipo: tipo as Elemento['tipo'] }))).toBe(false)
  })

  it('a área útil é menor no losango e na elipse do que no retângulo', () => {
    const r = areaDoTexto({ tipo: 'retangulo', w: 200, h: 100 })
    expect(areaDoTexto({ tipo: 'elipse', w: 200, h: 100 }).w).toBeLessThan(r.w)
    expect(areaDoTexto({ tipo: 'losango', w: 200, h: 100 }).w).toBeLessThan(areaDoTexto({ tipo: 'elipse', w: 200, h: 100 }).w)
  })

  it('quebra por palavra, respeita Enter e parte palavras maiores que a linha', () => {
    expect(quebrarTexto('um dois tres', 6 * 10 * 0.58, 10)).toEqual(['um', 'dois', 'tres'])
    expect(quebrarTexto('a\nb', 500, 10)).toEqual(['a', 'b'])
    expect(quebrarTexto('abcdefgh', 4 * 10 * 0.58, 10)).toEqual(['abcd', 'efgh'])
    expect(quebrarTexto('', 100, 10)).toEqual([''])
  })
})
