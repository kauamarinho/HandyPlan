import { MODOS } from '../lib/constantes'
import type { ModoTransporte } from '../types'

export function BadgeTransporte({ modo }: { modo: ModoTransporte | null }) {
  if (!modo) return null
  const m = MODOS.find((x) => x.valor === modo)
  if (!m) return null
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
      <span aria-hidden>{m.icone}</span>
      {m.rotulo}
    </span>
  )
}
