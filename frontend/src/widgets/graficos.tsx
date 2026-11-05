import { ChartBar, ChartColumn, ChartLine, ChartPie, Radar } from 'lucide-react'
import type { ReactNode } from 'react'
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

function useCores() {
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

function Colunas({ itens }: { itens: Item[] }) {
  const cor = useCores()
  const maior = maiorDe(itens)
  return (
    <>
      <div className="flex min-h-0 flex-1 items-stretch gap-2 border-b border-slate-200 pt-5">
        {itens.map((b, i) => (
          <div key={b.chave} className="flex min-w-0 flex-1 flex-col justify-end">
            <span className="mb-0.5 text-center text-xs font-semibold tabular-nums text-slate-700">{b.valor}</span>
            <div
              className="mx-auto w-full max-w-10 rounded-t-md transition-[height] duration-500"
              style={{ backgroundColor: cor(i), height: b.valor > 0 ? `calc(${(b.valor / maior) * 100}% - 1.25rem)` : 0, minHeight: b.valor > 0 ? 4 : 0 }}
            />
          </div>
        ))}
      </div>
      <Rotulos itens={itens} />
    </>
  )
}

function Rotulos({ itens }: { itens: Item[] }) {
  return (
    <div className="flex gap-2 pt-1">
      {itens.map((b) => (
        <span key={b.chave} className="min-w-0 flex-1 truncate text-center text-[11px] text-slate-500">
          {b.rotulo}
        </span>
      ))}
    </div>
  )
}

function Barras({ itens }: { itens: Item[] }) {
  const cor = useCores()
  const maior = maiorDe(itens)
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center gap-2 py-1">
      {itens.map((b, i) => (
        <div key={b.chave} className="flex items-center gap-2">
          <span className="w-24 shrink-0 truncate text-right text-xs text-slate-600">{b.rotulo}</span>
          <div className="h-4 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(b.valor / maior) * 100}%`, backgroundColor: cor(i) }} />
          </div>
          <span className="w-7 shrink-0 text-xs font-semibold tabular-nums text-slate-700">{b.valor}</span>
        </div>
      ))}
    </div>
  )
}

function Rosca({ itens }: { itens: Item[] }) {
  const cor = useCores()
  const total = itens.reduce((a, b) => a + b.valor, 0) || 1
  let acumulado = 0
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center gap-6">
      <div className="relative aspect-square h-full max-h-56 min-h-24">
        <svg aria-hidden="true" viewBox="0 0 42 42" className="size-full -rotate-90">
          <circle cx="21" cy="21" r="15.915" fill="none" strokeWidth="6" className="stroke-slate-100" />
          {itens.map((b, i) => {
            const pct = (b.valor / total) * 100
            const inicio = acumulado
            acumulado += pct
            return (
              <circle
                key={b.chave}
                cx="21"
                cy="21"
                r="15.915"
                fill="none"
                stroke={cor(i)}
                strokeWidth="6"
                strokeDasharray={`${Math.max(pct - 0.6, 0)} ${100 - Math.max(pct - 0.6, 0)}`}
                strokeDashoffset={-inicio}
                className="transition-all duration-500"
              />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold tabular-nums">{total}</span>
          <span className="text-[10px] text-slate-500">no total</span>
        </div>
      </div>
      <ul className="min-w-0 space-y-1">
        {itens.map((b, i) => (
          <li key={b.chave} className="flex items-center gap-2 text-xs">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: cor(i) }} />
            <span className="min-w-0 truncate text-slate-600">{b.rotulo}</span>
            <span className="ml-auto pl-2 font-semibold tabular-nums">{Math.round((b.valor / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Linha({ itens }: { itens: Item[] }) {
  const maior = maiorDe(itens)
  const n = itens.length
  const ponto = (i: number, v: number) => [n === 1 ? 50 : 4 + (i / (n - 1)) * 92, 92 - (v / maior) * 78] as const
  const pontos = itens.map((b, i) => ponto(i, b.valor))
  const linha = pontos.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')
  const area = `${linha} L${pontos[n - 1][0]},100 L${pontos[0][0]},100 Z`
  return (
    <>
      <div className="relative min-h-0 flex-1 border-b border-slate-200">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id="grafico-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--color-brand-500)" stopOpacity="0.35" />
              <stop offset="1" stopColor="var(--color-brand-500)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#grafico-area)" />
          <path d={linha} fill="none" stroke="var(--color-brand-600)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
        {pontos.map(([x, y], i) => (
          <span key={itens[i].chave} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
            <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 text-[11px] font-semibold tabular-nums text-slate-700">{itens[i].valor}</span>
            <span className="block size-2.5 rounded-full border-2 border-white bg-brand-600 shadow" />
          </span>
        ))}
      </div>
      <div className="relative h-5">
        {pontos.map(([x], i) => (
          <span key={itens[i].chave} className="absolute top-1 max-w-20 -translate-x-1/2 truncate text-[11px] text-slate-500" style={{ left: `${x}%` }}>
            {itens[i].rotulo}
          </span>
        ))}
      </div>
    </>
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
