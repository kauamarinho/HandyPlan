import { type RefObject, useEffect } from 'react'

/** O que aparece aos poucos: título e resumo de cada seção, cada bloco do conteúdo e cada item de lista. */
const ALVOS = [
  '[data-secao] > h2',
  '[data-secao] > p',
  '[data-conteudo] > *:not(ul):not(ol)',
  '[data-conteudo] > ul > li',
  '[data-conteudo] > ol > li',
].join(',')

/** Atraso entre elementos que entram juntos na tela, e o máximo (para uma tela cheia não demorar). */
const PASSO_MS = 70
const ATRASO_MAX_MS = 420

/**
 * Revelar ao rolar (scroll reveal): os elementos das seções sobem e aparecem quando entram na tela, um logo após o
 * outro. Só transform/opacity animam (sem recalcular layout). Cada elemento aparece uma vez e fica.
 * Roda a cada render para pegar o que entrou depois (troca de página, conteúdo carregado).
 */
export function useRevelarAoRolar(raiz: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = raiz.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    // Todos os que ainda não apareceram, inclusive os marcados num render anterior (o observador antigo foi desligado)
    const novos = [...el.querySelectorAll<HTMLElement>(ALVOS)].filter((a) => !a.classList.contains('revelado'))
    if (novos.length === 0) return
    const obs = new IntersectionObserver(
      (entradas) => {
        entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          .forEach((e, i) => {
            const alvo = e.target as HTMLElement
            alvo.style.setProperty('--atraso-revelar', `${Math.min(i * PASSO_MS, ATRASO_MAX_MS)}ms`)
            alvo.classList.add('revelado')
            obs.unobserve(alvo)
          })
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    for (const a of novos) {
      a.classList.add('revelar')
      obs.observe(a)
    }
    return () => obs.disconnect()
  })
}
