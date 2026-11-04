import { useMemo, useState } from 'react'
import { useTarefasPeriodo } from '../api/useTarefas'
import { CabecalhoPagina, Carregando, Erro } from '../components/ui/Estados'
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

export default function Agenda() {
  const [semana, setSemana] = useState(() => inicioDaSemana(new Date()))
  const fim = somarDias(semana, 6)
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(paraISODia(semana), paraISODia(fim))
  const editar = useUiStore((s) => s.editarTarefa)
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const hoje = inicioDoDia(new Date())

  const dias = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dia = somarDias(semana, i)
        return { dia, tarefas: tarefasDoDia(data ?? [], dia) }
      }),
    [semana, data],
  )

  const ehSemanaAtual = mesmoDia(semana, inicioDaSemana(new Date()))

  return (
    <>
      <CabecalhoPagina
        titulo="Agenda"
        subtitulo={`${formatarDataCurta(semana)} – ${formatarDataCurta(fim)} de ${fim.getFullYear()}`}
        acao={
          <div className="flex items-center gap-2">
            <button
              className="btn-secondary"
              onClick={() => setSemana(somarDias(semana, -7))}
              aria-label="Semana anterior"
            >
              ←
            </button>
            <button
              className="btn-secondary"
              disabled={ehSemanaAtual}
              onClick={() => setSemana(inicioDaSemana(new Date()))}
            >
              Esta semana
            </button>
            <button
              className="btn-secondary"
              onClick={() => setSemana(somarDias(semana, 7))}
              aria-label="Próxima semana"
            >
              →
            </button>
          </div>
        }
      />

      {isLoading && <Carregando texto="Carregando a semana…" />}
      {isError && <Erro onTentar={() => refetch()} />}

      {!isLoading && !isError && (
        <div className="grid gap-3 md:grid-cols-7">
          {dias.map(({ dia, tarefas }) => {
            const ehHoje = mesmoDia(dia, hoje)
            return (
              <section
                key={paraISODia(dia)}
                className={`card flex flex-col gap-2 p-3 md:min-h-48 ${
                  ehHoje ? 'ring-2 ring-brand-500 dark:ring-brand-400' : ''
                }`}
              >
                <header className="flex items-baseline justify-between md:block">
                  <h2
                    className={`text-sm font-semibold ${
                      ehHoje ? 'text-brand-600 dark:text-brand-400' : ''
                    }`}
                  >
                    {DIAS[dia.getDay()].curto}
                  </h2>
                  <p className="text-xs text-slate-500">{formatarDataCurta(dia)}</p>
                </header>

                {tarefas.length === 0 ? (
                  <button
                    onClick={abrirNova}
                    className="text-left text-xs text-slate-400 hover:text-brand-600"
                  >
                    Livre
                  </button>
                ) : (
                  <ul className="space-y-1.5">
                    {tarefas.map((t) => (
                      <li key={chaveOcorrencia(t)}>
                        <button
                          onClick={() => editar(t)}
                          className={`w-full rounded-lg bg-brand-50 px-2 py-1.5 text-left text-xs transition hover:bg-brand-100 dark:bg-brand-600/20 dark:hover:bg-brand-600/30 ${
                            t.status !== 'PENDENTE' ? 'opacity-60' : ''
                          }`}
                        >
                          <span className="block font-semibold text-brand-700 dark:text-brand-200">
                            {formatarHora(t.inicio)}
                          </span>
                          <span
                            className={`block truncate ${
                              t.status === 'CONCLUIDA' ? 'line-through' : ''
                            }`}
                          >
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
    </>
  )
}
