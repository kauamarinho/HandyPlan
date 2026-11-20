/** Dados e operações do widget Matriz: uma grade de linhas por colunas (como a matriz de Eisenhower) com itens nas células. */

export interface Eixo {
  id: string
  nome: string
}

export const CORES_ETIQUETA = ['vermelho', 'laranja', 'amarelo', 'verde', 'azul', 'roxo', 'rosa', 'cinza'] as const
export type CorEtiqueta = (typeof CORES_ETIQUETA)[number]

export interface Etiqueta {
  cor: CorEtiqueta
  nome: string
}

export interface ItemChecklist {
  id: string
  texto: string
  feito: boolean
}

export interface ItemMatriz {
  id: string
  texto: string
  linha: string
  coluna: string
  etiquetas: Etiqueta[]
  prazo: string | null
  concluido: boolean
  checklist: ItemChecklist[]
  descricao: string
}

export type SituacaoPrazo = 'vencido' | 'breve' | 'ok'

export interface Matriz {
  colunas: Eixo[]
  linhas: Eixo[]
  itens: ItemMatriz[]
}

export const MIN_EIXO = 2
export const MAX_EIXO = 4
export const MAX_ITENS = 300
export const MAX_TEXTO = 200
export const MAX_DESCRICAO = 2000
export const MAX_CHECKLIST = 20
export const MAX_ETIQUETAS = 6
export const MAX_NOME_ETIQUETA = 20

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

const itemVazio = (): Omit<ItemMatriz, 'id' | 'texto' | 'linha' | 'coluna'> => ({ etiquetas: [], prazo: null, concluido: false, checklist: [], descricao: '' })

export function adicionarItem(m: Matriz, linhaId: string, colunaId: string, texto = ''): Matriz {
  if (m.itens.length >= MAX_ITENS || !m.linhas.some((l) => l.id === linhaId) || !m.colunas.some((c) => c.id === colunaId)) return m
  return { ...m, itens: [...m.itens, { ...itemVazio(), id: idLocal(), texto: texto.slice(0, MAX_TEXTO), linha: linhaId, coluna: colunaId }] }
}

export const removerItem = (m: Matriz, id: string): Matriz => ({ ...m, itens: m.itens.filter((i) => i.id !== id) })

export const editarItem = (m: Matriz, id: string, texto: string): Matriz => ({
  ...m,
  itens: m.itens.map((i) => (i.id === id ? { ...i, texto: texto.slice(0, MAX_TEXTO) } : i)),
})

const atualizarItem = (m: Matriz, id: string, mudar: (i: ItemMatriz) => ItemMatriz): Matriz => ({ ...m, itens: m.itens.map((i) => (i.id === id ? mudar(i) : i)) })

const ehDataISO = (v: string) => {
  const [a, mes, d] = v.split('-').map(Number)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const data = new Date(a, mes - 1, d)
  return data.getFullYear() === a && data.getMonth() === mes - 1 && data.getDate() === d
}

export const definirPrazo = (m: Matriz, id: string, prazo: string | null): Matriz =>
  atualizarItem(m, id, (i) => ({ ...i, prazo: prazo !== null && ehDataISO(prazo) ? prazo : null }))

export const alternarConcluido = (m: Matriz, id: string): Matriz => atualizarItem(m, id, (i) => ({ ...i, concluido: !i.concluido }))

export const definirDescricao = (m: Matriz, id: string, descricao: string): Matriz => atualizarItem(m, id, (i) => ({ ...i, descricao: descricao.slice(0, MAX_DESCRICAO) }))

export const alternarEtiqueta = (m: Matriz, id: string, cor: CorEtiqueta): Matriz =>
  atualizarItem(m, id, (i) => {
    if (i.etiquetas.some((e) => e.cor === cor)) return { ...i, etiquetas: i.etiquetas.filter((e) => e.cor !== cor) }
    if (i.etiquetas.length >= MAX_ETIQUETAS) return i
    return { ...i, etiquetas: [...i.etiquetas, { cor, nome: '' }] }
  })

export const nomearEtiqueta = (m: Matriz, id: string, cor: CorEtiqueta, nome: string): Matriz =>
  atualizarItem(m, id, (i) => ({ ...i, etiquetas: i.etiquetas.map((e) => (e.cor === cor ? { ...e, nome: nome.slice(0, MAX_NOME_ETIQUETA) } : e)) }))

export const adicionarItemChecklist = (m: Matriz, id: string, texto: string): Matriz =>
  atualizarItem(m, id, (i) => {
    const limpo = texto.trim().slice(0, MAX_TEXTO)
    if (!limpo || i.checklist.length >= MAX_CHECKLIST) return i
    return { ...i, checklist: [...i.checklist, { id: idLocal(), texto: limpo, feito: false }] }
  })

const mudarChecklist = (m: Matriz, id: string, passoId: string, mudar: (p: ItemChecklist) => ItemChecklist): Matriz =>
  atualizarItem(m, id, (i) => ({ ...i, checklist: i.checklist.map((p) => (p.id === passoId ? mudar(p) : p)) }))

export const alternarItemChecklist = (m: Matriz, id: string, passoId: string): Matriz => mudarChecklist(m, id, passoId, (p) => ({ ...p, feito: !p.feito }))

export const editarItemChecklist = (m: Matriz, id: string, passoId: string, texto: string): Matriz =>
  mudarChecklist(m, id, passoId, (p) => ({ ...p, texto: texto.slice(0, MAX_TEXTO) }))

export const removerItemChecklist = (m: Matriz, id: string, passoId: string): Matriz =>
  atualizarItem(m, id, (i) => ({ ...i, checklist: i.checklist.filter((p) => p.id !== passoId) }))

export const progressoChecklist = (i: ItemMatriz): { feitos: number; total: number } => ({ feitos: i.checklist.filter((p) => p.feito).length, total: i.checklist.length })

export function situacaoDoPrazo(prazo: string, hoje: Date = new Date()): SituacaoPrazo {
  const [a, mes, d] = prazo.split('-').map(Number)
  const dias = Math.round((Date.UTC(a, mes - 1, d) - Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / 86400000)
  if (dias < 0) return 'vencido'
  return dias <= 1 ? 'breve' : 'ok'
}

const cortar = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

export function normalizarItem(bruto: unknown): ItemMatriz | null {
  if (typeof bruto !== 'object' || bruto === null) return null
  const r = bruto as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.linha !== 'string' || typeof r.coluna !== 'string') return null
  const vistas = new Set<string>()
  const etiquetas = (Array.isArray(r.etiquetas) ? r.etiquetas : []).flatMap((e: unknown): Etiqueta[] => {
    const cru = typeof e === 'object' && e !== null ? (e as Record<string, unknown>) : {}
    const cor = CORES_ETIQUETA.find((c) => c === cru.cor)
    if (!cor || vistas.has(cor)) return []
    vistas.add(cor)
    return [{ cor, nome: cortar(cru.nome, MAX_NOME_ETIQUETA) }]
  })
  const checklist = (Array.isArray(r.checklist) ? r.checklist : []).flatMap((p: unknown): ItemChecklist[] => {
    const cru = typeof p === 'object' && p !== null ? (p as Record<string, unknown>) : {}
    return typeof cru.id === 'string' ? [{ id: cru.id, texto: cortar(cru.texto, MAX_TEXTO), feito: cru.feito === true }] : []
  })
  return {
    id: r.id,
    texto: cortar(r.texto, MAX_TEXTO),
    linha: r.linha,
    coluna: r.coluna,
    etiquetas: etiquetas.slice(0, MAX_ETIQUETAS),
    prazo: typeof r.prazo === 'string' && ehDataISO(r.prazo) ? r.prazo : null,
    concluido: r.concluido === true,
    checklist: checklist.slice(0, MAX_CHECKLIST),
    descricao: cortar(r.descricao, MAX_DESCRICAO),
  }
}

export function normalizarMatriz(bruta: unknown): Matriz | null {
  if (typeof bruta !== 'object' || bruta === null) return null
  const r = bruta as Record<string, unknown>
  if (!Array.isArray(r.colunas) || !Array.isArray(r.linhas)) return null
  return { colunas: r.colunas as Eixo[], linhas: r.linhas as Eixo[], itens: (Array.isArray(r.itens) ? r.itens : []).flatMap((i) => normalizarItem(i) ?? []) }
}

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
