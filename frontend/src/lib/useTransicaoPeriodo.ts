import { useEffect, useRef } from 'react'

/**
 * Desliza e esmaece o elemento quando o período mostrado muda (avançar entra da direita, voltar da esquerda).
 * Usa element.animate em vez de remontar: o elemento continua o mesmo (medições e rolagem não se perdem).
 */
export function useTransicaoPeriodo<T extends HTMLElement>(periodo: number) {
  const ref = useRef<T>(null)
  const anterior = useRef(periodo)
  useEffect(() => {
    const de = anterior.current
    anterior.current = periodo
    const el = ref.current
    if (de === periodo || !el || typeof el.animate !== 'function') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const lado = periodo > de ? 1 : -1
    el.animate([{ opacity: 0, transform: `translateX(${lado * 16}px)` }, { opacity: 1, transform: 'none' }], {
      duration: 220,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    })
  }, [periodo])
  return ref
}
