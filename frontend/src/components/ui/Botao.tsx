import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo'

const VARIANTES: Record<Variante, string> = {
  primario: 'btn-primary',
  secundario: 'btn-secondary',
  fantasma: 'btn-ghost',
  perigo: 'btn-danger',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  /** Mostra um indicador e desabilita o botão enquanto a ação roda */
  carregando?: boolean
  icone?: ReactNode
}

/** Botão padrão do design system (sobre as classes .btn-* do index.css). */
export const Botao = forwardRef<HTMLButtonElement, Props>(function Botao(
  { variante = 'primario', carregando = false, icone, className = '', disabled, children, type = 'button', ...resto },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={`${VARIANTES[variante]} ${className}`}
      {...resto}
    >
      {carregando ? (
        <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icone && <span aria-hidden className="flex [&>svg]:size-4">{icone}</span>
      )}
      {children}
    </button>
  )
})
