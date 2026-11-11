import { useEffect, useRef, useState } from 'react'
import { HandyFlat } from './HandyFlat'
import { CHAVE_ABERTURA as CHAVE } from '../lib/abertura'

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Duração de cada parte, em ms.
const DURACAO_ANDAR = 1500
const DURACAO_ACENO = 1900
const DURACAO_SAIDA = 400

/**
 * Abertura do app, com a ilustração do Handy: um fundo de cor chapada (a cor de destaque) e o Handy
 * entrando saltitando pela esquerda. Ao chegar ao centro ele para e acena, e o nome aparece embaixo.
 * Toca uma vez por sessão do navegador; clicar ou apertar uma tecla pula.
 */
export function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  const [chegou, setChegou] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const fim = useRef(aoTerminar)
  fim.current = aoTerminar

  function encerrar() {
    timers.current.forEach(clearTimeout)
    // O fundo de cor da abertura sai do <body> já no começo do esmaecer: senão ele aparece entre os painéis
    document.documentElement.classList.remove('abrindo')
    setSaindo(true)
    timers.current = [
      setTimeout(() => {
        fim.current()
      }, DURACAO_SAIDA),
    ]
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: roda uma vez, ao montar
  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE, '1')
    } catch {
      // sem sessionStorage a abertura só toca de novo no próximo carregamento
    }
    const andar = reduzido() ? 0 : DURACAO_ANDAR
    timers.current = [setTimeout(() => setChegou(true), andar), setTimeout(encerrar, andar + (reduzido() ? 1200 : DURACAO_ACENO))]
    const aoTeclar = () => encerrar()
    window.addEventListener('keydown', aoTeclar)
    return () => {
      window.removeEventListener('keydown', aoTeclar)
      timers.current.forEach(clearTimeout)
    }
  }, [])

  return (
    <div
      role="presentation"
      onClick={encerrar}
      className={`abertura fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 overflow-hidden bg-[var(--paleta-600,#2563eb)] transition-opacity ease-out ${saindo ? 'opacity-0' : ''}`}
      style={{ transitionDuration: `${DURACAO_SAIDA}ms` }}
    >
      <div className={chegou ? '' : 'abertura-caminho'}>
        <HandyFlat estado={chegou ? 'entrada' : 'andando'} className="h-[min(42vmin,260px)]" />
      </div>
      <p aria-label="Handy" className={`font-serif text-5xl leading-none text-[#ffffff] transition-all duration-500 ease-out sm:text-6xl ${chegou ? '' : 'translate-y-2 opacity-0'}`}>
        Handy
      </p>
    </div>
  )
}
