/** Dados e operações da Tabela (o widget estilo Miro): colunas com tipo e linhas editáveis. */

export type TipoColuna = 'texto' | 'numero' | 'data' | 'status' | 'caixa'

export const TIPOS_COLUNA: Record<TipoColuna, string> = { texto: 'Texto', numero: 'Número', data: 'Data', status: 'Status', caixa: 'Caixa de seleção' }

/** Cores das opções de status (fundos suaves, com letra escura por cima). */
export const CORES_STATUS = ['#d1d5db', '#93c5fd', '#86efac', '#fde68a', '#fca5a5', '#c4b5fd']

export interface OpcaoStatus {
  id: string
  nome: string
  /** posição em CORES_STATUS */
  cor: number
}

export interface Coluna {
  id: string
  nome: string
  tipo: TipoColuna
  /** só no tipo status */
  opcoes?: OpcaoStatus[]
}

export interface Linha {
  id: string
  /** id da coluna -> valor (texto; caixa é "1" ou ""; status é o id da opção) */
  celulas: Record<string, string>
}

export interface Tabela {
  colunas: Coluna[]
  linhas: Linha[]
}

export const MAX_COLUNAS = 12
export const MAX_LINHAS = 500

let contador = 0
/** Id curto e único dentro da tabela (não precisa ser global: as chaves são locais ao widget). */
export const idLocal = () => `${Date.now().toString(36)}${(contador++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

const opcoesPadrao = (): OpcaoStatus[] => [
  { id: 'fazer', nome: 'A fazer', cor: 0 },
  { id: 'andamento', nome: 'Em andamento', cor: 1 },
  { id: 'completo', nome: 'Completo', cor: 2 },
]

export function tabelaPadrao(): Tabela {
  return {
    colunas: [
      { id: 'nome', nome: 'Nome', tipo: 'texto' },
      { id: 'status', nome: 'Status', tipo: 'status', opcoes: opcoesPadrao() },
      { id: 'data', nome: 'Data', tipo: 'data' },
    ],
    linhas: [0, 1, 2].map(() => ({ id: idLocal(), celulas: {} })),
  }
}

export function adicionarLinha(t: Tabela, celulas: Record<string, string> = {}): Tabela {
  return t.linhas.length >= MAX_LINHAS ? t : { ...t, linhas: [...t.linhas, { id: idLocal(), celulas }] }
}

export const removerLinha = (t: Tabela, id: string): Tabela => ({ ...t, linhas: t.linhas.filter((l) => l.id !== id) })

export function definirCelula(t: Tabela, linhaId: string, colunaId: string, valor: string): Tabela {
  return { ...t, linhas: t.linhas.map((l) => (l.id === linhaId ? { ...l, celulas: { ...l.celulas, [colunaId]: valor } } : l)) }
}

export function adicionarColuna(t: Tabela, tipo: TipoColuna = 'texto'): Tabela {
  if (t.colunas.length >= MAX_COLUNAS) return t
  const coluna: Coluna = { id: idLocal(), nome: tipo === 'status' ? 'Status' : `Coluna ${t.colunas.length + 1}`, tipo }
  if (tipo === 'status') coluna.opcoes = opcoesPadrao()
  return { ...t, colunas: [...t.colunas, coluna] }
}

/** Remove a coluna e os valores dela nas linhas. A tabela sempre mantém ao menos uma coluna. */
export function removerColuna(t: Tabela, id: string): Tabela {
  if (t.colunas.length <= 1) return t
  return {
    ...t,
    colunas: t.colunas.filter((c) => c.id !== id),
    linhas: t.linhas.map((l) => {
      const { [id]: _, ...resto } = l.celulas
      return { ...l, celulas: resto }
    }),
  }
}

export function renomearColuna(t: Tabela, id: string, nome: string): Tabela {
  return { ...t, colunas: t.colunas.map((c) => (c.id === id ? { ...c, nome: nome.slice(0, 40) } : c)) }
}

/** O valor de uma célula depois de a coluna mudar de tipo: fica o que ainda faz sentido, o resto esvazia. */
function converterValor(valor: string, de: Coluna, para: TipoColuna): string {
  if (!valor) return ''
  switch (para) {
    case 'texto':
      // Status vira o nome da opção; caixa de seleção não tem texto
      if (de.tipo === 'status') return de.opcoes?.find((o) => o.id === valor)?.nome ?? ''
      return de.tipo === 'caixa' ? '' : valor
    case 'numero':
      return de.tipo !== 'status' && de.tipo !== 'caixa' && valor.trim() !== '' && Number.isFinite(Number(valor)) ? valor : ''
    case 'data':
      return /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : ''
    case 'caixa':
      return de.tipo === 'texto' && /^(1|sim|x)$/i.test(valor.trim()) ? '1' : ''
    default:
      return ''
  }
}

/** Troca o tipo da coluna, convertendo os valores que ainda fazem sentido (o resto fica vazio). */
export function mudarTipoColuna(t: Tabela, id: string, tipo: TipoColuna): Tabela {
  const antiga = t.colunas.find((c) => c.id === id)
  if (!antiga || antiga.tipo === tipo) return t
  const colunas = t.colunas.map((c) => (c.id === id ? { ...c, tipo, opcoes: tipo === 'status' ? (c.opcoes ?? opcoesPadrao()) : undefined } : c))
  return { ...t, colunas, linhas: t.linhas.map((l) => ({ ...l, celulas: { ...l.celulas, [id]: converterValor(l.celulas[id] ?? '', antiga, tipo) } })) }
}
