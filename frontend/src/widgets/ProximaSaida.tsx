import { useMemo } from 'react'
import { Widget } from '../components/Widget'
import { BadgeTransporte } from '../components/BadgeTransporte'
import { Carregando, Erro } from '../components/ui/Estados'
import { useJanelaTarefas } from '../api/useTarefas'
import { useAgora } from '../lib/useAgora'
import { fimDaTarefa, formatarDiaSemanaCurto, formatarHora, formatarTempo, mesmoDia } from '../lib/datas'

/** Espaço reservado para "Saia às HH:MM" (cálculo de trajeto ainda não existe). */
export function ProximaSaida() {
  const { data, isLoading, isError, refetch } = useJanelaTarefas()
  const agora = useAgora(30000)

  const proxima = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status === 'PENDENTE' && fimDaTarefa(t) > agora)
        .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime())[0],
    [data, agora],
  )

  return (
    <Widget icone="🚪" titulo="Próxima saída">
      {isLoading && <Carregando />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && !proxima && (
        <p className="py-6 text-center text-sm text-slate-500">Nenhum compromisso pela frente. 🎉</p>
      )}
      {proxima && (
        <div className="flex items-center gap-4">
          <div className="flex size-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-dashed border-slate-300 dark:border-slate-700">
            <span className="text-[10px] uppercase tracking-wide text-slate-500">Saia às</span>
            <span className="text-xl font-bold tabular-nums text-slate-400">--:--</span>
          </div>
          <div className="min-w-0 space-y-1.5">
            <p className="truncate text-sm font-semibold">{proxima.titulo}</p>
            <p className="text-xs text-slate-500">
              {mesmoDia(new Date(proxima.inicio), agora) ? 'Hoje' : formatarDiaSemanaCurto(proxima.inicio)} às{' '}
              {formatarHora(proxima.inicio)} · em {formatarTempo(new Date(proxima.inicio).getTime() - agora.getTime())}
            </p>
            {(proxima.localOrigem || proxima.localDestino) && (
              <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                📍 {proxima.localOrigem?.apelido ?? '—'} → {proxima.localDestino?.apelido ?? '—'}
              </p>
            )}
            <BadgeTransporte modo={proxima.modoTransporte} />
          </div>
        </div>
      )}
    </Widget>
  )
}
