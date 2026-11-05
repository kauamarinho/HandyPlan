import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

interface Opcao<T extends string> {
  valor: T
  rotulo: string
  icone?: ReactNode
}

interface Props<T extends string> {
  rotulo: string
  valor: T
  opcoes: Opcao<T>[]
  onChange: (v: T) => void
  /** O gatilho mostra só o ícone da opção escolhida (para cabeçalhos apertados) */
  somenteIcone?: boolean
  className?: string
}

/** Select do design system (Radix): lista estilizada no tema, com teclado e leitor de tela. */
export function Selecao<T extends string>({ rotulo, valor, opcoes, onChange, somenteIcone = false, className = '' }: Props<T>) {
  const atual = opcoes.find((o) => o.valor === valor)
  return (
    <Select.Root value={valor} onValueChange={(v) => onChange(v as T)}>
      <Select.Trigger
        aria-label={rotulo}
        title={somenteIcone ? `${rotulo}: ${atual?.rotulo ?? ''}` : undefined}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500 data-[state=open]:bg-slate-50 ${className}`}
      >
        {somenteIcone ? (
          <Select.Value aria-label={atual?.rotulo}>
            <span className="flex [&>svg]:size-3.5">{atual?.icone}</span>
          </Select.Value>
        ) : (
          <Select.Value />
        )}
        <Select.Icon>
          <ChevronDown aria-hidden className="size-3.5 text-slate-400" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className="surgir z-[60] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
        >
          <Select.Viewport>
            {opcoes.map((o) => (
              <Select.Item
                key={o.valor}
                value={o.valor}
                className="relative flex cursor-pointer select-none items-center gap-2 rounded-lg py-1.5 pl-7 pr-3 text-sm text-slate-700 outline-none data-[highlighted]:bg-brand-50 data-[highlighted]:text-brand-700"
              >
                <Select.ItemIndicator className="absolute left-2">
                  <Check aria-hidden className="size-3.5" />
                </Select.ItemIndicator>
                {o.icone && <span aria-hidden className="flex text-slate-400 [&>svg]:size-4">{o.icone}</span>}
                <Select.ItemText>{o.rotulo}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
