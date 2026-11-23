import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'

export type Tom = 'neutro' | 'info' | 'sucesso' | 'aviso' | 'perigo'

/** Cor e ícone de cada tom: o mesmo vocabulário nos alertas da página e nos avisos flutuantes. */
export const TONS: Record<Tom, { caixa: string; icone: string; Icone: typeof Info; solido: string }> = {
  neutro: { caixa: 'border-slate-200 bg-white', icone: 'text-slate-500', Icone: Info, solido: 'bg-slate-500' },
  info: { caixa: 'border-sky-500/30 bg-sky-500/10', icone: 'text-sky-600', Icone: Info, solido: 'bg-sky-600' },
  sucesso: { caixa: 'border-emerald-500/30 bg-emerald-500/10', icone: 'text-emerald-600', Icone: CircleCheck, solido: 'bg-emerald-600' },
  aviso: { caixa: 'border-amber-500/40 bg-amber-500/10', icone: 'text-amber-600', Icone: TriangleAlert, solido: 'bg-amber-500' },
  perigo: { caixa: 'border-red-500/30 bg-red-500/10', icone: 'text-red-500', Icone: CircleAlert, solido: 'bg-red-600' },
}

interface Props {
  tom?: Tom
  titulo: string
  children?: ReactNode
  /** Botões ou links à direita do texto */
  acao?: ReactNode
  onFechar?: () => void
  className?: string
}

/**
 * Alerta: uma mensagem na própria página, que fica à vista até deixar de valer.
 * Para confirmar algo que acabou de acontecer e sumir, use um aviso flutuante (toast).
 */
export function Alerta({ tom = 'neutro', titulo, children, acao, onFechar, className = '' }: Props) {
  const t = TONS[tom]
  return (
    <div role={tom === 'perigo' || tom === 'aviso' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${t.caixa} ${className}`}>
      <t.Icone aria-hidden className={`mt-0.5 size-[18px] shrink-0 ${t.icone}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{titulo}</p>
        {children && <p className="mt-0.5 text-sm text-slate-600">{children}</p>}
      </div>
      {acao && <div className="flex shrink-0 items-center gap-2 self-center">{acao}</div>}
      {onFechar && (
        <button type="button" onClick={onFechar} aria-label="Fechar" className="-mr-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/[0.07] hover:text-slate-900">
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  )
}

/** Ícone redondo e colorido dos avisos flutuantes (toasts): o tom aparece só nele. */
export function IconeAviso({ tom }: { tom: Tom }) {
  const t = TONS[tom]
  return (
    <span className={`flex size-[22px] items-center justify-center rounded-full text-[#ffffff] ${t.solido}`}>
      <t.Icone aria-hidden className="size-3.5" />
    </span>
  )
}
