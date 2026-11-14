/** Dados e operações do widget Kanban: colunas com cartões que se movem de uma para outra. */

export interface ColunaKanban {
  id: string
  nome: string
  /** posição em CORES_KANBAN */
  cor: number
}

export interface Cartao {
  id: string
  texto: string
  coluna: string
}

export interface Quadro {
  colunas: ColunaKanban[]
  /** Na ordem em que aparecem dentro da coluna */
  cartoes: Cartao[]
}

/** Fundos suaves dos títulos das colunas (letra escura por cima). */
export const CORES_KANBAN = ['#d1d5db', '#93c5fd', '#86efac', '#fde68a', '#fca5a5', '#c4b5fd']

export const MAX_COLUNAS = 8
export const MAX_CARTOES = 500

let contador = 0
/** Id curto e único dentro do quadro. */
export const idLocal = () => `${Date.now().toString(36)}${(contador++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

export const quadroPadrao = (): Quadro => ({
  colunas: [
    { id: 'fazer', nome: 'A fazer', cor: 0 },
    { id: 'andamento', nome: 'Em andamento', cor: 1 },
    { id: 'completo', nome: 'Completo', cor: 2 },
  ],
  cartoes: [],
})

export function adicionarCartao(q: Quadro, colunaId: string, texto = ''): Quadro {
  if (q.cartoes.length >= MAX_CARTOES || !q.colunas.some((c) => c.id === colunaId)) return q
  return { ...q, cartoes: [...q.cartoes, { id: idLocal(), texto, coluna: colunaId }] }
}

export const removerCartao = (q: Quadro, id: string): Quadro => ({ ...q, cartoes: q.cartoes.filter((c) => c.id !== id) })

export const editarCartao = (q: Quadro, id: string, texto: string): Quadro => ({
  ...q,
  cartoes: q.cartoes.map((c) => (c.id === id ? { ...c, texto: texto.slice(0, 300) } : c)),
})

/**
 * Move o cartão para uma coluna, antes de outro cartão ({@code antesDe}) ou, sem ele, para o fim.
 * É o que soltar um cartão faz no Kanban.
 */
export function moverCartao(q: Quadro, id: string, colunaId: string, antesDe: string | null = null): Quadro {
  const cartao = q.cartoes.find((c) => c.id === id)
  if (!cartao || !q.colunas.some((c) => c.id === colunaId) || id === antesDe) return q
  const resto = q.cartoes.filter((c) => c.id !== id)
  const movido = { ...cartao, coluna: colunaId }
  const i = antesDe ? resto.findIndex((c) => c.id === antesDe) : -1
  return { ...q, cartoes: i < 0 ? [...resto, movido] : [...resto.slice(0, i), movido, ...resto.slice(i)] }
}

export function adicionarColuna(q: Quadro): Quadro {
  if (q.colunas.length >= MAX_COLUNAS) return q
  return { ...q, colunas: [...q.colunas, { id: idLocal(), nome: `Coluna ${q.colunas.length + 1}`, cor: q.colunas.length % CORES_KANBAN.length }] }
}

export const renomearColuna = (q: Quadro, id: string, nome: string): Quadro => ({
  ...q,
  colunas: q.colunas.map((c) => (c.id === id ? { ...c, nome: nome.slice(0, 40) } : c)),
})

/** Passa para a próxima cor da lista. */
export const trocarCor = (q: Quadro, id: string): Quadro => ({
  ...q,
  colunas: q.colunas.map((c) => (c.id === id ? { ...c, cor: (c.cor + 1) % CORES_KANBAN.length } : c)),
})

/** Remove a coluna; os cartões dela vão para a primeira coluna que sobra. O quadro mantém ao menos uma coluna. */
export function removerColuna(q: Quadro, id: string): Quadro {
  if (q.colunas.length <= 1) return q
  const colunas = q.colunas.filter((c) => c.id !== id)
  return { colunas, cartoes: q.cartoes.map((c) => (c.coluna === id ? { ...c, coluna: colunas[0].id } : c)) }
}

export const cartoesDa = (q: Quadro, colunaId: string): Cartao[] => q.cartoes.filter((c) => c.coluna === colunaId)
