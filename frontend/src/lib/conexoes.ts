import type { Geometria, TipoWidget, WidgetPos } from '../stores/guiasStore'

/** Lado de um widget onde uma seta começa ou termina. */
export type Lado = 'cima' | 'direita' | 'baixo' | 'esquerda'

export interface Ponto {
  x: number
  y: number
}

const VETOR: Record<Lado, Ponto> = { cima: { x: 0, y: -1 }, direita: { x: 1, y: 0 }, baixo: { x: 0, y: 1 }, esquerda: { x: -1, y: 0 } }

/** O meio de um lado do widget, em pixels do quadro (largura e altura de uma "tela" em px). */
export function pontoDoLado(g: Geometria, lado: Lado, larguraTela: number, alturaTela: number): Ponto {
  const x = g.x * larguraTela
  const y = g.y * alturaTela
  const w = g.w * larguraTela
  const h = g.h * alturaTela
  if (lado === 'cima') return { x: x + w / 2, y }
  if (lado === 'baixo') return { x: x + w / 2, y: y + h }
  if (lado === 'esquerda') return { x, y: y + h / 2 }
  return { x: x + w, y: y + h / 2 }
}

export interface Seta {
  /** Caminho SVG (curva de Bézier) */
  d: string
  inicio: Ponto
  fim: Ponto
  /** Ponto do meio da curva, onde fica o botão de apagar */
  meio: Ponto
  /** Direção em que a ponta aponta (vetor unitário) */
  direcao: Ponto
}

/** A curva que sai de {@code inicio} (para fora do {@code ladoInicio}) e chega a {@code fim} (vindo de fora do {@code ladoFim}). */
export function curva(inicio: Ponto, ladoInicio: Lado, fim: Ponto, ladoFim: Lado | null): Seta {
  const dist = Math.hypot(fim.x - inicio.x, fim.y - inicio.y)
  const k = Math.max(40, dist * 0.4)
  const v0 = VETOR[ladoInicio]
  // Sem lado de chegada (seta solta no ar): chega na direção do movimento
  const v1 = ladoFim ? VETOR[ladoFim] : { x: -Math.sign(fim.x - inicio.x || 1) * Math.abs(v0.x), y: -Math.sign(fim.y - inicio.y || 1) * Math.abs(v0.y) }
  const c1 = { x: inicio.x + v0.x * k, y: inicio.y + v0.y * k }
  const c2 = { x: fim.x + v1.x * k, y: fim.y + v1.y * k }
  const meio = {
    x: 0.125 * inicio.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * fim.x,
    y: 0.125 * inicio.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * fim.y,
  }
  const tx = fim.x - c2.x
  const ty = fim.y - c2.y
  const norma = Math.hypot(tx, ty) || 1
  return {
    d: `M ${inicio.x} ${inicio.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${fim.x} ${fim.y}`,
    inicio,
    fim,
    meio,
    direcao: { x: tx / norma, y: ty / norma },
  }
}

/** Os lados que ligam dois widgets pelo caminho mais curto: lado a lado ou um sobre o outro. */
export function ladosEntre(de: Geometria, para: Geometria, larguraTela: number, alturaTela: number): [Lado, Lado] {
  const dx = (para.x + para.w / 2 - (de.x + de.w / 2)) * larguraTela
  const dy = (para.y + para.h / 2 - (de.y + de.h / 2)) * alturaTela
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? ['direita', 'esquerda'] : ['esquerda', 'direita']
  return dy >= 0 ? ['baixo', 'cima'] : ['cima', 'baixo']
}

const OPOSTO: Record<Lado, Lado> = { cima: 'baixo', baixo: 'cima', direita: 'esquerda', esquerda: 'direita' }
export const ladoOposto = (l: Lado): Lado => OPOSTO[l]

/** O lado do widget mais perto de um ponto (em pixels do quadro): onde a seta chega quando solta sobre ele. */
export function ladoMaisPerto(g: Geometria, ponto: Ponto, larguraTela: number, alturaTela: number): Lado {
  const lados: Lado[] = ['cima', 'direita', 'baixo', 'esquerda']
  let melhor: Lado = 'esquerda'
  let menor = Number.POSITIVE_INFINITY
  for (const l of lados) {
    const p = pontoDoLado(g, l, larguraTela, alturaTela)
    const d = Math.hypot(p.x - ponto.x, p.y - ponto.y)
    if (d < menor) {
      menor = d
      melhor = l
    }
  }
  return melhor
}

/** A seta entre dois widgets. Com {@code lados} (o losango usado e o lado de chegada) ela sai e chega neles; sem, escolhe o caminho mais curto. */
export function setaEntre(de: Geometria, para: Geometria, larguraTela: number, alturaTela: number, lados?: [Lado, Lado]): Seta {
  const [a, b] = lados ?? ladosEntre(de, para, larguraTela, alturaTela)
  return curva(pontoDoLado(de, a, larguraTela, alturaTela), a, pontoDoLado(para, b, larguraTela, alturaTela), b)
}

/** O widget que está sob o ponto (em telas); o de cima da pilha ganha. {@code ignorar} é o de onde a seta sai. */
export function widgetEm(widgets: WidgetPos[], x: number, y: number, ignorar: string): WidgetPos | null {
  for (let i = widgets.length - 1; i >= 0; i--) {
    const w = widgets[i]
    if (w.id !== ignorar && x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) return w
  }
  return null
}

const PADRAO: TipoWidget[] = ['texto', 'tabela', 'kanban', 'matriz', 'lista', 'tarefasDiarias']

const SUGESTOES: Partial<Record<TipoWidget, TipoWidget[]>> = {
  calendario: ['tarefasDiarias', 'eventos', 'timer', 'tabela', 'texto'],
  programacao: ['tarefasDiarias', 'eventos', 'timer', 'tabela', 'texto'],
  tarefasDiarias: ['calendario', 'tarefasSituacao', 'atividades', 'texto', 'tabela'],
  tarefas: ['calendario', 'tarefasSituacao', 'atividades', 'texto', 'tabela'],
  eventos: ['calendario', 'tarefasDiarias', 'timer', 'texto'],
  finResumo: ['finCategorias', 'finFluxo', 'finLancamentos', 'despesasFixas', 'texto'],
  finLancamentos: ['finResumo', 'finCategorias', 'finDia', 'despesasFixas', 'tabela'],
  finCategorias: ['finFluxo', 'finDia', 'finLancamentos', 'texto'],
  finFluxo: ['finCategorias', 'finResumo', 'finDia', 'texto'],
  finDia: ['finCategorias', 'finFluxo', 'finLancamentos', 'texto'],
  despesasFixas: ['finResumo', 'finLancamentos', 'finFluxo', 'texto'],
  atividades: ['diasAtivos', 'tarefasSituacao', 'tarefasDiarias', 'texto'],
  diasAtivos: ['atividades', 'tarefasSituacao', 'tarefasDiarias', 'texto'],
  tarefasSituacao: ['atividades', 'diasAtivos', 'tarefasDiarias', 'texto'],
  texto: ['lista', 'tabela', 'kanban', 'diagrama', 'tarefasDiarias'],
  tabela: ['kanban', 'matriz', 'texto', 'lista', 'tarefasDiarias'],
  kanban: ['tabela', 'matriz', 'texto', 'lista', 'tarefasDiarias'],
  matriz: ['kanban', 'tabela', 'texto', 'lista', 'tarefasDiarias'],
  lista: ['texto', 'tabela', 'tarefasDiarias', 'calendario'],
  topicos: ['texto', 'tabela', 'lista', 'tarefasDiarias'],
  codigo: ['diagrama', 'texto', 'topicos', 'lista', 'tabela'],
  diagrama: ['texto', 'kanban', 'tabela', 'codigo', 'topicos'],
  formulario: ['tabela', 'texto', 'lista'],
}

/** Widgets que fazem sentido criar a partir de um widget (a "seta para o novo"), do mais ao menos provável. */
export function sugestoesPara(tipo: TipoWidget, disponiveis: readonly TipoWidget[]): TipoWidget[] {
  return (SUGESTOES[tipo] ?? PADRAO).filter((t) => t !== tipo && disponiveis.includes(t)).slice(0, 6)
}
