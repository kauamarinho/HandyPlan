/** Os tipos de widget que existem hoje. Um tipo salvo que não está aqui (widget removido) é descartado ao carregar. */
export const TIPOS_WIDGET = [
  'calendario',
  'programacao',
  'tarefasDiarias',
  'tarefas',
  'atividades',
  'diasAtivos',
  'handy',
  'eventos',
  'texto',
  'imagem',
  'arquivos',
  'topicos',
  'lista',
  'formulario',
  'finResumo',
  'finLancamentos',
  'finCategorias',
  'tabela',
  'kanban',
  'matriz',
  'diagrama',
  'finFluxo',
  'finDia',
  'tarefasSituacao',
  'despesasFixas',
  'timer',
  'contato',
  'codigo',
  'markdown',
] as const

export type TipoWidget = (typeof TIPOS_WIDGET)[number]

const CONHECIDOS: ReadonlySet<unknown> = new Set(TIPOS_WIDGET)

export const tipoConhecido = (tipo: unknown): tipo is TipoWidget => CONHECIDOS.has(tipo)

interface GuiaComWidgets {
  widgets: { id: string; tipo: unknown }[]
  conexoes?: { de: string; para: string }[]
}

/**
 * Tira de cada guia os widgets de tipo que não existe mais (ex.: um widget removido do app), e as setas
 * que saíam deles ou chegavam neles. Guia sem nada desconhecido volta igual (mesma referência).
 */
export function semWidgetsDesconhecidos<G extends GuiaComWidgets>(guias: readonly G[]): G[] {
  return guias.map((g) => {
    if (g.widgets.every((w) => tipoConhecido(w.tipo))) return g
    const widgets = g.widgets.filter((w) => tipoConhecido(w.tipo))
    const ids = new Set(widgets.map((w) => w.id))
    const conexoes = g.conexoes?.filter((c) => ids.has(c.de) && ids.has(c.para))
    return { ...g, widgets, ...(g.conexoes ? { conexoes } : {}) }
  })
}
