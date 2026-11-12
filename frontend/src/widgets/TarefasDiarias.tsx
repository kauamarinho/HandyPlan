import { BotaoRemoverTarefa } from '../components/BotaoRemoverTarefa'
import { Check, ListTodo, SquareCheck, Sun } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { Widget, BotaoAdicionar } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useTarefasHoje, useTarefasPeriodo } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import { chaveOcorrencia, formatarHora, paraISODia, somarDias, tarefasDoDia } from '../lib/datas'
import { useUiStore } from '../stores/uiStore'
import type { Tarefa } from '../types'
import { SeletorPeriodoWidget, usePeriodo } from './graficos'
import { TarefasSemanais } from './TarefasSemanais'

type Props = { className?: string; widgetId?: string; opcoes?: Record<string, string> }

/** Tarefas do dia (checklist), da semana (colunas por dia) ou do mês (checklist por dia), à escolha no cabeçalho. */
export function TarefasDiarias({ className = '', widgetId = 'tarefasDiarias', opcoes }: Props) {
  const periodo = usePeriodo(widgetId, opcoes, 'dia')
  const seletor = <SeletorPeriodoWidget widgetId={widgetId} periodo={periodo} />
  if (periodo === 'semana') return <TarefasSemanais className={className} seletor={seletor} />
  if (periodo === 'mes') return <TarefasDoMes className={className} seletor={seletor} />
  return <ChecklistDeHoje className={className} seletor={seletor} />
}

const semCanceladas = (lista: Tarefa[]) =>
  lista.filter((t) => t.status !== 'CANCELADA').sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime())

/** Uma tarefa do checklist: marcar como feita, abrir para editar, hora e remover. */
function LinhaTarefa({ t }: { t: Tarefa }) {
  const { alternar, pendente } = useAlternarConclusao()
  const editar = useUiStore((s) => s.editarTarefa)
  const feita = t.status === 'CONCLUIDA'
  return (
    <li className="group flex items-center gap-3 rounded-lg px-1 py-2 hover:bg-blue-50/60">
      <button type="button"
        disabled={pendente}
        onClick={() => alternar(t)}
        aria-label={feita ? 'Reabrir tarefa' : 'Concluir tarefa'}
        className={`flex size-5 shrink-0 items-center justify-center rounded-md border-2 text-[11px] transition ${
          feita
            ? 'border-blue-600 bg-blue-600 text-white'
            : 'border-slate-300 text-transparent hover:border-blue-500 hover:text-blue-500'
        }`}
      >
        <Check aria-hidden className="size-3.5" strokeWidth={3} />
      </button>
      <button type="button" onClick={() => editar(t)} className="min-w-0 flex-1 text-left">
        <span className={`block truncate text-sm ${feita ? 'text-slate-400 line-through' : ''}`}>{t.titulo}</span>
      </button>
      <span className="shrink-0 text-xs tabular-nums text-slate-500">{formatarHora(t.inicio)}</span>
      <BotaoRemoverTarefa tarefa={t} />
    </li>
  )
}

/** Feitas/total no cabeçalho, ao lado do seletor de período. */
function Acao({ feitas, total, seletor }: { feitas: number; total: number; seletor: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      {seletor}
      <span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
        {feitas}/{total}
      </span>
    </div>
  )
}

function Progresso({ feitas, total }: { feitas: number; total: number }) {
  return (
    <div className="mb-2 h-1.5 shrink-0 overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${total ? (feitas / total) * 100 : 0}%` }} />
    </div>
  )
}

/** Tarefas de hoje como checklist, com progresso. */
function ChecklistDeHoje({ className, seletor }: { className: string; seletor: ReactNode }) {
  const { data, isLoading, isError, refetch } = useTarefasHoje()
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const lista = useMemo(() => semCanceladas(data ?? []), [data])
  const feitas = lista.filter((t) => t.status === 'CONCLUIDA').length

  return (
    <Widget
      icone={<SquareCheck />}
      titulo="Tarefas Diárias"
      subtitulo="Tarefas de hoje"
      className={className}
      acao={<Acao feitas={feitas} total={lista.length} seletor={seletor} />}
      rodape={<BotaoAdicionar rotulo="Adicionar tarefa" onClick={abrirNova} />}
    >
      <Progresso feitas={feitas} total={lista.length} />
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && lista.length === 0 && (
        <Vazio icone={<Sun className="size-9 text-slate-400" />} titulo="Nada para hoje" texto="Adicione uma tarefa para começar o dia." />
      )}
      <ul className="space-y-0.5">
        {lista.map((t) => (
          <LinhaTarefa key={chaveOcorrencia(t)} t={t} />
        ))}
      </ul>
    </Widget>
  )
}

/** Tarefas do mês como checklist, agrupadas pelos dias que têm alguma. */
function TarefasDoMes({ className, seletor }: { className: string; seletor: ReactNode }) {
  const hoje = new Date()
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
  const fim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(paraISODia(inicio), paraISODia(fim))
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const dias = Array.from({ length: fim.getDate() }, (_, i) => somarDias(inicio, i))
    .map((dia) => ({ dia, tarefas: semCanceladas(tarefasDoDia(data ?? [], dia)) }))
    .filter((d) => d.tarefas.length > 0)
  const total = dias.reduce((n, d) => n + d.tarefas.length, 0)
  const feitas = dias.reduce((n, d) => n + d.tarefas.filter((t) => t.status === 'CONCLUIDA').length, 0)
  const mes = hoje.toLocaleDateString('pt-BR', { month: 'long' })

  return (
    <Widget
      icone={<ListTodo />}
      titulo="Tarefas do mês"
      subtitulo={`${mes.charAt(0).toUpperCase() + mes.slice(1)}: ${feitas} de ${total} feitas`}
      className={className}
      acao={<Acao feitas={feitas} total={total} seletor={seletor} />}
      rodape={<BotaoAdicionar rotulo="Adicionar tarefa" onClick={abrirNova} />}
    >
      <Progresso feitas={feitas} total={total} />
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && total === 0 && (
        <Vazio icone={<ListTodo className="size-9 text-slate-400" />} titulo="Nada neste mês" texto="As tarefas do mês aparecem aqui, separadas por dia." />
      )}
      {dias.map(({ dia, tarefas }) => (
        <section key={paraISODia(dia)} className="mt-2 first:mt-0">
          <h3 className="px-1 text-[11px] font-medium tracking-wider text-slate-500">
            {dia.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').toUpperCase()}
          </h3>
          <ul className="space-y-0.5">
            {tarefas.map((t) => (
              <LinhaTarefa key={chaveOcorrencia(t)} t={t} />
            ))}
          </ul>
        </section>
      ))}
    </Widget>
  )
}
