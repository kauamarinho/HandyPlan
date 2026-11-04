interface LogoProps {
  /** Tamanho do ícone em px */
  tamanho?: number
  /** Esconde o texto "HandyPlan" */
  somenteIcone?: boolean
  className?: string
}

/** Mascote do HandyPlan (mão sorridente), em /public/icone-*.png. */
export function LogoIcone({ tamanho = 32 }: { tamanho?: number }) {
  return (
    <img
      src="/icone-64.png"
      srcSet="/icone-192.png 3x"
      width={tamanho}
      height={tamanho}
      alt="HandyPlan"
      className="rounded-lg"
      draggable={false}
    />
  )
}

export function Logo({ tamanho = 32, somenteIcone = false, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoIcone tamanho={tamanho} />
      {!somenteIcone && (
        <span
          className="font-bold tracking-tight text-slate-900"
          style={{ fontSize: tamanho * 0.65 }}
        >
          Handy<span className="text-brand-600">Plan</span>
        </span>
      )}
    </span>
  )
}
