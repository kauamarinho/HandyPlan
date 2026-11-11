import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Erro } from '../components/ui/Estados'
import { Segmentado } from '../components/ui/Segmentado'
import { useTarefasPeriodo } from '../api/useTarefas'
import { useCorDaTarefa, useMapaDeCores } from '../lib/cores'
import { chaveOcorrencia, formatarHora, inicioDaSemana, inicioDoDia, mesmoDia, paraISODia, somarDias, tarefasDoDia } from '../lib/datas'
import { useEventosStore, type Evento } from '../stores/eventosStore'
import { useUiStore } from '../stores/uiStore'
import type { Tarefa } from '../types'

type Visao = 'mes' | 'semana' | 'dia'

const SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
/** Linhas de compromisso por dia na visão de mês; o que passar disso vira "+N outros". */
const MAX_NO_MES = 2

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * Calendário com os compromissos escritos em cada dia: as tarefas aparecem com um ponto na cor delas,
 * a hora e o título; os eventos, numa faixa colorida. Três visões: mês, semana e dia.
 */
export function Calendario({ className = '' }: { className?: string }) {
  const hoje = inicioDoDia(new Date())
  const [visao, setVisao] = useState<Visao>('mes')
  const [foco, setFoco] = useState(hoje)
  const editar = useUiStore((s) => s.editarTarefa)
  const eventos = useEventosStore((s) => s.eventos)
  const corDe = useCorDaTarefa()
  const corDoConjunto = useMapaDeCores()

  // Dias na tela: 6 semanas (mês), 7 dias (semana) ou 1 (dia)
  const primeiro = visao === 'mes' ? inicioDaSemana(new Date(foco.getFullYear(), foco.getMonth(), 1)) : visao === 'semana' ? inicioDaSemana(foco) : foco
  const quantos = visao === 'mes' ? 42 : visao === 'semana' ? 7 : 1
  // biome-ignore lint/correctness/useExhaustiveDependencies: a data entra pelo valor numérico
  const dias = useMemo(() => Array.from({ length: quantos }, (_, i) => somarDias(primeiro, i)), [primeiro.getTime(), quantos])
  const { data, isError, refetch } = useTarefasPeriodo(paraISODia(dias[0]), paraISODia(dias[dias.length - 1]))

  function mover(n: number) {
    if (visao === 'mes') setFoco(new Date(foco.getFullYear(), foco.getMonth() + n, 1))
    else setFoco(somarDias(foco, n * (visao === 'semana' ? 7 : 1)))
  }

  const titulo =
    visao === 'mes'
      ? maiuscula(foco.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))
      : visao === 'semana'
        ? `${dias[0].toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')} – ${dias[6].toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '')}`
        : maiuscula(foco.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))

  const doDia = (dia: Date) => ({
    tarefas: tarefasDoDia(data ?? [], dia).filter((t) => t.status !== 'CANCELADA'),
    eventos: eventos.filter((e) => mesmoDia(new Date(e.inicio), dia)).sort((a, b) => a.inicio.localeCompare(b.inicio)),
  })

  const faixaEvento = (e: Evento, comHora: boolean) => {
    const cor = corDoConjunto(e.cor)
    return (
      <span
        key={e.id}
        title={`${formatarHora(e.inicio)} · ${e.titulo}`}
        className="block truncate rounded-md px-1.5 py-px text-[12px] font-medium leading-[18px]"
        style={{ backgroundColor: `color-mix(in oklab, ${cor} 22%, transparent)`, color: `color-mix(in oklab, ${cor} 60%, var(--color-slate-900))` }}
      >
        {comHora && <span className="mr-1.5 tabular-nums opacity-80">{formatarHora(e.inicio)}</span>}
        {e.titulo}
      </span>
    )
  }

  const linhaTarefa = (t: Tarefa, comHora: boolean) => (
    <button
      type="button"
      key={chaveOcorrencia(t)}
      onClick={() => editar(t)}
      title={`${formatarHora(t.inicio)} · ${t.titulo}`}
      className={`flex w-full min-w-0 items-center gap-1.5 rounded-md px-1 text-left text-[12px] leading-[18px] transition-colors hover:bg-slate-900/[0.07] ${t.status === 'CONCLUIDA' ? 'opacity-50' : ''}`}
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: corDe(t) }} />
      {comHora && <span className="shrink-0 tabular-nums text-slate-500">{formatarHora(t.inicio)}</span>}
      <span className={`min-w-0 truncate font-medium text-slate-900 ${t.status === 'CONCLUIDA' ? 'line-through' : ''}`}>{t.titulo}</span>
    </button>
  )

  const numeroDoDia = (dia: Date, fora = false) => (
    <span
      className={`inline-flex size-[26px] shrink-0 items-center justify-center rounded-full text-[13px] tabular-nums ${
        mesmoDia(dia, hoje) ? 'bg-brand-600 font-semibold text-[#ffffff]' : fora ? 'text-slate-400' : 'font-medium text-slate-800'
      }`}
    >
      {dia.getDate()}
    </span>
  )

  return (
    <section className={`card @container flex min-h-0 flex-col overflow-hidden ${className}`}>
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-3 pt-3.5">
        {/* Em componentes estreitos o título ocupa a linha inteira e os controles descem */}
        <h2 className="min-w-0 flex-1 basis-full truncate font-serif text-[1.3125rem] leading-7 text-slate-900 @[520px]:basis-0">{titulo}</h2>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => setFoco(hoje)} className="h-8 rounded-lg border border-slate-300 px-2.5 text-[13px] font-medium text-slate-800 transition-colors hover:border-slate-400">
            Hoje
          </button>
          <button type="button" aria-label="Anterior" onClick={() => mover(-1)} className="flex size-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-900/[0.07] hover:text-slate-900">
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <button type="button" aria-label="Próximo" onClick={() => mover(1)} className="flex size-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-900/[0.07] hover:text-slate-900">
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
        <Segmentado
          rotulo="Visão do calendário"
          valor={visao}
          onChange={setVisao}
          opcoes={[
            { valor: 'mes', rotulo: 'Mês' },
            { valor: 'semana', rotulo: 'Semana' },
            { valor: 'dia', rotulo: 'Dia' },
          ]}
          className="shrink-0 [&>div]:rounded-full [&_button]:rounded-full [&_button]:px-2.5 [&_button]:py-1 [&_span]:rounded-full"
        />
      </header>

      {isError ? (
        <div className="p-4">
          <Erro onTentar={() => refetch()} />
        </div>
      ) : visao === 'dia' ? (
        <Dia {...doDia(foco)} linhaTarefa={linhaTarefa} faixaEvento={faixaEvento} />
      ) : (
        <div className={`grid min-h-0 flex-1 grid-cols-7 border-t border-slate-200 ${visao === 'mes' ? 'grid-rows-[auto_repeat(6,minmax(0,1fr))]' : 'grid-rows-[auto_minmax(0,1fr)]'}`}>
          {SEMANA.map((d, i) => (
            <div key={d} className={`border-b border-slate-200 px-2 py-1.5 text-[12px] text-slate-500 ${i ? 'border-l' : ''}`}>
              {d}
            </div>
          ))}
          {dias.map((dia, i) => {
            const fora = visao === 'mes' && dia.getMonth() !== foco.getMonth()
            const { tarefas, eventos: evs } = doDia(dia)
            const todos = [...evs.map((e) => ({ e })), ...tarefas.map((t) => ({ t }))] as ({ e: Evento; t?: undefined } | { t: Tarefa; e?: undefined })[]
            const visiveis = visao === 'mes' ? todos.slice(0, MAX_NO_MES) : todos
            const sobra = todos.length - visiveis.length
            return (
              <div
                key={paraISODia(dia)}
                className={`flex min-h-0 min-w-0 flex-col gap-px border-slate-200 p-1 ${i % 7 ? 'border-l' : ''} ${i >= 7 ? 'border-t' : ''} ${fora ? 'bg-slate-900/[0.035]' : ''} ${
                  visao === 'semana' ? 'overflow-y-auto' : 'overflow-hidden'
                }`}
              >
                <button
                  type="button"
                  aria-label={dia.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  title="Ver o dia"
                  onClick={() => {
                    setFoco(dia)
                    setVisao('dia')
                  }}
                  className="mb-0.5 w-fit rounded-full transition-opacity hover:opacity-70"
                >
                  {numeroDoDia(dia, fora)}
                </button>
                {/* Em componentes estreitos a hora some e fica só o título, para caber */}
                {visiveis.map((x) =>
                  x.e ? (
                    faixaEvento(x.e, false)
                  ) : (
                    <span key={chaveOcorrencia(x.t)} className="contents">
                      <span className="hidden @[560px]:block">{linhaTarefa(x.t, true)}</span>
                      <span className="@[560px]:hidden">{linhaTarefa(x.t, false)}</span>
                    </span>
                  ),
                )}
                {sobra > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFoco(dia)
                      setVisao('dia')
                    }}
                    className="truncate px-1 text-left text-[12px] leading-[18px] text-slate-500 hover:text-slate-900"
                  >
                    +{sobra} {sobra === 1 ? 'outro' : 'outros'}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

/** Visão de um dia: os eventos e as tarefas em lista, com a hora de cada um. */
function Dia({
  tarefas,
  eventos,
  linhaTarefa,
  faixaEvento,
}: {
  tarefas: Tarefa[]
  eventos: Evento[]
  linhaTarefa: (t: Tarefa, comHora: boolean) => React.ReactNode
  faixaEvento: (e: Evento, comHora: boolean) => React.ReactNode
}) {
  if (tarefas.length === 0 && eventos.length === 0)
    return <p className="flex min-h-0 flex-1 items-center justify-center border-t border-slate-200 px-4 text-center text-sm text-slate-500">Nada marcado para este dia.</p>
  return (
    <div className="min-h-0 flex-1 space-y-1 overflow-y-auto border-t border-slate-200 p-3 [&_button]:py-1 [&_button]:text-sm [&_span]:text-sm">
      {eventos.map((e) => faixaEvento(e, true))}
      {tarefas.map((t) => linhaTarefa(t, true))}
    </div>
  )
}
