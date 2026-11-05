import * as Tabs from '@radix-ui/react-tabs'
import { motion } from 'motion/react'
import { useId } from 'react'

interface Opcao<T extends string | number> {
  valor: T
  rotulo: string
}

interface Props<T extends string | number> {
  rotulo: string
  valor: T
  opcoes: Opcao<T>[]
  onChange: (v: T) => void
  tamanho?: 'p' | 'm'
  className?: string
}

/**
 * Controle segmentado (abas compactas), sobre Radix Tabs: setas do teclado, foco e ARIA prontos.
 * O fundo da opção ativa desliza entre as opções (motion, layoutId).
 */
export function Segmentado<T extends string | number>({ rotulo, valor, opcoes, onChange, tamanho = 'p', className = '' }: Props<T>) {
  const id = useId()
  const porChave = new Map(opcoes.map((o) => [String(o.valor), o.valor]))
  return (
    <Tabs.Root value={String(valor)} onValueChange={(v) => onChange(porChave.get(v) as T)} className={className}>
      <Tabs.List aria-label={rotulo} className="relative flex rounded-lg bg-slate-100 p-0.5">
        {opcoes.map((o) => {
          const ativo = o.valor === valor
          return (
            <Tabs.Trigger
              key={String(o.valor)}
              value={String(o.valor)}
              className={`relative rounded-md font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 ${
                tamanho === 'p' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1.5 text-sm'
              } ${ativo ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {ativo && (
                <motion.span
                  layoutId={`segmentado-${id}`}
                  transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  className="absolute inset-0 rounded-md bg-white shadow-sm ring-1 ring-slate-200"
                />
              )}
              <span className="relative">{o.rotulo}</span>
            </Tabs.Trigger>
          )
        })}
      </Tabs.List>
    </Tabs.Root>
  )
}
