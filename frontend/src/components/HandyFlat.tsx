export type EstadoHandy = 'parado' | 'pensando' | 'feliz' | 'agendou' | 'entrada' | 'andando'

interface Props {
  estado?: EstadoHandy
  /** Marca: o Handy sobre um quadrado arredondado na cor de destaque, sem sombra (logotipo). */
  marca?: boolean
  className?: string
  style?: React.CSSProperties
  onClick?: () => void
}

/**
 * O Handy: a ilustração original (public/handy.png, com o fundo removido).
 * As animações movem a figura inteira por CSS (classes handy-* no index.css): flutua parado,
 * inclina pensando, pula feliz, acena ao agendar e saltita ao andar. A sombra do chão acompanha.
 */
export function HandyFlat({ estado = 'parado', marca = false, className = '', style, onClick }: Props) {
  if (marca)
    return (
      <span role="img" aria-label="Handy" style={style} className={`inline-flex items-center justify-center rounded-[28%] bg-brand-600 ${className}`}>
        <img src="/handy-256.png" alt="" draggable={false} className="h-[78%] w-auto select-none" />
      </span>
    )

  const conteudo = (
    <>
      <span aria-hidden className="handy-chao absolute bottom-0 left-1/2 h-[6%] w-[62%] -translate-x-1/2 rounded-[50%] bg-black/20" />
      <span className="handy-corpo absolute inset-x-0 bottom-[5%] top-0 flex items-end justify-center">
        <img src="/handy.png" alt="" draggable={false} className="handy-mao max-h-full w-auto max-w-full select-none object-contain" />
      </span>
      {estado === 'pensando' && (
        <span aria-hidden className="handy-pontos absolute right-[8%] top-[4%] flex items-end gap-[6%]">
          <span className="size-2.5 rounded-full bg-white" />
          <span className="size-3.5 rounded-full bg-white" />
          <span className="size-2 rounded-full bg-white" />
        </span>
      )}
    </>
  )

  // A caixa tem a proporção da ilustração (683 × 735) mais a faixa da sombra
  const caixa = `handy-flat handy-${estado} relative inline-block aspect-[683/800] ${className}`
  return onClick ? (
    <button type="button" onClick={onClick} aria-label="Handy" title="Mexer no Handy" style={style} className={`${caixa} cursor-pointer`}>
      {conteudo}
    </button>
  ) : (
    <span role="img" aria-label="Handy" style={style} className={caixa}>
      {conteudo}
    </span>
  )
}
