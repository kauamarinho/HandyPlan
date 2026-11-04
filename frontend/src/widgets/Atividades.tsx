import { useMemo } from 'react'
import { BarChart3, CalendarDays, Trophy } from 'lucide-react'
import { Widget } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import { paraISODia, somarDias } from '../lib/datas'
import { useUiStore, type PeriodoDash } from '../stores/uiStore'

const PERIODOS: PeriodoDash[] = [7, 30, 90]
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const DIAS_LONGOS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
const MAX_ATIVIDADES = 7

/** Ocorrências do período que já aconteceram e não foram canceladas. */
function useOcorrencias() {
  const periodo = useUiStore((s) => s.periodoDash)
  const [de, ate] = useMemo(() => {
    const hoje = new Date()
    return [paraISODia(somarDias(hoje, -(periodo - 1))), paraISODia(hoje)]
  }, [periodo])
  const q = useTarefasPeriodo(de, ate)
  const ocorrencias = useMemo(() => {
    const agora = Date.now()
    return (q.data ?? []).filter((t) => t.status !== 'CANCELADA' && new Date(t.inicio).getTime() <= agora)
  }, [q.data])
  return { ...q, ocorrencias }
}

function SeletorPeriodo() {
  const periodo = useUiStore((s) => s.periodoDash)
  const definir = useUiStore((s) => s.definirPeriodoDash)
  return (
    <div role="group" aria-label="Período" className="flex rounded-lg border border-slate-200 p-0.5">
      {PERIODOS.map((p) => (
        <button
          key={p}
          aria-pressed={p === periodo}
          onClick={() => definir(p)}
          className={`rounded-md px-2 py-0.5 text-xs transition ${p === periodo ? 'bg-slate-100 font-semibold' : 'text-slate-500 hover:text-slate-900'}`}
        >
          {p}d
        </button>
      ))}
    </div>
  )
}

interface Barra {
  chave: string
  rotulo: string
  /** Nome completo, na tabela acessível */
  nome: string
  valor: number
}

/** Barras verticais de um só tom, cada uma com o valor no topo. */
function BarrasVerticais({ barras, legenda }: { barras: Barra[]; legenda: string }) {
  const maior = Math.max(...barras.map((b) => b.valor))
  return (
    <>
      <div className="flex min-h-0 flex-1 items-stretch gap-2 border-b border-slate-200 pt-5" aria-hidden>
        {barras.map((b) => (
          <div key={b.chave} className="flex min-w-0 flex-1 flex-col justify-end">
            <span className="mb-0.5 text-center text-xs font-semibold tabular-nums text-slate-700">{b.valor}</span>
            <div
              className="mx-auto w-full max-w-10 rounded-t bg-blue-600"
              style={{ height: b.valor > 0 ? `calc(${(b.valor / maior) * 100}% - 1.25rem)` : 0, minHeight: b.valor > 0 ? 4 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2 pt-1" aria-hidden>
        {barras.map((b) => (
          <span key={b.chave} className="min-w-0 flex-1 truncate text-center text-[11px] text-slate-500">
            {b.rotulo}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{legenda}</caption>
        <tbody>
          {barras.map((b) => (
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

const semDados = (
  <Vazio icone={<BarChart3 className="size-9 text-slate-400" />} titulo="Sem atividades nesse período" texto="Elas aparecem aqui conforme acontecem na agenda." />
)

/** As atividades que mais apareceram na agenda, da maior para a menor. */
export function AtividadesMaisFeitas({ className = '' }: { className?: string }) {
  const { ocorrencias, isLoading, isError, refetch } = useOcorrencias()
  const periodo = useUiStore((s) => s.periodoDash)

  const barras = useMemo<Barra[]>(() => {
    const mapa = new Map<string, { titulo: string; total: number }>()
    for (const t of ocorrencias) {
      const chave = t.titulo.trim().toLowerCase()
      const atual = mapa.get(chave)
      if (atual) atual.total++
      else mapa.set(chave, { titulo: t.titulo.trim(), total: 1 })
    }
    return [...mapa.entries()]
      .sort(([, a], [, b]) => b.total - a.total || a.titulo.localeCompare(b.titulo))
      .slice(0, MAX_ATIVIDADES)
      .map(([chave, a]) => ({ chave, rotulo: a.titulo, nome: a.titulo, valor: a.total }))
  }, [ocorrencias])

  return (
    <Widget
      icone={<Trophy />}
      titulo="Atividades mais feitas"
      subtitulo={`Vezes na agenda nos últimos ${periodo} dias`}
      className={className}
      preencher
      acao={<SeletorPeriodo />}
    >
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && barras.length === 0 && semDados}
      {barras.length > 0 && <BarrasVerticais barras={barras} legenda="Atividades mais feitas" />}
    </Widget>
  )
}

/** Quantas atividades caem em cada dia da semana. */
export function DiasMaisAtivos({ className = '' }: { className?: string }) {
  const { ocorrencias, isLoading, isError, refetch } = useOcorrencias()

  const porDia = useMemo(() => {
    const c = [0, 0, 0, 0, 0, 0, 0]
    for (const t of ocorrencias) c[(new Date(t.inicio).getDay() + 6) % 7]++
    return c
  }, [ocorrencias])
  const maior = Math.max(...porDia)

  const barras: Barra[] = porDia.map((n, i) => ({
    chave: DIAS[i],
    rotulo: DIAS[i],
    nome: DIAS_LONGOS[i],
    valor: n,
  }))

  return (
    <Widget
      icone={<CalendarDays />}
      titulo="Dias com mais atividades"
      subtitulo={maior > 0 ? `O dia mais cheio é ${DIAS_LONGOS[porDia.indexOf(maior)]}` : 'Atividades por dia da semana'}
      className={className}
      preencher
      acao={<SeletorPeriodo />}
    >
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && maior === 0 && semDados}
      {maior > 0 && <BarrasVerticais barras={barras} legenda="Atividades por dia da semana" />}
    </Widget>
  )
}
