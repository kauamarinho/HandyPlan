import { useEffect, useRef, useState } from 'react'

/** A pessoa pediu menos movimento no sistema: as animações viram o resultado final na hora. */
export const semMovimento = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Um número que sobe até o valor (de zero na primeira vez; do valor anterior ao novo quando ele muda).
 * Desacelera no fim, como os números dos vídeos de apresentação.
 */
export function useContagem(alvo: number, ms = 1000): number {
  const [valor, setValor] = useState(() => (semMovimento() ? alvo : 0))
  const atual = useRef(valor)
  useEffect(() => {
    if (semMovimento()) {
      atual.current = alvo
      setValor(alvo)
      return
    }
    const de = atual.current
    const t0 = performance.now()
    let id = 0
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      const suave = 1 - (1 - k) ** 3
      atual.current = de + (alvo - de) * suave
      setValor(atual.current)
      if (k < 1) id = requestAnimationFrame(passo)
    }
    id = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(id)
  }, [alvo, ms])
  return valor
}

/**
 * false no primeiro desenho e true logo depois: serve para as barras, fatias e linhas dos gráficos
 * crescerem a partir do zero (a transição CSS só acontece se houver um estado inicial pintado).
 */
export function useEntrada(): boolean {
  const [entrou, setEntrou] = useState(semMovimento)
  useEffect(() => {
    if (entrou) return
    let b = 0
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setEntrou(true))
    })
    return () => {
      cancelAnimationFrame(a)
      cancelAnimationFrame(b)
    }
  }, [entrou])
  return entrou
}
