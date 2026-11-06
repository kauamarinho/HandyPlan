interface LogoProps {
  /** Tamanho do ícone em px */
  tamanho?: number
  /** Esconde o texto "HandyPlan" */
  somenteIcone?: boolean
  className?: string
}

/** Mascote do HandyPlan: a mão 3D recortada (a mesma do site de apresentação), em /public/handy.png. */
export function LogoIcone({ tamanho = 32 }: { tamanho?: number }) {
  return <img src="/handy.png" width={tamanho} height={tamanho} alt="HandyPlan" className="drop-shadow-sm" draggable={false} />
}

export function Logo({ tamanho = 32, somenteIcone = false, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoIcone tamanho={tamanho} />
      {!somenteIcone && (
        <span
          className="font-serif font-semibold tracking-tight text-slate-900"
          style={{ fontSize: tamanho * 0.82 }}
        >
          Handy<span className="text-brand-600">Plan</span>
        </span>
      )}
    </span>
  )
}
