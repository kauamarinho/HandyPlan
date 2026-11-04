import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Widget, BotaoAdicionar } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useExcluirTarefa, useJanelaTarefas } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import { STATUS } from '../lib/constantes'
import { chaveOcorrencia, formatarDataCurta, formatarHora } from '../lib/datas'
import { mensagemDeErro } from '../lib/erros'
import { useUiStore } from '../stores/uiStore'
import type { StatusTarefa, Tarefa } from '../types'

export function ListaTarefas() {
  const [filtro, setFiltro] = useState<StatusTarefa | 'TODAS'>('PENDENTE')
  const { data, isLoading, isError, refetch } = useJanelaTarefas()
  const { alternar, pendente } = useAlternarConclusao()
  const excluir = useExcluirTarefa()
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

  function aoExcluir(t: Tarefa) {
    if (!window.confirm(`Excluir a tarefa "${t.titulo}"?`)) return
    excluir.mutate(t.id, {
      onSuccess: () => toast.success('Tarefa excluída'),
      onError: (e) => toast.error(mensagemDeErro(e)),
    })
  }

  return (
    <Widget
      icone="✅"
      titulo="Tarefas"
      subtitulo={`${pendentes} pendentes`}
      className="min-h-80 flex-1"
      rodape={<BotaoAdicionar rotulo="Adicionar tarefa" onClick={abrirNova} />}
      acao={
        <select
          aria-label="Filtrar por status"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value as StatusTarefa | 'TODAS')}
          className="rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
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
          icone="📝"
          titulo={filtro === 'TODAS' ? 'Nenhuma tarefa ainda' : 'Nenhuma tarefa com esse status'}
          texto="Crie uma tarefa para começar a planejar a rotina."
        />
      )}

      <ul className="space-y-0.5">
        {lista.map((t) => {
          const feita = t.status === 'CONCLUIDA'
          const cancelada = t.status === 'CANCELADA'
          return (
            <li key={chaveOcorrencia(t)} className="group flex items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              <button
                disabled={pendente || cancelada}
                onClick={() => alternar(t)}
                aria-label={feita ? 'Reabrir tarefa' : 'Concluir tarefa'}
                className={`flex size-5 shrink-0 items-center justify-center rounded-md border-2 text-[11px] ${
                  feita
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : cancelada
                      ? 'border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-800'
                      : 'border-amber-500 text-transparent hover:text-amber-500'
                }`}
              >
                ✓
              </button>
              <button onClick={() => editar(t)} className="min-w-0 flex-1 text-left">
                <span className={`block truncate text-sm ${feita || cancelada ? 'text-slate-500 line-through' : ''}`}>
                  {t.titulo}
                </span>
                {t.recorrencia && <span className="text-[10px] text-slate-500">🔁 {t.recorrencia.replaceAll(',', ', ')}</span>}
              </button>
              <span className="shrink-0 text-xs text-slate-500">
                {formatarDataCurta(t.inicio)} · {formatarHora(t.inicio)}
              </span>
              <button
                onClick={() => aoExcluir(t)}
                aria-label={`Excluir ${t.titulo}`}
                className="shrink-0 rounded p-1 text-xs opacity-40 hover:opacity-100 focus:opacity-100"
              >
                🗑️
              </button>
            </li>
          )
        })}
      </ul>
    </Widget>
  )
}
