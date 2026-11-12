import { useMemo } from 'react'
import { BarChart3, CalendarDays, CircleCheckBig, Trophy } from 'lucide-react'
import { Widget } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import { inicioDaSemana, paraISODia, somarDias } from '../lib/datas'
import { useUiStore, type PeriodoDash } from '../stores/uiStore'
import { Segmentado } from '../components/ui/Segmentado'
import { Grafico, SeletorGrafico, useTipoGrafico, type Item, type TipoGrafico } from './graficos'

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
  return <Segmentado rotulo="Período" valor={periodo} onChange={definir} opcoes={PERIODOS.map((p) => ({ valor: p, rotulo: `${p}d` }))} />
}

/** Tipo de gráfico ao lado do período */
const Controles = ({ widgetId, tipo }: { widgetId: string; tipo: TipoGrafico }) => (
  <div className="flex items-center gap-1.5">
    <SeletorGrafico widgetId={widgetId} tipo={tipo} />
    <SeletorPeriodo />
  </div>
)

const semDados = (
  <Vazio icone={<BarChart3 className="size-9 text-slate-400" />} titulo="Sem atividades nesse período" texto="Elas aparecem aqui conforme acontecem na agenda." />
)

/** As atividades que mais apareceram na agenda, da maior para a menor. */
export function AtividadesMaisFeitas({ className = '', widgetId = 'atividades', opcoes }: { className?: string; widgetId?: string; opcoes?: Record<string, string> }) {
  const { ocorrencias, isLoading, isError, refetch } = useOcorrencias()
  const periodo = useUiStore((s) => s.periodoDash)
  const tipo = useTipoGrafico(widgetId, opcoes)

  const barras = useMemo<Item[]>(() => {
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
      acao={<Controles widgetId={widgetId} tipo={tipo} />}
    >
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && barras.length === 0 && semDados}
      {barras.length > 0 && <Grafico tipo={tipo} itens={barras} legenda="Atividades mais feitas" />}
    </Widget>
  )
}

/** Quantas atividades caem em cada dia da semana. */
export function DiasMaisAtivos({ className = '', widgetId = 'diasAtivos', opcoes }: { className?: string; widgetId?: string; opcoes?: Record<string, string> }) {
  const { ocorrencias, isLoading, isError, refetch } = useOcorrencias()
  const tipo = useTipoGrafico(widgetId, opcoes)

  const porDia = useMemo(() => {
    const c = [0, 0, 0, 0, 0, 0, 0]
    for (const t of ocorrencias) c[(new Date(t.inicio).getDay() + 6) % 7]++
    return c
  }, [ocorrencias])
  const maior = Math.max(...porDia)

  const barras: Item[] = porDia.map((n, i) => ({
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
      acao={<Controles widgetId={widgetId} tipo={tipo} />}
    >
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && maior === 0 && semDados}
      {maior > 0 && <Grafico tipo={tipo} itens={barras} legenda="Atividades por dia da semana" />}
    </Widget>
  )
}

/** Quanto da semana já foi feito: tarefas concluídas, pendentes e canceladas desta semana. */
export function TarefasSituacao({ className = '', widgetId = 'tarefasSituacao', opcoes }: { className?: string; widgetId?: string; opcoes?: Record<string, string> }) {
  const tipo = useTipoGrafico(widgetId, opcoes, 'rosca')
  const [de, ate] = useMemo(() => {
    const inicio = inicioDaSemana(new Date())
    return [paraISODia(inicio), paraISODia(somarDias(inicio, 6))]
  }, [])
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(de, ate)
  const itens = useMemo<Item[]>(() => {
    const conta = (s: string) => (data ?? []).filter((t) => t.status === s).length
    const todos: [string, number][] = [
      ['Concluídas', conta('CONCLUIDA')],
      ['Pendentes', conta('PENDENTE')],
      ['Canceladas', conta('CANCELADA')],
    ]
    return todos.filter(([, n]) => n > 0).map(([nome, valor]) => ({ chave: nome, rotulo: nome, nome, valor }))
  }, [data])
  const total = itens.reduce((t, i) => t + i.valor, 0)
  const feitas = itens.find((i) => i.chave === 'Concluídas')?.valor ?? 0
  return (
    <Widget
      icone={<CircleCheckBig />}
      titulo="Concluídas e pendentes"
      subtitulo={total > 0 ? `${feitas} de ${total} tarefas desta semana feitas` : 'Tarefas desta semana'}
      className={className}
      preencher
      acao={<SeletorGrafico widgetId={widgetId} tipo={tipo} />}
    >
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && total === 0 && <Vazio icone={<CircleCheckBig className="size-9 text-slate-400" />} titulo="Sem tarefas nesta semana" texto="Elas aparecem aqui conforme você marca." />}
      {total > 0 && <Grafico tipo={tipo} itens={itens} legenda="Tarefas da semana por situação" />}
    </Widget>
  )
}
