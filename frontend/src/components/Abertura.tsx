import { useEffect, useRef, useState } from 'react'
import { Handy3D } from './Handy3D'

const CHAVE = 'handyplan-abertura'

/** A abertura toca uma vez por sessão do navegador: recarregar não repete, uma aba nova sim. */
export function deveAbrir(): boolean {
  try {
    return !sessionStorage.getItem(CHAVE)
  } catch {
    return true
  }
}

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Duração de cada parte, em ms. A frase some em CSS (.abertura-frase) quase junto com a entrada do Handy.
const DURACAO_FRASE = 2300
const DURACAO_FRASE_REDUZIDO = 1400
const DURACAO_HANDY = 2500
const DURACAO_HANDY_REDUZIDO = 1400
const DURACAO_SAIDA = 450

/** Abertura do site: primeiro a frase de boas-vindas; depois o Handy cai no fundo azul, se apresenta e salta para fora. */
export function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  const [comHandy, setComHandy] = useState(false)
  const [handyVisivel, setHandyVisivel] = useState(false)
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

  // Conta a partir do primeiro quadro do Handy: compilar o shader pode levar alguns décimos de segundo.
  function handyPronto() {
    setHandyVisivel(true)
    timers.current = [setTimeout(encerrar, reduzido() ? DURACAO_HANDY_REDUZIDO : DURACAO_HANDY)]
  }

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE, '1')
    } catch {
      // sem sessionStorage a abertura só toca de novo no próximo carregamento
    }
    const atuais = timers
    atuais.current = [setTimeout(() => setComHandy(true), reduzido() ? DURACAO_FRASE_REDUZIDO : DURACAO_FRASE)]
    const aoTeclar = () => encerrar()
    window.addEventListener('keydown', aoTeclar)
    return () => {
      window.removeEventListener('keydown', aoTeclar)
      atuais.current.forEach(clearTimeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      role="presentation"
      onClick={encerrar}
      className={`fixed inset-0 z-[100] bg-[#2559ea] text-[#ffffff] transition duration-[450ms] ease-out ${saindo ? 'scale-105 opacity-0' : ''}`}
    >
      {comHandy && (
        <>
          <Handy3D
            estado="entrada"
            zoom={1.55}
            camY={-0.42}
            aoIniciar={handyPronto}
            className={`absolute inset-0 size-full transition-opacity duration-200 ${handyVisivel ? 'opacity-100' : 'opacity-0'}`}
          />
          {handyVisivel && (
            <div className="abertura-texto pointer-events-none absolute inset-x-0 bottom-[11%] flex flex-col items-center gap-1 px-4 text-center">
              <h2 className="text-5xl font-bold tracking-tight">Este é o Handy</h2>
              <p className="text-base opacity-85">Seu agente de planejamento semanal</p>
            </div>
          )}
        </>
      )}

      <div className="abertura-frase pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-5xl font-bold tracking-tight">Bem-vindo ao HandyPlan,</h1>
        <p className="text-2xl opacity-90">seu Sistema de Planejamentos!</p>
      </div>
    </div>
  )
}
