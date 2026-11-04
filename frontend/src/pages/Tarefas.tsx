import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useExcluirTarefa, useTarefasPeriodo } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import { TarefaCard } from '../components/TarefaCard'
import { CabecalhoPagina, Carregando, Erro, Vazio } from '../components/ui/Estados'
import { STATUS } from '../lib/constantes'
import { chaveOcorrencia, formatarDataLonga, paraISODia, somarDias } from '../lib/datas'
import { mensagemDeErro } from '../lib/erros'
import { useUiStore } from '../stores/uiStore'
import type { StatusTarefa, Tarefa } from '../types'

// A API exige um período (máx. 366 dias): últimos 30 dias até os próximos 180.
const DIAS_PASSADO = 30
const DIAS_FUTURO = 180

export default function Tarefas() {
  const [filtro, setFiltro] = useState<StatusTarefa | 'TODAS'>('TODAS')
  const { de, ate } = useMemo(() => {
    const hoje = new Date()
    return { de: paraISODia(somarDias(hoje, -DIAS_PASSADO)), ate: paraISODia(somarDias(hoje, DIAS_FUTURO)) }
  }, [])
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(de, ate)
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
      if (!atual) mapa.set(t.id, t)
      else if (new Date(atual.inicio).getTime() < agora) mapa.set(t.id, t)
    }
    return [...mapa.values()].sort(
      (a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime(),
    )
  }, [data])

  const filtradas = filtro === 'TODAS' ? unicas : unicas.filter((t) => t.status === filtro)

  function aoExcluir(t: Tarefa) {
    if (!window.confirm(`Excluir a tarefa "${t.titulo}"?`)) return
    excluir.mutate(t.id, {
      onSuccess: () => toast.success('Tarefa excluída'),
      onError: (e) => toast.error(mensagemDeErro(e)),
    })
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Tarefas"
        subtitulo="Todas as suas tarefas planejadas"
        acao={
          <button className="btn-primary" onClick={abrirNova}>
            + Nova tarefa
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filtrar por status">
        {[{ valor: 'TODAS' as const, rotulo: 'Todas' }, ...STATUS].map((f) => (
          <button
            key={f.valor}
            aria-pressed={filtro === f.valor}
            onClick={() => setFiltro(f.valor)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              filtro === f.valor
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      {isLoading && <Carregando texto="Carregando tarefas…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && filtradas.length === 0 && (
        <Vazio
          icone="📝"
          titulo={filtro === 'TODAS' ? 'Nenhuma tarefa ainda' : 'Nenhuma tarefa com esse status'}
          texto={
            filtro === 'TODAS'
              ? 'Crie sua primeira tarefa para começar a planejar a rotina.'
              : 'Tente outro filtro ou crie uma nova tarefa.'
          }
          acao={
            <button className="btn-primary" onClick={abrirNova}>
              + Nova tarefa
            </button>
          }
        />
      )}

      <div className="space-y-3">
        {filtradas.map((t) => (
          <div key={chaveOcorrencia(t)}>
            <p className="mb-1 ml-1 text-xs capitalize text-slate-500">{formatarDataLonga(t.inicio)}</p>
            <TarefaCard
              tarefa={t}
              mostrarSaida={false}
              carregando={pendente}
              onAlternarConclusao={alternar}
              onEditar={editar}
              onExcluir={aoExcluir}
            />
          </div>
        ))}
      </div>
    </>
  )
}
