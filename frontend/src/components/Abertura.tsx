import { useEffect, useRef, useState } from 'react'
import video from '../assets/intro-handy-aceleradev.mp4'
import { CHAVE_ABERTURA as CHAVE } from '../lib/abertura'

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Duração do vídeo (5,9 s) mais uma folga: se ele travar ou não tocar, a abertura não prende a pessoa.
const LIMITE = 7500
// Esmaecer da abertura para o app, em ms.
const DURACAO_SAIDA = 400

/**
 * Abertura do app: o vídeo de apresentação do Handy com o AceleraDev, em tela cheia e sem som.
 * Ao terminar, a abertura esmaece e revela o app. Toca uma vez por sessão do navegador;
 * clicar ou apertar uma tecla pula. Com movimento reduzido ou se o vídeo não tocar, ela é pulada.
 */
export function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  const [saindo, setSaindo] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const fim = useRef(aoTerminar)
  fim.current = aoTerminar

  function encerrar() {
    timers.current.forEach(clearTimeout)
    // O fundo de cor da abertura sai do <body> já no começo do esmaecer: senão ele aparece entre os painéis
    document.documentElement.classList.remove('abrindo')
    setSaindo(true)
    timers.current = [setTimeout(() => fim.current(), DURACAO_SAIDA)]
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: roda uma vez, ao montar
  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE, '1')
    } catch {
      // sem sessionStorage a abertura só toca de novo no próximo carregamento
    }
    timers.current = [setTimeout(encerrar, reduzido() ? 0 : LIMITE)]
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
      // #2361ea é o azul do próprio vídeo: sobra de tela (ou o carregamento) não aparece como faixa de outra cor
      className={`abertura fixed inset-0 z-[100] overflow-hidden bg-[#2361ea] transition-opacity ease-out ${saindo ? 'opacity-0' : ''}`}
      style={{ transitionDuration: `${DURACAO_SAIDA}ms` }}
    >
      {/* aria-hidden: é decorativo e sem áudio; o app abaixo continua sendo o conteúdo da página */}
      <video
        aria-hidden
        className="size-full object-cover"
        src={video}
        autoPlay
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        onEnded={encerrar}
        onError={encerrar}
      />
    </div>
  )
}
