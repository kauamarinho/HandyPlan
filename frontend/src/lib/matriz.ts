/** Dados e operações do widget Matriz: uma grade de linhas por colunas (como a matriz de Eisenhower) com itens nas células. */

export interface Eixo {
  id: string
  nome: string
}

export interface ItemMatriz {
  id: string
  texto: string
  linha: string
  coluna: string
}

export interface Matriz {
  colunas: Eixo[]
  linhas: Eixo[]
  itens: ItemMatriz[]
}

export const MIN_EIXO = 2
export const MAX_EIXO = 4
export const MAX_ITENS = 300

let contador = 0
export const idLocal = () => `${Date.now().toString(36)}${(contador++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

/** A matriz de Eisenhower: o que é urgente e/ou importante. */
export const matrizPadrao = (): Matriz => ({
  colunas: [
    { id: 'urgente', nome: 'Urgente' },
    { id: 'naoUrgente', nome: 'Não urgente' },
  ],
  linhas: [
    { id: 'importante', nome: 'Importante' },
    { id: 'naoImportante', nome: 'Não importante' },
  ],
  itens: [],
})

export function adicionarItem(m: Matriz, linhaId: string, colunaId: string, texto = ''): Matriz {
  if (m.itens.length >= MAX_ITENS || !m.linhas.some((l) => l.id === linhaId) || !m.colunas.some((c) => c.id === colunaId)) return m
  return { ...m, itens: [...m.itens, { id: idLocal(), texto, linha: linhaId, coluna: colunaId }] }
}

export const removerItem = (m: Matriz, id: string): Matriz => ({ ...m, itens: m.itens.filter((i) => i.id !== id) })

export const editarItem = (m: Matriz, id: string, texto: string): Matriz => ({
  ...m,
  itens: m.itens.map((i) => (i.id === id ? { ...i, texto: texto.slice(0, 200) } : i)),
})

/** Move o item para outra célula (o que soltar um item faz). */
export function moverItem(m: Matriz, id: string, linhaId: string, colunaId: string): Matriz {
  if (!m.linhas.some((l) => l.id === linhaId) || !m.colunas.some((c) => c.id === colunaId)) return m
  return { ...m, itens: m.itens.map((i) => (i.id === id ? { ...i, linha: linhaId, coluna: colunaId } : i)) }
}

type Tipo = 'linha' | 'coluna'
const lista = (m: Matriz, tipo: Tipo) => (tipo === 'linha' ? m.linhas : m.colunas)
const comLista = (m: Matriz, tipo: Tipo, novo: Eixo[]): Matriz => (tipo === 'linha' ? { ...m, linhas: novo } : { ...m, colunas: novo })

export function adicionarEixo(m: Matriz, tipo: Tipo): Matriz {
  const atual = lista(m, tipo)
  if (atual.length >= MAX_EIXO) return m
  return comLista(m, tipo, [...atual, { id: idLocal(), nome: `${tipo === 'linha' ? 'Linha' : 'Coluna'} ${atual.length + 1}` }])
}

export const renomearEixo = (m: Matriz, tipo: Tipo, id: string, nome: string): Matriz =>
  comLista(m, tipo, lista(m, tipo).map((e) => (e.id === id ? { ...e, nome: nome.slice(0, 40) } : e)))

/** Remove uma linha ou coluna; os itens dela vão para a primeira que sobra. A matriz mantém ao menos MIN_EIXO de cada. */
export function removerEixo(m: Matriz, tipo: Tipo, id: string): Matriz {
  const atual = lista(m, tipo)
  if (atual.length <= MIN_EIXO) return m
  const restantes = atual.filter((e) => e.id !== id)
  const sem = comLista(m, tipo, restantes)
  return { ...sem, itens: sem.itens.map((i) => (i[tipo] === id ? { ...i, [tipo]: restantes[0].id } : i)) }
}

export const itensDa = (m: Matriz, linhaId: string, colunaId: string): ItemMatriz[] => m.itens.filter((i) => i.linha === linhaId && i.coluna === colunaId)
