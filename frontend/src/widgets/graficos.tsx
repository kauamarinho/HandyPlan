import { ChartBar, ChartColumn, ChartLine, ChartPie, Radar } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Selecao } from '../components/ui/Selecao'
import { coresDoConjunto, useAparenciaStore } from '../lib/aparencia'

/*
 * Gráficos dos widgets de atividades, em SVG/HTML puro (sem biblioteca): leves, seguem a paleta e o tema.
 * Todos recebem a mesma lista de itens e trazem uma tabela escondida para leitores de tela.
 */

export interface Item {
  chave: string
  rotulo: string
  /** Nome completo, na tabela acessível */
  nome: string
  valor: number
}

export type TipoGrafico = 'colunas' | 'barras' | 'rosca' | 'linha' | 'radar'

export const TIPOS_GRAFICO: { valor: TipoGrafico; rotulo: string; icone: ReactNode }[] = [
  { valor: 'colunas', rotulo: 'Colunas', icone: <ChartColumn /> },
  { valor: 'barras', rotulo: 'Barras', icone: <ChartBar /> },
  { valor: 'rosca', rotulo: 'Rosca', icone: <ChartPie /> },
  { valor: 'linha', rotulo: 'Linha', icone: <ChartLine /> },
  { valor: 'radar', rotulo: 'Radar', icone: <Radar /> },
]

type Widget = 'atividades' | 'diasAtivos'

interface EstadoGraficos {
  tipos: Record<Widget, TipoGrafico>
  definir: (w: Widget, t: TipoGrafico) => void
}

/** Tipo de gráfico escolhido em cada widget (preferência do aparelho). */
export const useGraficosStore = create<EstadoGraficos>()(
  persist(
    (set) => ({
      tipos: { atividades: 'colunas', diasAtivos: 'colunas' },
      definir: (w, t) => set((s) => ({ tipos: { ...s.tipos, [w]: t } })),
    }),
    { name: 'handyplan-graficos', version: 1 },
  ),
)

export function SeletorGrafico({ widget }: { widget: Widget }) {
  const tipo = useGraficosStore((s) => s.tipos[widget])
  return (
    <Selecao
      rotulo="Tipo de gráfico"
      somenteIcone
      valor={tipo}
      onChange={(t) => useGraficosStore.getState().definir(widget, t)}
      opcoes={TIPOS_GRAFICO}
      className="px-2"
    />
  )
}

export function useCores() {
  const conjunto = useAparenciaStore((s) => s.coresWidgets)
  const paleta = useAparenciaStore((s) => s.paleta)
  const cores = coresDoConjunto(conjunto, paleta)
  return (i: number) => cores[i % 12]
}

export function Grafico({ tipo, itens, legenda }: { tipo: TipoGrafico; itens: Item[]; legenda: string }) {
  // O radar precisa de pelo menos três eixos
  const efetivo = tipo === 'radar' && itens.length < 3 ? 'colunas' : tipo
  return (
    <>
      <div aria-hidden className="flex min-h-0 flex-1 flex-col">
        {efetivo === 'colunas' && <Colunas itens={itens} />}
        {efetivo === 'barras' && <Barras itens={itens} />}
        {efetivo === 'rosca' && <Rosca itens={itens} />}
        {efetivo === 'linha' && <Linha itens={itens} />}
        {efetivo === 'radar' && <RadarGrafico itens={itens} />}
      </div>
      <table className="sr-only">
        <caption>{legenda}</caption>
        <tbody>
          {itens.map((b) => (
            <tr key={b.chave}>
              <th scope="row">{b.nome}</th>
              <td>{b.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

const maiorDe = (itens: Item[]) => Math.max(1, ...itens.map((i) => i.valor))

/** Eixo com teto "redondo" e quatro faixas: as marcas vão do teto até zero. */
export function escala(maior: number) {
  const passo = Math.max(1, Math.ceil(maior / 4))
  return { teto: passo * 4, marcas: [4, 3, 2, 1, 0].map((k) => k * passo) }
}

/**
 * Plano cartesiano dos gráficos de colunas e de linha: rótulos do eixo à esquerda, grade fina
 * (a linha do zero é a mais forte) e os nomes das categorias embaixo. As marcas entram como filhos.
 */
export function Plano({ itens, marcas, formatar = String, children }: { itens: Item[]; marcas: number[]; formatar?: (v: number) => string; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 gap-2.5 pt-2">
      <div className="flex shrink-0 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-slate-500">
        {marcas.map((m) => (
          <span key={m} className="flex h-0 items-center justify-end">
            {formatar(m)}
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-0 flex flex-col justify-between">
            {marcas.map((m, i) => (
              <span key={m} className={`h-px ${i === marcas.length - 1 ? 'bg-slate-400' : 'bg-slate-200'}`} />
            ))}
          </div>
          {children}
        </div>
        <div className="flex h-6 gap-2 px-1 pt-1.5">
          {itens.map((b) => (
            <span key={b.chave} className="min-w-0 flex-1 truncate text-center text-[11px] leading-none text-slate-500">
              {b.rotulo}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Colunas({ itens, formatar = String }: { itens: Item[]; formatar?: (v: number) => string }) {
  const cor = useCores()
  const { teto, marcas } = escala(maiorDe(itens))
  return (
    <Plano itens={itens} marcas={marcas} formatar={formatar}>
      <div className="absolute inset-0 flex items-end gap-2 px-1">
        {itens.map((b) => (
          <div key={b.chave} title={`${b.nome}: ${formatar(b.valor)}`} className="flex h-full min-w-0 flex-1 items-end justify-center">
            <div
              className="w-full max-w-7 rounded-t-[4px] transition-[height] duration-500"
              style={{ backgroundColor: cor(0), height: `${(b.valor / teto) * 100}%`, minHeight: b.valor > 0 ? 3 : 0 }}
            />
          </div>
        ))}
      </div>
    </Plano>
  )
}

/** Barras deitadas: nomes à esquerda, todas saindo da mesma linha de base, com o valor na ponta. */
export function Barras({ itens, formatar = String }: { itens: Item[]; formatar?: (v: number) => string }) {
  const cor = useCores()
  const maior = maiorDe(itens)
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center py-1">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5">
        {itens.map((b) => (
          <Fragment key={b.chave}>
            <span className="max-w-28 truncate text-right text-xs text-slate-600">{b.rotulo}</span>
            <div className="flex min-w-0 items-center gap-2 border-l border-slate-400 py-[5px]">
              <div
                className="h-4 rounded-r-[4px] transition-[width] duration-500"
                style={{ width: `${(b.valor / maior) * 82}%`, minWidth: b.valor > 0 ? 3 : 0, backgroundColor: cor(0) }}
              />
              <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-900">{formatar(b.valor)}</span>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  )
}

/** Rosca fina com o total no centro; a legenda traz o valor e a fatia de cada item. */
export function Rosca({ itens, formatar = String }: { itens: Item[]; formatar?: (v: number) => string }) {
  const cor = useCores()
  const total = itens.reduce((a, b) => a + b.valor, 0) || 1
  let acumulado = 0
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center gap-6">
      <div className="relative aspect-square h-full max-h-44 min-h-24 shrink-0">
        <svg aria-hidden="true" viewBox="0 0 42 42" className="size-full -rotate-90">
          <circle cx="21" cy="21" r="15.915" fill="none" strokeWidth="4.5" className="stroke-slate-100" />
          {itens.map((b, i) => {
            const pct = (b.valor / total) * 100
            const inicio = acumulado
            acumulado += pct
            const arco = Math.max(pct - 0.8, 0)
            return (
              <circle
                key={b.chave}
                cx="21"
                cy="21"
                r="15.915"
                fill="none"
                stroke={cor(i)}
                strokeWidth="4.5"
                strokeDasharray={`${arco} ${100 - arco}`}
                strokeDashoffset={-inicio}
                className="transition-all duration-500"
              />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold tabular-nums tracking-tight">{formatar(total)}</span>
          <span className="text-[11px] text-slate-500">Total</span>
        </div>
      </div>
      {/* A legenda nunca passa da altura do gráfico: em componentes baixos ela rola, em vez de ser cortada no topo */}
      <ul className="max-h-full min-w-0 max-w-64 flex-1 divide-y divide-slate-200 overflow-y-auto">
        {itens.map((b, i) => (
          <li key={b.chave} className="flex items-center gap-2.5 py-1 text-xs">
            <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: cor(i) }} />
            <span className="min-w-0 flex-1 truncate text-slate-700">{b.rotulo}</span>
            <span className="font-semibold tabular-nums">{formatar(b.valor)}</span>
            <span className="w-9 text-right tabular-nums text-slate-500">{Math.round((b.valor / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Linha fina com um ponto no último valor. "anterior" desenha uma segunda série em cinza
 * (o período de comparação), sempre atrás da principal.
 */
export function Linha({ itens, anterior, formatar }: { itens: Item[]; anterior?: number[]; formatar?: (v: number) => string }) {
  const cor = useCores()
  const { teto, marcas } = escala(Math.max(maiorDe(itens), ...(anterior ?? [])))
  const n = itens.length
  // os pontos ficam no centro de cada coluna de rótulo
  const x = (i: number) => ((i + 0.5) / n) * 100
  const y = (v: number) => 100 - (v / teto) * 100
  const caminho = (valores: number[]) => valores.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  const ultimo = itens[n - 1]
  return (
    <Plano itens={itens} marcas={marcas} formatar={formatar}>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        {anterior && <path d={caminho(anterior)} fill="none" className="stroke-slate-400" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
        <path d={caminho(itens.map((i) => i.valor))} fill="none" stroke={cor(0)} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {itens.map((b, i) => (
        <span key={b.chave} title={`${b.nome}: ${b.valor}`} className="absolute top-0 h-full -translate-x-1/2" style={{ left: `${x(i)}%`, width: `${100 / n}%` }} />
      ))}
      <span
        className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
        style={{ left: `${x(n - 1)}%`, top: `${y(ultimo.valor)}%`, backgroundColor: cor(0) }}
      />
    </Plano>
  )
}

function RadarGrafico({ itens }: { itens: Item[] }) {
  const maior = maiorDe(itens)
  const n = itens.length
  const R = 40
  const xy = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  }
  const poligono = (r: (i: number) => number) =>
    Array.from({ length: n }, (_, i) => xy(i, r(i)).join(',')).join(' ')
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center">
      <svg aria-hidden="true" viewBox="-62 -56 124 112" className="h-full max-h-72 w-full">
        {[1 / 3, 2 / 3, 1].map((k) => (
          <polygon key={k} points={poligono(() => R * k)} fill="none" className="stroke-slate-200" strokeWidth="0.6" />
        ))}
        {itens.map((b, i) => {
          const [x, y] = xy(i, R)
          return <line key={b.chave} x1="0" y1="0" x2={x} y2={y} className="stroke-slate-200" strokeWidth="0.6" />
        })}
        <polygon
          points={poligono((i) => (itens[i].valor / maior) * R)}
          fill="var(--color-brand-500)"
          fillOpacity="0.25"
          stroke="var(--color-brand-600)"
          strokeWidth="1.4"
          strokeLinejoin="round"
          className="transition-all duration-500"
        />
        {itens.map((b, i) => {
          const [x, y] = xy(i, (b.valor / maior) * R)
          const [lx, ly] = xy(i, R + 9)
          return (
            <g key={b.chave}>
              <circle cx={x} cy={y} r="1.8" fill="var(--color-brand-600)" />
              <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="fill-slate-500" fontSize="5.5">
                {b.rotulo.length > 12 ? `${b.rotulo.slice(0, 11)}…` : b.rotulo} ({b.valor})
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
