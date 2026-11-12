import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Columns3, Grid3x3, LayoutGrid, List, RectangleVertical, Rows3, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Erro } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import { useCorDaTarefa, useMapaDeCores } from '../lib/cores'
import { useTransicaoPeriodo } from '../lib/useTransicaoPeriodo'
import { chaveOcorrencia, formatarHora, inicioDaSemana, inicioDoDia, mesmoDia, paraISODia, somarDias, tarefasDoDia } from '../lib/datas'
import { useCalendarioStore, useFocoDaGuia, VISOES, type Visao } from '../stores/calendarioStore'
import { useEventosStore, type Evento } from '../stores/eventosStore'
import { useUiStore } from '../stores/uiStore'
import type { Tarefa } from '../types'
import { VisaoLista, VisaoMeses } from './CalendarioVisoes'

/** As visões que o usuário escolhe no ícone do cabeçalho: cada widget de calendário guarda a sua. */
const OPCOES: Record<Visao, { rotulo: string; Icone: LucideIcon }> = {
  dia: { rotulo: 'Dia', Icone: RectangleVertical },
  semana: { rotulo: 'Semana', Icone: Columns3 },
  mes: { rotulo: 'Mês', Icone: Grid3x3 },
  trimestre: { rotulo: 'Trimestre', Icone: Rows3 },
  ano: { rotulo: 'Ano', Icone: LayoutGrid },
  lista: { rotulo: 'Lista', Icone: List },
}
/** Quantos dias a lista mostra a partir do dia em foco */
const DIAS_DA_LISTA = 60

const SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
/** Altura de uma linha de compromisso e do número do dia, em px (para calcular quantas cabem). */
const ALTURA_LINHA = 19
const ALTURA_NUMERO = 30

/**
 * Como os compromissos aparecem em cada dia, conforme o tamanho da célula:
 * "completo" (hora e título), "titulo" (só o título) ou "pontos" (uma bolinha colorida por compromisso).
 */
type Densidade = 'completo' | 'titulo' | 'pontos'

/** Mede uma caixa e acompanha os redimensionamentos. */
function useTamanho<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [tamanho, setTamanho] = useState({ largura: 0, altura: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new ResizeObserver(([e]) => setTamanho({ largura: e.contentRect.width, altura: e.contentRect.height }))
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return [ref, tamanho] as const
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * Calendário com os compromissos escritos em cada dia: as tarefas aparecem com um ponto na cor delas,
 * a hora e o título; os eventos, numa faixa colorida. Três visões: mês, semana e dia.
 */
export function Calendario({ className = '', widgetId = 'calendario', visaoInicial = 'mes' }: { className?: string; widgetId?: string; /** Visão enquanto a pessoa não escolheu outra */ visaoInicial?: Visao }) {
  const hoje = inicioDoDia(new Date())
  const visao = useCalendarioStore((s) => s.porWidget[widgetId]) ?? visaoInicial
  const setVisao = (v: Visao) => useCalendarioStore.getState().definir(widgetId, v)
  const [foco, setFoco] = useFocoDaGuia(widgetId)
  const editar = useUiStore((s) => s.editarTarefa)
  const eventos = useEventosStore((s) => s.eventos)
  const corDe = useCorDaTarefa()
  const corDoConjunto = useMapaDeCores()

  // Dias na tela: 6 semanas (mês), 7 dias (semana) ou 1 (dia)
  const primeiro = visao === 'mes' ? inicioDaSemana(new Date(foco.getFullYear(), foco.getMonth(), 1)) : visao === 'semana' ? inicioDaSemana(foco) : foco
  const quantos = visao === 'mes' ? 42 : visao === 'semana' ? 7 : 1
  // biome-ignore lint/correctness/useExhaustiveDependencies: a data entra pelo valor numérico
  const dias = useMemo(() => Array.from({ length: quantos }, (_, i) => somarDias(primeiro, i)), [primeiro.getTime(), quantos])
  // O período buscado depende da visão: a grade, o trimestre, o ano inteiro ou os próximos dias da lista
  const trimestreInicial = Math.floor(foco.getMonth() / 3) * 3
  const [de, ate] =
    visao === 'ano'
      ? [new Date(foco.getFullYear(), 0, 1), new Date(foco.getFullYear(), 11, 31)]
      : visao === 'trimestre'
        ? [new Date(foco.getFullYear(), trimestreInicial, 1), new Date(foco.getFullYear(), trimestreInicial + 3, 0)]
        : visao === 'lista'
          ? [foco, somarDias(foco, DIAS_DA_LISTA - 1)]
          : [dias[0], dias[dias.length - 1]]
  const { data, isError, refetch } = useTarefasPeriodo(paraISODia(de), paraISODia(ate))
  const corpo = useTransicaoPeriodo<HTMLDivElement>(de.getTime())

  // O conteúdo de cada dia acompanha o tamanho do componente: diminuir o calendário troca o texto por bolinhas
  const [grade, tamanhoGrade] = useTamanho<HTMLDivElement>()
  const linhas = visao === 'mes' ? 6 : 1
  const celula = { largura: tamanhoGrade.largura / 7, altura: (tamanhoGrade.altura - 30) / linhas }
  const densidade: Densidade = celula.largura >= 110 ? 'completo' : celula.largura >= 64 && celula.altura >= ALTURA_NUMERO + ALTURA_LINHA ? 'titulo' : 'pontos'
  // Quantas linhas de compromisso cabem abaixo do número (na semana a coluna rola, então cabem todas)
  const cabem = visao === 'semana' ? Number.POSITIVE_INFINITY : Math.max(0, Math.floor((celula.altura - ALTURA_NUMERO) / ALTURA_LINHA))

  function mover(n: number) {
    if (visao === 'mes') setFoco(new Date(foco.getFullYear(), foco.getMonth() + n, 1))
    else if (visao === 'trimestre') setFoco(new Date(foco.getFullYear(), foco.getMonth() + 3 * n, 1))
    else if (visao === 'ano') setFoco(new Date(foco.getFullYear() + n, foco.getMonth(), 1))
    else if (visao === 'lista') setFoco(somarDias(foco, 30 * n))
    else setFoco(somarDias(foco, n * (visao === 'semana' ? 7 : 1)))
  }

  const titulo =
    visao === 'mes'
      ? maiuscula(foco.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))
      : visao === 'ano'
        ? String(foco.getFullYear())
        : visao === 'trimestre'
          ? `${trimestreInicial / 3 + 1}º trimestre de ${foco.getFullYear()}`
          : visao === 'lista'
            ? `${foco.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')} – ${ate.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '')}`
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

  const numeroDoDia = (dia: Date, fora = false, pequeno = false) => (
    <span
      className={`inline-flex ${pequeno ? 'size-5 text-[11px]' : 'size-[26px] text-[13px]'} shrink-0 items-center justify-center rounded-full tabular-nums ${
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
        <MenuVisoes visao={visao} aoEscolher={setVisao} />
      </header>

      <div ref={corpo} className="flex min-h-0 flex-1 flex-col">
      {isError ? (
        <div className="p-4">
          <Erro onTentar={() => refetch()} />
        </div>
      ) : visao === 'ano' || visao === 'trimestre' ? (
        <VisaoMeses
          ano={foco.getFullYear()}
          mesInicial={visao === 'ano' ? 0 : trimestreInicial}
          quantos={visao === 'ano' ? 12 : 3}
          tarefas={data ?? []}
          eventos={eventos}
          hoje={hoje}
          corDe={corDe}
          corDoConjunto={corDoConjunto}
          irParaDia={(d) => {
            setFoco(d)
            setVisao('dia')
          }}
          editar={editar}
        />
      ) : visao === 'lista' ? (
        <VisaoLista
          de={foco}
          dias={DIAS_DA_LISTA}
          tarefas={data ?? []}
          eventos={eventos}
          hoje={hoje}
          corDe={corDe}
          corDoConjunto={corDoConjunto}
          irParaDia={(d) => {
            setFoco(d)
            setVisao('dia')
          }}
          editar={editar}
        />
      ) : visao === 'dia' ? (
        <Dia {...doDia(foco)} linhaTarefa={linhaTarefa} faixaEvento={faixaEvento} />
      ) : (
        <div ref={grade} className={`grid min-h-0 flex-1 grid-cols-7 border-t border-slate-200 ${visao === 'mes' ? 'grid-rows-[auto_repeat(6,minmax(0,1fr))]' : 'grid-rows-[auto_minmax(0,1fr)]'}`}>
          {SEMANA.map((d, i) => (
            <div key={d} className={`border-b border-slate-200 px-2 py-1.5 text-[12px] text-slate-500 ${i ? 'border-l' : ''}`}>
              {celula.largura < 40 ? d.charAt(0) : d}
            </div>
          ))}
          {dias.map((dia, i) => {
            const fora = visao === 'mes' && dia.getMonth() !== foco.getMonth()
            const { tarefas, eventos: evs } = doDia(dia)
            const todos = [...evs.map((e) => ({ e })), ...tarefas.map((t) => ({ t }))] as ({ e: Evento; t?: undefined } | { t: Tarefa; e?: undefined })[]
            // Se não couberem todos, a última linha vira o "+N outros"
            const visiveis = todos.length <= cabem ? todos : todos.slice(0, Math.max(0, cabem - 1))
            const sobra = todos.length - visiveis.length
            // Se o dia só teria espaço para o "+N", as bolinhas dizem mais: uma por compromisso
            const emPontos = densidade === 'pontos' || (sobra > 0 && visiveis.length === 0)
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
                  {numeroDoDia(dia, fora, densidade === 'pontos')}
                </button>
                {emPontos ? (
                  // Pequeno demais para texto: uma bolinha por compromisso, na cor dele
                  todos.length > 0 && (
                    <button
                      type="button"
                      aria-label={`${todos.length} ${todos.length === 1 ? 'compromisso' : 'compromissos'}: ver o dia`}
                      title={todos.map((x) => (x.e ? x.e.titulo : `${formatarHora(x.t.inicio)} · ${x.t.titulo}`)).join(' · ')}
                      onClick={() => {
                        setFoco(dia)
                        setVisao('dia')
                      }}
                      className="flex min-h-0 flex-wrap content-start gap-[3px] px-0.5"
                    >
                      {todos.slice(0, 6).map((x) => (
                        <span
                          key={x.e ? x.e.id : chaveOcorrencia(x.t)}
                          className={`size-1.5 shrink-0 rounded-full ${x.t?.status === 'CONCLUIDA' ? 'opacity-40' : ''}`}
                          style={{ backgroundColor: x.e ? corDoConjunto(x.e.cor) : corDe(x.t) }}
                        />
                      ))}
                    </button>
                  )
                ) : (
                  <>
                    {visiveis.map((x) => (x.e ? faixaEvento(x.e, densidade === 'completo') : linhaTarefa(x.t, densidade === 'completo')))}
                    {sobra > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setFoco(dia)
                          setVisao('dia')
                        }}
                        className="truncate px-1 text-left text-[12px] leading-[18px] text-slate-500 hover:text-slate-900"
                      >
                        +{sobra} {densidade === 'completo' ? (sobra === 1 ? 'outro' : 'outros') : ''}
                      </button>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
      </div>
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

/** O ícone do cabeçalho: mostra a visão atual e abre a lista de todas as visões. */
function MenuVisoes({ visao, aoEscolher }: { visao: Visao; aoEscolher: (v: Visao) => void }) {
  const atual = OPCOES[visao]
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        aria-label={`Visão do calendário: ${atual.rotulo}`}
        title="Mudar a visão do calendário"
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-slate-300 px-2.5 text-[13px] font-medium text-slate-800 transition-colors hover:border-slate-400 data-[state=open]:border-slate-400 data-[state=open]:bg-slate-900/5"
      >
        <atual.Icone aria-hidden className="size-4" />
        <span className="@max-[360px]:hidden">{atual.rotulo}</span>
        <ChevronDown aria-hidden className="size-3.5 text-slate-500" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} collisionPadding={12} className="surgir z-[60] w-52 rounded-2xl border border-slate-300 bg-white p-1.5 shadow-[var(--shell-sombra)]">
          {VISOES.map((v) => {
            const { rotulo, Icone } = OPCOES[v]
            return (
              <Popover.Close
                key={v}
                onClick={() => aoEscolher(v)}
                aria-current={v === visao ? 'true' : undefined}
                className="flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-900/5 hover:text-slate-900"
              >
                <Icone aria-hidden className="size-[18px] shrink-0 text-slate-600" />
                <span className="flex-1">{rotulo}</span>
                {v === visao && <Check aria-hidden className="size-4 text-brand-600" />}
              </Popover.Close>
            )
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
