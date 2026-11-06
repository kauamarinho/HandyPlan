import { useEffect, useRef, useState } from 'react'
import { CHAVE_ABERTURA as CHAVE } from '../lib/abertura'

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Duração de cada parte, em ms.
const DURACAO_FRASE = 2100
const DURACAO_HANDY = 2600
const DURACAO_SAIDA = 450

/** O mesmo fundo do site de apresentação: quase preto, com brilhos azul e lilás. */
const FUNDO_SITE =
  'radial-gradient(1200px 600px at 80% -10%, rgb(59 130 246 / 0.16), transparent 60%), radial-gradient(900px 500px at -10% 30%, rgb(176 164 255 / 0.08), transparent 60%), #0c0d11'

/**
 * Abertura do app, com o fundo e as fontes do site de apresentação: primeiro o nome (Newsreader, a serifa do site);
 * depois o Handy 3D é "jogado" na tela, quica, acena e o app abre.
 * Toca uma vez por sessão do navegador; clicar ou apertar uma tecla pula.
 */
export function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  const [comHandy, setComHandy] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const fim = useRef(aoTerminar)
  fim.current = aoTerminar

  function encerrar() {
    timers.current.forEach(clearTimeout)
    setSaindo(true)
    timers.current = [
      setTimeout(() => {
        document.documentElement.classList.remove('abrindo')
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
    const r = reduzido()
    timers.current = [
      setTimeout(() => setComHandy(true), r ? 900 : DURACAO_FRASE),
      setTimeout(encerrar, (r ? 900 : DURACAO_FRASE) + (r ? 1200 : DURACAO_HANDY)),
    ]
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
      style={{ background: FUNDO_SITE }}
      className={`fixed inset-0 z-[100] overflow-hidden text-[#ffffff] transition duration-[450ms] ease-out ${saindo ? 'scale-105 opacity-0' : ''}`}
    >
      {/* brilho azul atrás do Handy, como no site */}
      <div aria-hidden className="absolute left-1/2 top-[40%] size-[64vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3b82f6]/25 blur-3xl" />

      {comHandy && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-4 text-center">
          <img src="/handy.png" alt="Handy, o mascote do HandyPlan" width={260} height={260} className="abertura-handy size-[min(42vmin,260px)] drop-shadow-[0_30px_40px_rgb(0_0_0/0.35)]" />
          <div className="abertura-texto">
            <h2 className="font-serif text-5xl font-medium tracking-tight text-[#eeeef3] sm:text-6xl">
              Este é o <em className="text-[#93b9ff]">Handy</em>
            </h2>
            <p className="mt-2 font-serif text-xl italic text-[#a0a3b5] sm:text-2xl">seu agente de planejamento semanal</p>
          </div>
        </div>
      )}

      <div className="abertura-frase pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-serif text-5xl font-medium leading-[1.05] tracking-tight text-[#eeeef3] sm:text-7xl">
          Bem-vindo ao <em className="text-[#93b9ff]">HandyPlan</em>
        </h1>
        <p className="font-serif text-2xl italic text-[#a0a3b5] sm:text-3xl">planeje a semana com uma mãozinha</p>
      </div>
    </div>
  )
}
