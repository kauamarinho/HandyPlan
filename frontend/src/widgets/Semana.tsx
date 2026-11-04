import { useMemo, useState } from 'react'
import { Widget, BotaoIcone } from '../components/Widget'
import { Carregando, Erro } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import {
  DIAS,
  chaveOcorrencia,
  formatarDataCurta,
  formatarHora,
  inicioDaSemana,
  inicioDoDia,
  mesmoDia,
  paraISODia,
  somarDias,
  tarefasDoDia,
} from '../lib/datas'
import { useUiStore } from '../stores/uiStore'

/** Visão da semana (segunda a domingo) com navegação entre semanas. */
export function Semana() {
  const [semana, setSemana] = useState(() => inicioDaSemana(new Date()))
  const fim = somarDias(semana, 6)
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(paraISODia(semana), paraISODia(fim))
  const editar = useUiStore((s) => s.editarTarefa)
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const hoje = inicioDoDia(new Date())
  const ehSemanaAtual = mesmoDia(semana, inicioDaSemana(new Date()))

  const dias = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dia = somarDias(semana, i)
        return { dia, tarefas: tarefasDoDia(data ?? [], dia) }
      }),
    [semana, data],
  )

  return (
    <Widget
      icone="🗓️"
      titulo="Semana"
      subtitulo={`${formatarDataCurta(semana)} – ${formatarDataCurta(fim)} de ${fim.getFullYear()}`}
      className="min-h-72"
      acao={
        <>
          <BotaoIcone rotulo="Semana anterior" onClick={() => setSemana(somarDias(semana, -7))}>
            ‹
          </BotaoIcone>
          <button
            disabled={ehSemanaAtual}
            onClick={() => setSemana(inicioDaSemana(new Date()))}
            className="rounded-lg px-2 py-1 text-xs hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"
          >
            Esta semana
          </button>
          <BotaoIcone rotulo="Próxima semana" onClick={() => setSemana(somarDias(semana, 7))}>
            ›
          </BotaoIcone>
        </>
      }
    >
      {isLoading && <Carregando texto="Carregando a semana…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && (
        <div className="grid gap-2 md:grid-cols-7">
          {dias.map(({ dia, tarefas }) => {
            const ehHoje = mesmoDia(dia, hoje)
            return (
              <section
                key={paraISODia(dia)}
                className={`flex flex-col gap-1.5 rounded-xl border p-2 md:min-h-40 ${
                  ehHoje ? 'border-brand-500' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <header className="flex items-baseline justify-between md:block">
                  <h3 className={`text-sm font-semibold ${ehHoje ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                    {DIAS[dia.getDay()].curto}
                  </h3>
                  <p className="text-xs text-slate-500">{formatarDataCurta(dia)}</p>
                </header>
                {tarefas.length === 0 ? (
                  <button onClick={abrirNova} className="text-left text-xs text-slate-400 hover:text-brand-600">
                    Livre
                  </button>
                ) : (
                  <ul className="space-y-1">
                    {tarefas.map((t) => (
                      <li key={chaveOcorrencia(t)}>
                        <button
                          onClick={() => editar(t)}
                          className={`w-full rounded-lg bg-brand-500/15 px-2 py-1 text-left text-xs transition hover:bg-brand-500/25 ${
                            t.status !== 'PENDENTE' ? 'opacity-60' : ''
                          }`}
                        >
                          <span className="block font-semibold text-brand-700 dark:text-brand-200">
                            {formatarHora(t.inicio)}
                          </span>
                          <span className={`block truncate ${t.status === 'CONCLUIDA' ? 'line-through' : ''}`}>
                            {t.titulo}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}
    </Widget>
  )
}
