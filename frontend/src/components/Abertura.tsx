import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HandyFlat } from './HandyFlat'
import { CHAVE_ABERTURA as CHAVE } from '../lib/abertura'

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Duração de cada parte, em ms.
const DURACAO_ANDAR = 1500
const DURACAO_ACENO = 1900
const DURACAO_SAIDA = 400

/**
 * Abertura do app, com a ilustração do Handy: um fundo de cor chapada (a cor de destaque) e o Handy
 * entrando saltitando pela esquerda. Ao chegar ao centro ele para e acena, e o nome sai de trás dele para a direita,
 * empurrando o Handy para a esquerda.
 * Toca uma vez por sessão do navegador; clicar ou apertar uma tecla pula.
 */
export function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  const [chegou, setChegou] = useState(false)
  const [saindo, setSaindo] = useState(false)
  // Largura do nome, medida antes da primeira pintura: o Handy começa deslocado metade dela, no centro da tela
  const nome = useRef<HTMLDivElement>(null)
  const [larguraNome, setLarguraNome] = useState(0)
  useLayoutEffect(() => setLarguraNome(nome.current?.offsetWidth ?? 0), [])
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
      className={`abertura fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[var(--paleta-600,#2563eb)] transition-opacity ease-out ${saindo ? 'opacity-0' : ''}`}
      style={{ transitionDuration: `${DURACAO_SAIDA}ms` }}
    >
      {/*
        O layout já nasce no lugar final (Handy à esquerda, nome à direita) e só transform/opacity animam, sem
        recalcular layout a cada quadro. Até chegar, o Handy fica deslocado meio nome para a direita, ou seja, no centro.
        Por cima do nome: o nome sai de trás dele.
      */}
      <div
        // A transição só liga ao chegar: senão a medida do nome, logo ao montar, já faria o Handy deslizar
        className={`relative z-10 shrink-0 will-change-transform ${chegou ? 'transition-transform delay-150 duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none' : ''}`}
        style={{ transform: chegou ? 'none' : `translateX(${larguraNome / 2}px)` }}
      >
        <div className={chegou ? '' : 'abertura-caminho'}>
          <HandyFlat estado={chegou ? 'entrada' : 'andando'} className="h-[min(36vmin,220px)]" />
        </div>
      </div>
      <div ref={nome} className="overflow-hidden font-serif text-5xl leading-none sm:text-7xl">
        <p
          className={`whitespace-nowrap pl-[0.3em] pr-[0.1em] text-[#ffffff] transition-[translate,opacity] delay-150 duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none ${
            chegou ? '' : '-translate-x-full opacity-0'
          }`}
        >
          Handy
        </p>
      </div>
    </div>
  )
}
