import type { ReactNode } from 'react'

type Tom = 'neutro' | 'marca' | 'sucesso' | 'alerta'

const TONS: Record<Tom, string> = {
  neutro: 'bg-slate-100 text-slate-600',
  marca: 'bg-brand-50 text-brand-700',
  sucesso: 'bg-emerald-50 text-emerald-700',
  alerta: 'bg-amber-50 text-amber-700',
}

/** Selo (badge) pequeno para contagens e estados. */
export function Selo({ tom = 'neutro', children, className = '' }: { tom?: Tom; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONS[tom]} ${className}`}>
      {children}
    </span>
  )
}
