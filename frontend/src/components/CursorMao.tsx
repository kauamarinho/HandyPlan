import { useEffect, useRef, useState } from 'react'

const TAMANHO = 26
// Ponto do clique: a ponta do dedo do meio.
const PONTA_X = 13
const PONTA_Y = 1
const INTERATIVO = 'a, button:not(:disabled), select, summary, label, canvas, [role="button"]'

/**
 * Luva que substitui o ponteiro e acena sobre o que é clicável. Navegadores não animam cursores de imagem,
 * então ela é um elemento que segue o mouse. Onde o CSS pede outro cursor (texto, redimensionar, arrastar),
 * o ponteiro nativo volta. Sem mouse, ou com movimento reduzido, fica só o cursor estático do CSS.
 */
export function CursorMao() {
  const [ligado] = useState(
    () => matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const luva = el.current
    if (!ligado || !luva) return
    const raiz = document.documentElement
    raiz.classList.add('cursor-animado')

    const mover = (x: number, y: number) => {
      luva.style.transform = `translate3d(${x - PONTA_X}px, ${y - PONTA_Y}px, 0)`
    }
    const atualizarAlvo = (alvo: EventTarget | null) => {
      if (!(alvo instanceof Element)) return
      luva.style.visibility = getComputedStyle(alvo).cursor === 'none' ? 'visible' : 'hidden'
      luva.dataset.ativo = String(alvo.closest(INTERATIVO) !== null)
    }
    const aoMover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        luva.style.visibility = 'hidden'
        return
      }
      mover(e.clientX, e.clientY)
      atualizarAlvo(e.target)
    }
    const aoArrastar = (e: DragEvent) => mover(e.clientX, e.clientY)
    const aoApertar = () => {
      luva.dataset.apertada = 'true'
    }
    const aoSoltar = () => {
      luva.dataset.apertada = 'false'
    }
    const aoSair = () => {
      luva.style.visibility = 'hidden'
    }

    window.addEventListener('pointermove', aoMover, { passive: true })
    window.addEventListener('dragover', aoArrastar, { passive: true })
    window.addEventListener('pointerdown', aoApertar, { passive: true })
    window.addEventListener('pointerup', aoSoltar, { passive: true })
    window.addEventListener('pointercancel', aoSoltar, { passive: true })
    raiz.addEventListener('mouseleave', aoSair)
    return () => {
      raiz.classList.remove('cursor-animado')
      window.removeEventListener('pointermove', aoMover)
      window.removeEventListener('dragover', aoArrastar)
      window.removeEventListener('pointerdown', aoApertar)
      window.removeEventListener('pointerup', aoSoltar)
      window.removeEventListener('pointercancel', aoSoltar)
      raiz.removeEventListener('mouseleave', aoSair)
    }
  }, [ligado])

  if (!ligado) return null
  return (
    <div ref={el} aria-hidden className="cursor-luva" style={{ visibility: 'hidden' }}>
      <img src="/cursor-luva.svg" alt="" width={TAMANHO} height={TAMANHO} draggable={false} />
    </div>
  )
}
