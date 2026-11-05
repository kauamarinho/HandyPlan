import { BotaoRemoverTarefa } from '../components/BotaoRemoverTarefa'
import { Check, SquareCheck, Sun } from 'lucide-react'
import { useMemo } from 'react'
import { Widget, BotaoAdicionar } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useTarefasHoje } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import { chaveOcorrencia, formatarHora } from '../lib/datas'
import { useUiStore } from '../stores/uiStore'

/** Tarefas de hoje como checklist, com progresso. */
export function TarefasDiarias({ className = '' }: { className?: string }) {
  const { data, isLoading, isError, refetch } = useTarefasHoje()
  const { alternar, pendente } = useAlternarConclusao()
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const editar = useUiStore((s) => s.editarTarefa)

  const lista = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status !== 'CANCELADA')
        .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime()),
    [data],
  )
  const feitas = lista.filter((t) => t.status === 'CONCLUIDA').length

  return (
    <Widget
      icone={<SquareCheck />}
      titulo="Tarefas Diárias"
      subtitulo="Tarefas de hoje"
      className={className}
      acao={
        <span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
          {feitas}/{lista.length}
        </span>
      }
      rodape={<BotaoAdicionar rotulo="Adicionar tarefa" onClick={abrirNova} />}
    >
      <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-blue-600 transition-all"
          style={{ width: `${lista.length ? (feitas / lista.length) * 100 : 0}%` }}
        />
      </div>
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && lista.length === 0 && (
        <Vazio icone={<Sun className="size-9 text-slate-400" />} titulo="Nada para hoje" texto="Adicione uma tarefa para começar o dia." />
      )}
      <ul className="space-y-0.5">
        {lista.map((t) => {
          const feita = t.status === 'CONCLUIDA'
          return (
            <li key={chaveOcorrencia(t)} className="group flex items-center gap-3 rounded-lg px-1 py-2 hover:bg-blue-50/60">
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
        })}
      </ul>
    </Widget>
  )
}
