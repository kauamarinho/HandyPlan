import { HandyFlat } from './HandyFlat'

interface LogoProps {
  /** Tamanho do ícone em px */
  tamanho?: number
  /** Esconde o texto "Handy" */
  somenteIcone?: boolean
  className?: string
}

/** A marca do Handy: a ilustração sobre um quadrado arredondado na cor de destaque. */
export function LogoIcone({ tamanho = 32 }: { tamanho?: number }) {
  return <HandyFlat marca className="shrink-0" style={{ width: tamanho, height: tamanho }} />
}

export function Logo({ tamanho = 32, somenteIcone = false, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoIcone tamanho={tamanho} />
      {!somenteIcone && (
        <span
          className="font-serif tracking-tight text-slate-900"
          style={{ fontSize: tamanho * 0.82 }}
        >
          Handy
        </span>
      )}
    </span>
  )
}
