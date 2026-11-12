import { useEffect, useMemo, useRef } from 'react'
import { chaveOcorrencia, formatarHora, mesmoDia, paraISODia, somarDias, tarefasDoDia } from '../lib/datas'
import type { Evento } from '../stores/eventosStore'
import type { Tarefa } from '../types'

/*
 * Visões do calendário que não são uma grade de dias: os meses em miniatura (trimestre e ano)
 * e a lista vertical dos dias, que rola como um carrossel.
 */

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export interface PropsVisao {
  tarefas: Tarefa[]
  eventos: Evento[]
  hoje: Date
  corDe: (t: Tarefa) => string
  corDoConjunto: (hex: string) => string
  /** Abre um dia na visão de dia */
  irParaDia: (dia: Date) => void
  editar: (t: Tarefa) => void
}

const ativas = (tarefas: Tarefa[], dia: Date) => tarefasDoDia(tarefas, dia).filter((t) => t.status !== 'CANCELADA')
const eventosDo = (eventos: Evento[], dia: Date) => eventos.filter((e) => mesmoDia(new Date(e.inicio), dia)).sort((a, b) => a.inicio.localeCompare(b.inicio))

/** Segunda-feira da semana de uma data. */
const segunda = (d: Date) => {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7))
  return r
}

/** Um mês em miniatura: os dias que têm compromisso ganham um fundo, mais forte quanto mais compromissos. */
function MesMini({ ano, mes, tarefas, eventos, hoje, irParaDia }: PropsVisao & { ano: number; mes: number }) {
  const primeiro = segunda(new Date(ano, mes, 1))
  const dias = Array.from({ length: 42 }, (_, i) => somarDias(primeiro, i))
  // Só mostra a sexta semana se o mês chegar até ela
  const semanas = dias[35].getMonth() === mes ? 6 : 5
  const visiveis = dias.slice(0, semanas * 7)
  return (
    <section className="min-w-0">
      <h3 className="px-1 pb-1.5 text-[0.9375rem] font-semibold text-slate-900">{maiuscula(new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long' }))}</h3>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-500">
        {LETRAS.map((l, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: letras fixas
          <span key={i} className="py-1">
            {l}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 text-center text-[12.5px] tabular-nums">
        {visiveis.map((d) => {
          const fora = d.getMonth() !== mes
          const itens = fora ? 0 : ativas(tarefas, d).length + eventosDo(eventos, d).length
          const eHoje = mesmoDia(d, hoje)
          return (
            <button
              key={paraISODia(d)}
              type="button"
              disabled={fora}
              onClick={() => irParaDia(d)}
              aria-label={`${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}${itens ? `, ${itens} ${itens === 1 ? 'compromisso' : 'compromissos'}` : ''}`}
              className={`relative m-px flex aspect-square items-center justify-center rounded-md transition-colors ${
                fora ? 'text-slate-400/60' : 'text-slate-800 hover:bg-slate-900/10'
              } ${eHoje ? 'font-bold ring-1 ring-brand-500' : ''}`}
              style={itens ? { backgroundColor: `color-mix(in oklab, var(--color-brand-500) ${Math.min(14 + itens * 14, 48)}%, transparent)` } : undefined}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** Vários meses em miniatura: três (trimestre) ou os doze (ano), rolando se não couberem. */
export function VisaoMeses({ ano, mesInicial, quantos, ...resto }: PropsVisao & { ano: number; mesInicial: number; quantos: 3 | 12 }) {
  return (
    <div className={`grid min-h-0 flex-1 gap-x-5 gap-y-4 overflow-y-auto border-t border-slate-200 p-4 ${quantos === 3 ? 'grid-cols-1 @[480px]:grid-cols-3' : 'grid-cols-1 @[360px]:grid-cols-2 @[620px]:grid-cols-3 @[860px]:grid-cols-4'}`}>
      {Array.from({ length: quantos }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: os meses vêm em sequência fixa a partir do mês inicial
        <MesMini key={`${ano}-${mesInicial + i}`} ano={ano} mes={mesInicial + i} {...resto} />
      ))}
    </div>
  )
}

/**
 * A agenda em lista: uma faixa de dias no alto (só os que têm compromisso) e, abaixo, cada dia com o nome e os
 * seus compromissos, num carrossel vertical que rola e encaixa dia a dia.
 */
export function VisaoLista({ de, dias, tarefas, eventos, hoje, corDe, corDoConjunto, editar }: PropsVisao & { de: Date; dias: number }) {
  const lista = useRef<HTMLDivElement>(null)
  const todos = useMemo(
    () =>
      Array.from({ length: dias }, (_, i) => somarDias(de, i))
        .map((dia) => ({ dia, tarefas: ativas(tarefas, dia), eventos: eventosDo(eventos, dia) }))
        .filter((d) => d.tarefas.length + d.eventos.length > 0),
    [de, dias, tarefas, eventos],
  )
  // Ao trocar de período a lista volta ao começo
  const chave = de.getTime()
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando o início do período muda
  useEffect(() => {
    if (lista.current) lista.current.scrollTop = 0
  }, [chave])

  function rolarPara(dia: Date) {
    lista.current?.querySelector(`[data-dia="${paraISODia(dia)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const chip = (cor: string, quando: string, titulo: string, riscado: boolean, aoClicar?: () => void) => {
    const conteudo = (
      <>
        <span className="tabular-nums opacity-75">{quando}</span>
        <span className={`min-w-0 truncate font-medium ${riscado ? 'line-through opacity-70' : ''}`}>{titulo}</span>
      </>
    )
    const estilo = { backgroundColor: `color-mix(in oklab, ${cor} 24%, transparent)`, color: `color-mix(in oklab, ${cor} 55%, var(--color-slate-900))` }
    const classe = 'flex max-w-full items-center gap-2 rounded-lg px-2.5 py-1 text-left text-[13px]'
    return aoClicar ? (
      <button type="button" onClick={aoClicar} className={`${classe} transition-[filter] hover:brightness-110`} style={estilo}>
        {conteudo}
      </button>
    ) : (
      <span className={classe} style={estilo}>
        {conteudo}
      </span>
    )
  }

  if (todos.length === 0)
    return <p className="flex min-h-0 flex-1 items-center justify-center border-t border-slate-200 px-4 text-center text-sm text-slate-500">Nada marcado para os próximos dias.</p>

  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-slate-200">
      {/* faixa de dias com compromisso */}
      <div className="flex shrink-0 gap-1 overflow-x-auto px-3 py-2.5 [scrollbar-width:none]">
        {todos.map(({ dia, tarefas: ts, eventos: es }) => (
          <button
            key={paraISODia(dia)}
            type="button"
            onClick={() => rolarPara(dia)}
            className="flex w-[52px] shrink-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors hover:bg-slate-900/[0.07]"
          >
            <span className="text-[11px] font-semibold uppercase text-slate-500">{dia.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
            <span className={`flex size-7 items-center justify-center rounded-full text-[15px] font-semibold tabular-nums ${mesmoDia(dia, hoje) ? 'bg-brand-600 text-[#ffffff]' : 'text-slate-900'}`}>{dia.getDate()}</span>
            <span className="flex h-1 w-full gap-px overflow-hidden rounded-full">
              {[...es.map((e) => corDoConjunto(e.cor)), ...ts.map(corDe)].slice(0, 4).map((c, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: marcas só de enfeite
                <span key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
              ))}
            </span>
          </button>
        ))}
      </div>

      {/* os dias, em lista vertical que encaixa */}
      <div ref={lista} className="min-h-0 flex-1 snap-y snap-proximity overflow-y-auto border-t border-slate-200">
        {todos.map(({ dia, tarefas: ts, eventos: es }) => (
          <section key={paraISODia(dia)} data-dia={paraISODia(dia)} className="snap-start border-b border-slate-200 px-4 py-3 last:border-b-0">
            <h3 className="mb-2 flex items-baseline gap-2 text-[13px]">
              <span className="font-bold uppercase text-slate-900">{dia.toLocaleDateString('pt-BR', { weekday: 'long' })}</span>
              <span className="tabular-nums text-slate-500">{dia.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
              {mesmoDia(dia, hoje) && <span className="rounded-full bg-brand-600 px-2 py-px text-[10px] font-semibold text-[#ffffff]">Hoje</span>}
            </h3>
            <div className="flex flex-col items-start gap-1.5">
              {es.map((e) => <span key={e.id} className="contents">{chip(corDoConjunto(e.cor), formatarHora(e.inicio), e.titulo, false)}</span>)}
              {ts.map((t) => <span key={chaveOcorrencia(t)} className="contents">{chip(corDe(t), formatarHora(t.inicio), t.titulo, t.status === 'CONCLUIDA', () => editar(t))}</span>)}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
