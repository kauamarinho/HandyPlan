import { useMemo } from 'react'
import { useTarefasHoje } from '../../api/useTarefas'
import { useAgora } from '../../lib/useAgora'
import { fimDaTarefa, formatarHora, formatarTempo } from '../../lib/datas'

/** Barra fixa inferior: tarefa atual, próxima e progresso do dia. */
export function BarraStatus() {
  const { data } = useTarefasHoje()
  const agora = useAgora(1000 * 15)

  const { atual, depois, feitas, total } = useMemo(() => {
    const lista = (data ?? [])
      .filter((t) => t.status !== 'CANCELADA')
      .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime())
    const pend = lista.filter((t) => t.status === 'PENDENTE')
    return {
      atual: pend.find((t) => new Date(t.inicio) <= agora && agora < fimDaTarefa(t)),
      depois: pend.find((t) => new Date(t.inicio) > agora),
      feitas: lista.filter((t) => t.status === 'CONCLUIDA').length,
      total: lista.length,
    }
  }, [data, agora])

  const progresso = atual
    ? ((agora.getTime() - new Date(atual.inicio).getTime()) /
        (fimDaTarefa(atual).getTime() - new Date(atual.inicio).getTime())) *
      100
    : 0

  return (
    <footer className="fixed inset-x-0 bottom-0 z-30 flex h-11 items-center gap-3 border-t border-slate-200 bg-white/95 px-4 text-xs backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <span className="flex shrink-0 items-center gap-1.5 font-semibold tracking-wider text-slate-500">
        <span className={`size-2 rounded-full ${atual ? 'bg-brand-500' : 'bg-slate-400'}`} />
        AGORA
      </span>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        {atual ? (
          <>
            <span className="truncate font-medium">{atual.titulo}</span>
            <span className="hidden h-1 w-24 shrink-0 overflow-hidden rounded-full bg-slate-200 sm:block dark:bg-slate-800">
              <span className="block h-full bg-brand-500" style={{ width: `${progresso}%` }} />
            </span>
            <span className="hidden shrink-0 text-slate-500 sm:inline">
              faltam {formatarTempo(fimDaTarefa(atual).getTime() - agora.getTime())}
            </span>
          </>
        ) : (
          <span className="text-slate-500">Livre agora</span>
        )}
        {depois && (
          <span className="hidden truncate text-slate-500 md:inline">
            · depois: <span className="text-slate-700 dark:text-slate-300">{depois.titulo}</span> às{' '}
            {formatarHora(depois.inicio)}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2" title="Tarefas de hoje concluídas">
        <span className="hidden text-slate-500 sm:inline">Hoje</span>
        <span className="hidden h-1 w-20 overflow-hidden rounded-full bg-slate-200 sm:block dark:bg-slate-800">
          <span className="block h-full bg-emerald-500" style={{ width: `${total ? (feitas / total) * 100 : 0}%` }} />
        </span>
        <span className="text-slate-500">
          {feitas}/{total}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-l border-slate-200 pl-3 dark:border-slate-800">
        <span className="hidden text-slate-500 sm:inline">
          {agora.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}
        </span>
        <span className="text-sm font-semibold tabular-nums">{formatarHora(agora)}</span>
      </div>
    </footer>
  )
}
