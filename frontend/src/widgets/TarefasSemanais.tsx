import { BotaoRemoverTarefa } from '../components/BotaoRemoverTarefa'
import { Check, ListTodo, Plus } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { Widget } from '../components/Widget'
import { Carregando, Erro } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import {
  DIAS,
  chaveOcorrencia,
  formatarHora,
  inicioDaSemana,
  inicioDoDia,
  mesmoDia,
  paraISODia,
  somarDias,
  tarefasDoDia,
} from '../lib/datas'
import { useUiStore } from '../stores/uiStore'

/** Semana corrente em colunas por dia, com cartões que se marcam como feitos. É a visão "Semana" das Tarefas. */
export function TarefasSemanais({ className = '', seletor }: { className?: string; seletor?: ReactNode }) {
  const semana = useMemo(() => inicioDaSemana(new Date()), [])
  const fim = somarDias(semana, 6)
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(paraISODia(semana), paraISODia(fim))
  const { alternar, pendente } = useAlternarConclusao()
  const editar = useUiStore((s) => s.editarTarefa)
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const hoje = inicioDoDia(new Date())

  const dias = Array.from({ length: 7 }, (_, i) => {
    const dia = somarDias(semana, i)
    return { dia, tarefas: tarefasDoDia(data ?? [], dia).filter((t) => t.status !== 'CANCELADA') }
  })
  const feitasSemana = dias.reduce((n, d) => n + d.tarefas.filter((t) => t.status === 'CONCLUIDA').length, 0)
  const totalSemana = dias.reduce((n, d) => n + d.tarefas.length, 0)

  return (
    <Widget icone={<ListTodo />} titulo="Tarefas Semanais" subtitulo={`Semana: ${feitasSemana} de ${totalSemana}`} className={className} acao={seletor}>
      {isLoading && <Carregando texto="Carregando…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && (
        <div className="grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 md:grid-cols-7">
          {dias.map(({ dia, tarefas }) => {
            const ehHoje = mesmoDia(dia, hoje)
            const feitas = tarefas.filter((t) => t.status === 'CONCLUIDA').length
            return (
              <section key={paraISODia(dia)} className="flex min-w-0 flex-col gap-1.5 bg-white p-1.5 md:min-h-0">
                <h3 className="py-1 text-center text-[11px] font-medium tracking-wider text-slate-500">
                  {ehHoje ? 'HOJE' : DIAS[dia.getDay()].sigla}{' '}
                  <span
                    className={`ml-0.5 inline-flex size-5 items-center justify-center rounded-full text-[11px] ${
                      ehHoje ? 'bg-blue-600 font-semibold text-white' : 'font-semibold text-slate-700'
                    }`}
                  >
                    {dia.getDate()}
                  </span>
                </h3>
                <div className="flex items-center gap-1.5 px-0.5">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full bg-blue-600"
                      style={{ width: `${tarefas.length ? (feitas / tarefas.length) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="text-[10px] tabular-nums text-slate-400">
                    {tarefas.length ? `${feitas}/${tarefas.length}` : '–'}
                  </span>
                </div>
                {tarefas.map((t) => {
                  const feita = t.status === 'CONCLUIDA'
                  return (
                    <div key={chaveOcorrencia(t)} className="group rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs">
                      <div className="flex items-center justify-between gap-1">
                        <button type="button"
                          disabled={pendente}
                          onClick={() => alternar(t)}
                          aria-label={feita ? 'Reabrir tarefa' : 'Concluir tarefa'}
                          className={`flex size-4 shrink-0 items-center justify-center rounded-full border text-[9px] ${
                            feita ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 text-transparent hover:border-blue-500'
                          }`}
                        >
                          <Check aria-hidden className="size-3" strokeWidth={3} />
                        </button>
                        <span className="ml-auto tabular-nums text-slate-500">{formatarHora(t.inicio)}</span>
                        <BotaoRemoverTarefa tarefa={t} className="-mr-1" />
                      </div>
                      <button type="button"
                        onClick={() => editar(t)}
                        className={`mt-1 block w-full truncate text-left font-medium ${feita ? 'text-slate-400 line-through' : ''}`}
                      >
                        {t.titulo}
                      </button>
                    </div>
                  )
                })}
                <button type="button" onClick={abrirNova} className="rounded-lg py-1 text-center text-xs text-slate-400 hover:bg-blue-50 hover:text-blue-600">
                  <Plus aria-hidden className="inline size-3" /> Adicionar
                </button>
              </section>
            )
          })}
        </div>
      )}
    </Widget>
  )
}
