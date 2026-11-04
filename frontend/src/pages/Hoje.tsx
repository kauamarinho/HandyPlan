import { useMemo } from 'react'
import { useTarefasHoje } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import { TarefaCard } from '../components/TarefaCard'
import { CabecalhoPagina, Carregando, Erro, Vazio } from '../components/ui/Estados'
import { chaveOcorrencia, formatarDataLonga } from '../lib/datas'
import { useUiStore } from '../stores/uiStore'

export default function Hoje() {
  const { data, isLoading, isError, refetch } = useTarefasHoje()
  const { alternar, pendente } = useAlternarConclusao()
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const editar = useUiStore((s) => s.editarTarefa)

  const tarefas = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status !== 'CANCELADA')
        .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime()),
    [data],
  )

  // Próxima = primeira pendente que ainda não terminou
  const proxima = useMemo(() => {
    const agora = Date.now()
    return tarefas.find(
      (t) => t.status === 'PENDENTE' && new Date(t.inicio).getTime() + t.duracaoMin * 60000 > agora,
    )
  }, [tarefas])

  const concluidas = tarefas.filter((t) => t.status === 'CONCLUIDA').length

  return (
    <>
      <CabecalhoPagina
        titulo="Hoje"
        subtitulo={
          tarefas.length
            ? `${formatarDataLonga(new Date())} · ${concluidas} de ${tarefas.length} concluídas`
            : formatarDataLonga(new Date())
        }
        acao={
          <button className="btn-primary" onClick={abrirNova}>
            + Nova tarefa
          </button>
        }
      />

      {isLoading && <Carregando texto="Carregando suas tarefas…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && tarefas.length === 0 && (
        <Vazio
          icone="🌤️"
          titulo="Nada planejado para hoje"
          texto="Adicione uma tarefa para começar a organizar o seu dia."
          acao={
            <button className="btn-primary" onClick={abrirNova}>
              + Nova tarefa
            </button>
          }
        />
      )}

      {tarefas.length > 0 && (
        <ol className="relative space-y-4 border-l-2 border-slate-200 pl-6 dark:border-slate-800">
          {tarefas.map((t) => {
            const destaque = proxima ? t === proxima : false
            return (
              <li key={chaveOcorrencia(t)} className="relative">
                <span
                  aria-hidden
                  className={`absolute -left-[33px] top-5 size-3.5 rounded-full border-2 ${
                    t.status === 'CONCLUIDA'
                      ? 'border-emerald-500 bg-emerald-500'
                      : destaque
                        ? 'border-brand-600 bg-brand-600 ring-4 ring-brand-200 dark:ring-brand-600/30'
                        : 'border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-950'
                  }`}
                />
                <TarefaCard
                  tarefa={t}
                  destaque={destaque}
                  carregando={pendente}
                  onAlternarConclusao={alternar}
                  onEditar={editar}
                />
              </li>
            )
          })}
        </ol>
      )}
    </>
  )
}
