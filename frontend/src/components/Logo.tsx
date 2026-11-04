interface LogoProps {
  /** Tamanho do ícone em px */
  tamanho?: number
  /** Esconde o texto "HandyPlan" */
  somenteIcone?: boolean
  className?: string
}

/** Ícone original: dois pontos (origem → destino) ligados por uma rota curva. */
export function LogoIcone({ tamanho = 32 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" role="img" aria-label="HandyPlan">
      <rect width="32" height="32" rx="9" className="fill-brand-600" />
      <path
        d="M10 20c0-6 5-4 7-7.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="10" cy="22" r="3" fill="#fff" />
      <circle cx="22" cy="10" r="3" fill="#fff" fillOpacity=".6" />
    </svg>
  )
}

export function Logo({ tamanho = 32, somenteIcone = false, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoIcone tamanho={tamanho} />
      {!somenteIcone && (
        <span
          className="font-bold tracking-tight text-slate-900 dark:text-white"
          style={{ fontSize: tamanho * 0.65 }}
        >
          Handy<span className="text-brand-600 dark:text-brand-400">Plan</span>
        </span>
      )}
    </span>
  )
}
