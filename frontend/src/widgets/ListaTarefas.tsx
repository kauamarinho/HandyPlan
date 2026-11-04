import { BotaoRemoverTarefa } from '../components/BotaoRemoverTarefa'
import { Check, ClipboardList, ListChecks, Repeat } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Widget, BotaoAdicionar } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useJanelaTarefas } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import { STATUS } from '../lib/constantes'
import { chaveOcorrencia, formatarDataCurta, formatarHora } from '../lib/datas'
import { useUiStore } from '../stores/uiStore'
import type { StatusTarefa, Tarefa } from '../types'

export function ListaTarefas({ className = '' }: { className?: string }) {
  const [filtro, setFiltro] = useState<StatusTarefa | 'TODAS'>('PENDENTE')
  const { data, isLoading, isError, refetch } = useJanelaTarefas()
  const { alternar, pendente } = useAlternarConclusao()
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const editar = useUiStore((s) => s.editarTarefa)

  // Tarefas recorrentes aparecem uma vez só: a próxima ocorrência (ou a última, se já passaram todas).
  const unicas = useMemo(() => {
    const agora = Date.now()
    const mapa = new Map<number, Tarefa>()
    for (const t of data ?? []) {
      const atual = mapa.get(t.id)
      if (!atual || new Date(atual.inicio).getTime() < agora) mapa.set(t.id, t)
    }
    return [...mapa.values()].sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime())
  }, [data])

  const pendentes = unicas.filter((t) => t.status === 'PENDENTE').length
  const lista = filtro === 'TODAS' ? unicas : unicas.filter((t) => t.status === filtro)

  return (
    <Widget
      icone={<ListChecks />}
      titulo="Tarefas"
      subtitulo={`${pendentes} pendentes`}
      className={className}
      rodape={<BotaoAdicionar rotulo="Adicionar tarefa" onClick={abrirNova} />}
      acao={
        <select
          aria-label="Filtrar por status"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value as StatusTarefa | 'TODAS')}
          className="rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-xs"
        >
          <option value="TODAS">Todas</option>
          {STATUS.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </select>
      }
    >
      {isLoading && <Carregando texto="Carregando tarefas…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && lista.length === 0 && (
        <Vazio
          icone={<ClipboardList className="size-9 text-slate-400" />}
          titulo={filtro === 'TODAS' ? 'Nenhuma tarefa ainda' : 'Nenhuma tarefa com esse status'}
          texto="Crie uma tarefa para começar a planejar a rotina."
        />
      )}

      <ul className="space-y-0.5">
        {lista.map((t) => {
          const feita = t.status === 'CONCLUIDA'
          const cancelada = t.status === 'CANCELADA'
          return (
            <li key={chaveOcorrencia(t)} className="group flex items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-slate-100">
              <button
                disabled={pendente || cancelada}
                onClick={() => alternar(t)}
                aria-label={feita ? 'Reabrir tarefa' : 'Concluir tarefa'}
                className={`flex size-5 shrink-0 items-center justify-center rounded-md border-2 text-[11px] ${
                  feita
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : cancelada
                      ? 'border-slate-300 bg-slate-200'
                      : 'border-amber-500 text-transparent hover:text-amber-500'
                }`}
              >
                <Check aria-hidden className="size-3.5" strokeWidth={3} />
              </button>
              <button onClick={() => editar(t)} className="min-w-0 flex-1 text-left">
                <span className={`block truncate text-sm ${feita || cancelada ? 'text-slate-500 line-through' : ''}`}>
                  {t.titulo}
                </span>
                {t.recorrencia && <span className="text-[10px] text-slate-500"><Repeat aria-hidden className="mr-0.5 inline size-2.5" />{t.recorrencia.replaceAll(',', ', ')}</span>}
              </button>
              <span className="shrink-0 text-xs text-slate-500">
                {formatarDataCurta(t.inicio)} · {formatarHora(t.inicio)}
              </span>
              <BotaoRemoverTarefa tarefa={t} />
            </li>
          )
        })}
      </ul>
    </Widget>
  )
}
