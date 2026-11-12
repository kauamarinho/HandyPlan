import { BotaoRemoverTarefa } from '../components/BotaoRemoverTarefa'
import { CalendarRange, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { Widget, BotaoIcone } from '../components/Widget'
import { Carregando, Erro } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import { useAgora } from '../lib/useAgora'
import { useTransicaoPeriodo } from '../lib/useTransicaoPeriodo'
import {
  DIAS,
  chaveOcorrencia,
  fimDaTarefa,
  formatarDataCurta,
  formatarHora,
  inicioDaSemana,
  inicioDoDia,
  mesmoDia,
  paraISODia,
  somarDias,
  tarefasDoDia,
} from '../lib/datas'
import { useFocoDaGuia } from '../stores/calendarioStore'
import { useUiStore } from '../stores/uiStore'
import { useCorDaTarefa } from '../lib/cores'
import type { Tarefa } from '../types'

/** Programação semanal (segunda a domingo): blocos de horário por dia. */
export function Semana({ className = '', widgetId = 'programacao' }: { className?: string; widgetId?: string }) {
  // A semana segue a data em foco da guia: navegar aqui ou num calendário da mesma guia move os dois
  const [foco, setSemana] = useFocoDaGuia(widgetId)
  const semana = useMemo(() => inicioDaSemana(foco), [foco])
  const transicao = useTransicaoPeriodo<HTMLDivElement>(semana.getTime())
  const fim = somarDias(semana, 6)
  const { data, isLoading, isError, refetch } = useTarefasPeriodo(paraISODia(semana), paraISODia(fim))
  const editar = useUiStore((s) => s.editarTarefa)
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const agora = useAgora(1000 * 30)
  const corDe = useCorDaTarefa()
  const hoje = inicioDoDia(agora)
  const ehSemanaAtual = mesmoDia(semana, inicioDaSemana(agora))

  const dias = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dia = somarDias(semana, i)
        return { dia, tarefas: tarefasDoDia(data ?? [], dia).filter((t) => t.status !== 'CANCELADA') }
      }),
    [semana, data],
  )

  const emAndamento = (t: Tarefa) => t.status === 'PENDENTE' && new Date(t.inicio) <= agora && agora < fimDaTarefa(t)
  const atual = (data ?? []).find(emAndamento)

  return (
    <Widget
      icone={<CalendarRange />}
      titulo="Programação Semanal"
      subtitulo={
        atual
          ? `Agora: ${atual.titulo}`
          : `${formatarDataCurta(semana)} – ${formatarDataCurta(fim)} de ${fim.getFullYear()}`
      }
      className={className}
      acao={
        <>
          <BotaoIcone rotulo="Semana anterior" onClick={() => setSemana(somarDias(semana, -7))}>
            <ChevronLeft aria-hidden className="size-4" />
          </BotaoIcone>
          <button type="button"
            disabled={ehSemanaAtual}
            onClick={() => setSemana(inicioDaSemana(new Date()))}
            className="rounded-lg px-2 py-1 text-xs text-slate-600 hover:bg-blue-50 disabled:opacity-40"
          >
            Esta semana
          </button>
          <BotaoIcone rotulo="Próxima semana" onClick={() => setSemana(somarDias(semana, 7))}>
            <ChevronRight aria-hidden className="size-4" />
          </BotaoIcone>
          <BotaoIcone rotulo="Nova tarefa" onClick={abrirNova}>
            <Plus aria-hidden className="size-4" />
          </BotaoIcone>
        </>
      }
    >
      {isLoading && <Carregando texto="Carregando a semana…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && (
        <div ref={transicao} className="grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 md:grid-cols-7">
          {dias.map(({ dia, tarefas }) => {
            const ehHoje = mesmoDia(dia, hoje)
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
                {tarefas.map((t) => {
                  const agoraMesmo = emAndamento(t)
                  return (
                    <div
                      key={chaveOcorrencia(t)}
                      style={{ backgroundColor: `${corDe(t)}26`, borderLeftColor: corDe(t), outlineColor: corDe(t) }}
                      className={`group relative rounded-lg border-l-4 transition hover:brightness-95 ${
                        agoraMesmo ? 'outline-2 outline-offset-1' : ''
                      } ${t.status === 'CONCLUIDA' ? 'opacity-60' : ''}`}
                    >
                      <button type="button" onClick={() => editar(t)} className="block w-full px-2.5 py-2 pr-6 text-left">
                      <span className="block text-[11px] opacity-80">
                        {formatarHora(t.inicio)}–{formatarHora(fimDaTarefa(t))}
                      </span>
                      <span className={`block truncate text-sm font-semibold ${t.status === 'CONCLUIDA' ? 'line-through' : ''}`}>
                        {t.titulo}
                      </span>
                      {agoraMesmo && (
                        <span className="mt-1 inline-block rounded px-1.5 py-px text-[10px] font-bold text-white" style={{ backgroundColor: corDe(t) }}>AGORA</span>
                      )}
                      </button>
                      <BotaoRemoverTarefa tarefa={t} className="absolute right-1 top-1" />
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
