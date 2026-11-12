import { useMemo } from 'react'
import { BarChart3, CalendarDays, CircleCheckBig, Trophy } from 'lucide-react'
import { Widget } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import { inicioDaSemana, paraISODia, somarDias } from '../lib/datas'
import { useUiStore, type PeriodoDash } from '../stores/uiStore'
import { Segmentado } from '../components/ui/Segmentado'
import { Grafico, SeletorGrafico, SeletorPeriodoWidget, usePeriodo, useTipoGrafico, type Item, type TipoGrafico } from './graficos'

const PERIODOS: PeriodoDash[] = [7, 30, 90]
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const DIAS_LONGOS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
const MAX_ATIVIDADES = 7
const SEMANAS = 8
const MESES = 12

/** Ocorrências de {@code de} até hoje que já aconteceram e não foram canceladas. */
function useOcorrenciasDesde(de: string) {
  const q = useTarefasPeriodo(de, paraISODia(new Date()))
  const ocorrencias = useMemo(() => {
    const agora = Date.now()
    return (q.data ?? []).filter((t) => t.status !== 'CANCELADA' && new Date(t.inicio).getTime() <= agora)
  }, [q.data])
  return { ...q, ocorrencias }
}

/** Primeiro dia dos últimos N dias escolhidos no filtro de 7, 30 ou 90 dias. */
const inicioDaJanela = (dias: number) => paraISODia(somarDias(new Date(), -(dias - 1)))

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
  const periodo = useUiStore((s) => s.periodoDash)
  const { ocorrencias, isLoading, isError, refetch } = useOcorrenciasDesde(inicioDaJanela(periodo))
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

const TEXTOS_ATIVIDADES = {
  dia: { titulo: 'Dias com mais atividades', legenda: 'Atividades por dia da semana' },
  semana: { titulo: 'Semanas com mais atividades', legenda: `Atividades nas últimas ${SEMANAS} semanas` },
  mes: { titulo: 'Meses com mais atividades', legenda: `Atividades nos últimos ${MESES} meses` },
}

/**
 * Quantas atividades houve por dia da semana (no filtro de 7, 30 ou 90 dias), em cada uma das últimas
 * semanas ou em cada um dos últimos meses. O período e o estilo do gráfico se escolhem no cabeçalho.
 */
export function DiasMaisAtivos({ className = '', widgetId = 'diasAtivos', opcoes }: { className?: string; widgetId?: string; opcoes?: Record<string, string> }) {
  const periodo = usePeriodo(widgetId, opcoes, 'dia')
  const janela = useUiStore((s) => s.periodoDash)
  const tipo = useTipoGrafico(widgetId, opcoes)

  const primeiraSemana = somarDias(inicioDaSemana(new Date()), -7 * (SEMANAS - 1))
  const hoje = new Date()
  const primeiroMes = new Date(hoje.getFullYear(), hoje.getMonth() - (MESES - 1), 1)
  const de = periodo === 'dia' ? inicioDaJanela(janela) : paraISODia(periodo === 'semana' ? primeiraSemana : primeiroMes)
  const { ocorrencias, isLoading, isError, refetch } = useOcorrenciasDesde(de)

  // biome-ignore lint/correctness/useExhaustiveDependencies: as datas de início dependem só do período e do dia de hoje
  const itens = useMemo<Item[]>(() => {
    if (periodo === 'dia') {
      const c = [0, 0, 0, 0, 0, 0, 0]
      for (const t of ocorrencias) c[(new Date(t.inicio).getDay() + 6) % 7]++
      return c.map((valor, i) => ({ chave: DIAS[i], rotulo: DIAS[i], nome: DIAS_LONGOS[i], valor }))
    }
    if (periodo === 'semana') {
      const c = Array<number>(SEMANAS).fill(0)
      for (const t of ocorrencias) {
        const i = Math.round((inicioDaSemana(new Date(t.inicio)).getTime() - primeiraSemana.getTime()) / (7 * 864e5))
        if (i >= 0 && i < SEMANAS) c[i]++
      }
      return c.map((valor, i) => {
        const inicio = somarDias(primeiraSemana, 7 * i)
        const rotulo = inicio.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
        return { chave: rotulo, rotulo, nome: `semana de ${inicio.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')}`, valor }
      })
    }
    const c = Array<number>(MESES).fill(0)
    for (const t of ocorrencias) {
      const d = new Date(t.inicio)
      const i = (d.getFullYear() - primeiroMes.getFullYear()) * 12 + d.getMonth() - primeiroMes.getMonth()
      if (i >= 0 && i < MESES) c[i]++
    }
    return c.map((valor, i) => {
      const mes = new Date(primeiroMes.getFullYear(), primeiroMes.getMonth() + i, 1)
      const curto = mes.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
      return { chave: `${mes.getFullYear()}-${mes.getMonth()}`, rotulo: curto.charAt(0).toUpperCase() + curto.slice(1), nome: mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), valor }
    })
  }, [ocorrencias, periodo])
  const maior = itens.reduce<Item | null>((m, i) => (i.valor > (m?.valor ?? 0) ? i : m), null)
  const textos = TEXTOS_ATIVIDADES[periodo]

  return (
    <Widget
      icone={<CalendarDays />}
      titulo={textos.titulo}
      subtitulo={!maior ? textos.legenda : periodo === 'dia' ? `O dia mais cheio é ${maior.nome}` : `Mais atividades: ${maior.nome}`}
      className={className}
      preencher
      acao={
        <div className="flex items-center gap-1.5">
          <SeletorPeriodoWidget widgetId={widgetId} periodo={periodo} />
          <SeletorGrafico widgetId={widgetId} tipo={tipo} />
          {periodo === 'dia' && <SeletorPeriodo />}
        </div>
      }
    >
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && !maior && semDados}
      {maior && <Grafico tipo={tipo} itens={itens} legenda={textos.legenda} />}
    </Widget>
  )
}

const TEXTOS_SITUACAO = { dia: 'de hoje', semana: 'desta semana', mes: 'deste mês' }

/** Quanto do dia, da semana ou do mês já foi feito: tarefas concluídas, pendentes e canceladas. */
export function TarefasSituacao({ className = '', widgetId = 'tarefasSituacao', opcoes }: { className?: string; widgetId?: string; opcoes?: Record<string, string> }) {
  const tipo = useTipoGrafico(widgetId, opcoes, 'rosca')
  const periodo = usePeriodo(widgetId, opcoes, 'semana')
  const hoje = new Date()
  const [de, ate] =
    periodo === 'dia'
      ? [hoje, hoje]
      : periodo === 'semana'
        ? [inicioDaSemana(hoje), somarDias(inicioDaSemana(hoje), 6)]
        : [new Date(hoje.getFullYear(), hoje.getMonth(), 1), new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)]
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(paraISODia(de), paraISODia(ate))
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
  const quando = TEXTOS_SITUACAO[periodo]
  return (
    <Widget
      icone={<CircleCheckBig />}
      titulo="Concluídas e pendentes"
      subtitulo={total > 0 ? `${feitas} de ${total} tarefas ${quando} feitas` : `Tarefas ${quando}`}
      className={className}
      preencher
      acao={
        <div className="flex items-center gap-1.5">
          <SeletorPeriodoWidget widgetId={widgetId} periodo={periodo} />
          <SeletorGrafico widgetId={widgetId} tipo={tipo} />
        </div>
      }
    >
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && total === 0 && <Vazio icone={<CircleCheckBig className="size-9 text-slate-400" />} titulo={`Sem tarefas ${quando}`} texto="Elas aparecem aqui conforme você marca." />}
      {total > 0 && <Grafico tipo={tipo} itens={itens} legenda={`Tarefas ${quando} por situação`} />}
    </Widget>
  )
}
