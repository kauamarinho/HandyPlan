import type { ReactNode } from 'react'

export function Campo({
  rotulo,
  erro,
  dica,
  children,
}: {
  rotulo: string
  erro?: string
  dica?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="label">{rotulo}</span>
      {children}
      {dica && !erro && <span className="mt-1 block text-xs text-slate-500">{dica}</span>}
      {erro && (
        <span className="mt-1 block text-xs text-red-600 dark:text-red-400" role="alert">
          {erro}
        </span>
      )}
    </label>
  )
}
