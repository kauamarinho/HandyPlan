import { useEffect, useRef, useState } from 'react'

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Elementos com data-revelar entram com uma animação quando aparecem na tela. */
export function useRevelar() {
  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.classList.add('visivel')
            observador.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    for (const el of document.querySelectorAll('[data-revelar]')) observador.observe(el)
    return () => observador.disconnect()
  }, [])
}

/** Barra de progresso da rolagem, com a mãozinha andando nela (e abanando enquanto rola). */
export function useProgresso() {
  const linha = useRef<HTMLSpanElement>(null)
  const mao = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const atualizar = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      const p = max > 0 ? scrollY / max : 0
      if (linha.current) linha.current.style.transform = `scaleX(${p})`
      if (mao.current) {
        mao.current.style.left = `calc(${p * 100}% - ${p * 30}px)`
        mao.current.style.rotate = `${Math.sin(scrollY / 60) * 10}deg`
      }
    }
    addEventListener('scroll', atualizar, { passive: true })
    atualizar()
    return () => removeEventListener('scroll', atualizar)
  }, [])
  return { linha, mao }
}

/** Conversa de exemplo: digita o pedido letra por letra e depois mostra a resposta do Handy, em ciclo. */
export function useDigitacao(exemplos: [string, string][]) {
  const [digitado, setDigitado] = useState('')
  const [resposta, setResposta] = useState('')
  useEffect(() => {
    let ativo = true
    const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
    ;(async () => {
      for (let i = 0; ativo; i = (i + 1) % exemplos.length) {
        const [pedido, fala] = exemplos[i]
        setResposta('')
        if (reduzido()) setDigitado(pedido)
        else
          for (let n = 1; n <= pedido.length && ativo; n++) {
            setDigitado(pedido.slice(0, n))
            await espera(40 + Math.random() * 45)
          }
        await espera(500)
        if (!ativo) return
        setResposta(fala)
        await espera(3300)
      }
    })()
    return () => {
      ativo = false
    }
  }, [exemplos])
  return { digitado, resposta }
}
