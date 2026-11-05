import * as Popover from '@radix-ui/react-popover'
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { DayPicker } from 'react-day-picker'
import { ptBR } from 'react-day-picker/locale/pt-BR'
import { paraISODia, somarDias } from '../../lib/datas'

/*
 * Seletores de data e hora do design system, no lugar dos nativos (<input type="date|time|datetime-local">),
 * que mudam de cara em cada navegador e não seguem o tema. Os valores continuam sendo as mesmas strings
 * dos inputs nativos ("2026-11-05", "18:00", "2026-11-05T18:00"), então os formulários não mudam.
 */

// ---------- conversões ----------

const paraData = (iso: string): Date | undefined => {
  const [a, m, d] = iso.split('-').map(Number)
  return a && m && d ? new Date(a, m - 1, d) : undefined
}
const duas = (n: number) => String(n).padStart(2, '0')
const separarHora = (hhmm: string): [number, number] => {
  const [h, m] = hhmm.split(':').map(Number)
  return [Number.isFinite(h) ? h : 9, Number.isFinite(m) ? m : 0]
}

const formatoData = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const formatarData = (d: Date | undefined) => (d ? formatoData.format(d).replace(/\./g, '') : 'Escolha a data')

// ---------- peças compartilhadas ----------

function Gatilho({ icone, texto, invalido, ...props }: { icone: ReactNode; texto: string; invalido?: boolean } & Popover.PopoverTriggerProps) {
  return (
    <Popover.Trigger
      type="button"
      aria-invalid={invalido || undefined}
      className="input group flex items-center gap-2.5 text-left transition hover:border-slate-400 data-[state=open]:border-brand-500 data-[state=open]:outline-2 data-[state=open]:outline-brand-500/30 aria-[invalid]:border-red-500"
      {...props}
    >
      <span aria-hidden className="flex text-slate-400 transition group-data-[state=open]:text-brand-600 [&>svg]:size-4">
        {icone}
      </span>
      <span className="min-w-0 flex-1 truncate first-letter:uppercase">{texto}</span>
    </Popover.Trigger>
  )
}

function Painel({ children, largura }: { children: ReactNode; largura?: string }) {
  return (
    <Popover.Portal>
      <Popover.Content
        align="start"
        sideOffset={8}
        collisionPadding={12}
        className={`surgir z-[60] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-900/10 outline-none ${largura ?? ''}`}
      >
        {children}
      </Popover.Content>
    </Popover.Portal>
  )
}

function Atalhos({ itens }: { itens: { rotulo: string; acao: () => void; ativo?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {itens.map((i) => (
        <button
          key={i.rotulo}
          type="button"
          onClick={i.acao}
          className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
            i.ativo
              ? 'border-brand-500 bg-brand-50 text-brand-700'
              : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          {i.rotulo}
        </button>
      ))}
    </div>
  )
}

function Seta({ orientation }: { orientation?: 'left' | 'right' | 'up' | 'down' }) {
  return orientation === 'left' ? <ChevronLeft aria-hidden className="size-4" /> : <ChevronRight aria-hidden className="size-4" />
}

function Calendario({ data, aoEscolher }: { data: Date | undefined; aoEscolher: (d: Date) => void }) {
  return (
    <DayPicker
      mode="single"
      locale={ptBR}
      required
      selected={data}
      defaultMonth={data}
      onSelect={(d) => d && aoEscolher(d)}
      showOutsideDays
      fixedWeeks
      components={{ Chevron: Seta }}
      classNames={{
        root: 'relative select-none',
        months: 'flex',
        month: 'space-y-2',
        month_caption: 'flex h-8 items-center px-1',
        caption_label: 'text-sm font-semibold capitalize',
        nav: 'absolute right-0 top-0 flex gap-1',
        button_previous: 'flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900',
        button_next: 'flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900',
        month_grid: 'border-collapse',
        weekdays: 'flex',
        weekday: 'w-9 pb-1 text-[11px] font-medium uppercase text-slate-400',
        week: 'flex',
        day: 'group/dia size-9 p-0.5 text-center text-sm',
        day_button:
          'size-8 rounded-lg transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-500 group-data-[selected=true]/dia:bg-brand-600 group-data-[selected=true]/dia:font-semibold group-data-[selected=true]/dia:text-white group-data-[selected=true]/dia:shadow-md group-data-[selected=true]/dia:shadow-brand-600/30',
        today: 'font-bold text-brand-600',
        outside: 'text-slate-300',
        disabled: 'opacity-40',
        hidden: 'invisible',
      }}
    />
  )
}

/** Coluna rolável de opções (horas ou minutos); centraliza a opção escolhida ao abrir. */
function Coluna({ rotulo, opcoes, valor, aoEscolher }: { rotulo: string; opcoes: number[]; valor: number; aoEscolher: (n: number) => void }) {
  const lista = useRef<HTMLDivElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: recentraliza quando o valor muda
  useLayoutEffect(() => {
    const el = lista.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (el && lista.current) lista.current.scrollTop = el.offsetTop - lista.current.clientHeight / 2 + el.clientHeight / 2
  }, [valor])
  return (
    <div className="flex flex-col items-center">
      <span className="pb-1 text-[11px] font-medium uppercase text-slate-400">{rotulo}</span>
      <div ref={lista} role="listbox" aria-label={rotulo} className="relative h-56 w-14 snap-y overflow-y-auto overscroll-contain [scrollbar-width:none]">
        {opcoes.map((n) => {
          const ativo = n === valor
          return (
            <button
              key={n}
              type="button"
              role="option"
              aria-selected={ativo}
              onClick={() => aoEscolher(n)}
              className={`my-0.5 flex h-8 w-full snap-center items-center justify-center rounded-lg text-sm tabular-nums transition ${
                ativo ? 'bg-brand-600 font-semibold text-white shadow-md shadow-brand-600/30' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {duas(n)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const HORAS = Array.from({ length: 24 }, (_, i) => i)
const minutosCom = (atual: number) => {
  const base = Array.from({ length: 12 }, (_, i) => i * 5)
  return base.includes(atual) ? base : [...base, atual].sort((a, b) => a - b)
}

function Relogio({ valor, aoEscolher }: { valor: string; aoEscolher: (hhmm: string) => void }) {
  const [h, m] = separarHora(valor)
  return (
    <div className="flex gap-1">
      <Coluna rotulo="Hora" opcoes={HORAS} valor={h} aoEscolher={(n) => aoEscolher(`${duas(n)}:${duas(m)}`)} />
      <Coluna rotulo="Min" opcoes={minutosCom(m)} valor={m} aoEscolher={(n) => aoEscolher(`${duas(h)}:${duas(n)}`)} />
    </div>
  )
}

const atalhosDeDia = (atual: Date | undefined, escolher: (d: Date) => void) => {
  const hoje = new Date()
  const amanha = somarDias(hoje, 1)
  const semana = somarDias(hoje, 7)
  const igual = (d: Date) => atual !== undefined && paraISODia(d) === paraISODia(atual)
  return [
    { rotulo: 'Hoje', acao: () => escolher(hoje), ativo: igual(hoje) },
    { rotulo: 'Amanhã', acao: () => escolher(amanha), ativo: igual(amanha) },
    { rotulo: 'Em 1 semana', acao: () => escolher(semana), ativo: igual(semana) },
  ]
}

// ---------- componentes públicos ----------

interface PropsBase<T> {
  valor: T
  onChange: (v: T) => void
  id?: string
  invalido?: boolean
}

/** Data: "2026-11-05". */
export function SeletorData({ valor, onChange, id, invalido }: PropsBase<string>) {
  const [aberto, setAberto] = useState(false)
  const data = paraData(valor)
  const escolher = (d: Date) => {
    onChange(paraISODia(d))
    setAberto(false)
  }
  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Gatilho id={id} icone={<CalendarDays />} texto={formatarData(data)} invalido={invalido} />
      <Painel>
        <Calendario data={data} aoEscolher={escolher} />
        <div className="mt-2 border-t border-slate-200 pt-3">
          <Atalhos itens={atalhosDeDia(data, escolher)} />
        </div>
      </Painel>
    </Popover.Root>
  )
}

/** Hora: "18:00". */
export function SeletorHora({ valor, onChange, id, invalido }: PropsBase<string>) {
  return (
    <Popover.Root>
      <Gatilho id={id} icone={<Clock />} texto={valor || 'Escolha a hora'} invalido={invalido} />
      <Painel>
        <Relogio valor={valor} aoEscolher={onChange} />
      </Painel>
    </Popover.Root>
  )
}

/** Data e hora juntas, num só painel (calendário + relógio): "2026-11-05T18:00". */
export function SeletorDataHora({ valor, onChange, id, invalido }: PropsBase<string>) {
  const [aberto, setAberto] = useState(false)
  const [dia, hora = '09:00'] = valor.split('T')
  const data = paraData(dia)
  const definirDia = (d: Date) => onChange(`${paraISODia(d)}T${hora}`)
  const definirHora = (h: string) => onChange(`${dia || paraISODia(new Date())}T${h}`)
  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Gatilho id={id} icone={<CalendarDays />} texto={data ? `${formatarData(data)} · ${hora}` : 'Escolha data e hora'} invalido={invalido} />
      <Painel>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Calendario data={data} aoEscolher={definirDia} />
          <div className="flex justify-center border-t border-slate-200 pt-3 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
            <Relogio valor={hora} aoEscolher={definirHora} />
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
          <Atalhos itens={atalhosDeDia(data, definirDia)} />
          <button type="button" onClick={() => setAberto(false)} className="btn-primary px-3 py-1.5 text-xs">
            Pronto
          </button>
        </div>
      </Painel>
    </Popover.Root>
  )
}
