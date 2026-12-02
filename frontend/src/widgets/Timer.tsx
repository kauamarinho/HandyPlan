import { useMemo } from 'react'
import { useTarefasHoje } from '../api/useTarefas'
import { comecoDoDia, progressoDaEspera } from '../lib/timer'
import { useAgora } from '../lib/useAgora'

/** "12:05" ou, com hora, "1:12:05" */
function relogio(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const seg = s % 60
  const dois = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${dois(m)}:${dois(seg)}` : `${dois(m)}:${dois(seg)}`
}

/**
 * Timer da próxima tarefa, pequeno e deitado: número grande, o nome ao lado e uma barra que enche com o tempo.
 * Com uma tarefa em andamento, conta o que falta para ela acabar; sem nenhuma, conta até a próxima começar.
 */
export function Timer({ className = '' }: { className?: string }) {
  const { data } = useTarefasHoje()
  const agora = useAgora(1000)

  const { atual, proxima, inicioDaEspera } = useMemo(() => {
    const t = agora.getTime()
    const validas = (data ?? [])
      .filter((x) => x.status !== 'CANCELADA')
      .map((x) => ({ x, ini: new Date(x.inicio).getTime() }))
      .map((o) => ({ ...o, fim: o.ini + o.x.duracaoMin * 60000 }))
    const abertas = validas.filter((o) => o.x.status !== 'CONCLUIDA').sort((a, b) => a.ini - b.ini)
    // A espera começa quando a última tarefa que já acabou terminou (ou no começo do dia, se não houve nenhuma)
    const terminouAntes = validas.filter((o) => o.fim <= t).map((o) => o.fim)
    return {
      atual: abertas.find((o) => o.ini <= t && t < o.fim),
      proxima: abertas.find((o) => o.ini > t),
      inicioDaEspera: terminouAntes.length > 0 ? Math.max(...terminouAntes) : comecoDoDia(t),
    }
  }, [data, agora])

  const t = agora.getTime()
  let rotulo = 'Sem tarefas pendentes hoje'
  let nome = ''
  let numero = '--:--'
  let progresso = 0
  if (atual) {
    rotulo = 'Em andamento · falta'
    nome = atual.x.titulo
    numero = relogio(atual.fim - t)
    progresso = (t - atual.ini) / (atual.fim - atual.ini)
  } else if (proxima) {
    rotulo = 'Próxima tarefa · começa em'
    nome = proxima.x.titulo
    numero = relogio(proxima.ini - t)
    // A barra enche conforme o tempo passa e chega cheia na hora em que a tarefa começa
    progresso = progressoDaEspera(t, inicioDaEspera, proxima.ini)
  }

  return (
    <section className={`card @container flex min-h-0 flex-col justify-center gap-2 overflow-hidden px-5 py-2.5 ${className}`} aria-label="Timer da próxima tarefa">
      <div className="flex min-w-0 items-center gap-4">
        <p className="shrink-0 font-semibold leading-none tracking-tight tabular-nums text-slate-900 text-[2.25rem] @max-[260px]:text-3xl" aria-live="off">
          {numero}
        </p>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-medium uppercase tracking-wider text-slate-500">{rotulo}</p>
          {nome && <p className="truncate font-serif text-[1.0625rem] leading-6 text-slate-900">{nome}</p>}
        </div>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progresso * 100)}
        className="h-2 shrink-0 overflow-hidden rounded-full bg-slate-900/[0.08]"
      >
        <div className="h-full rounded-full bg-brand-500 transition-[width] duration-1000 ease-linear" style={{ width: `${progresso * 100}%` }} />
      </div>
    </section>
  )
}
