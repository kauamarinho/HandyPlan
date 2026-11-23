import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import logo from '../assets/abertura-aceleradev.png'
import { CHAVE_ABERTURA as CHAVE } from '../lib/abertura'
import { HandyFlat } from './HandyFlat'

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Quando cada parte começa, em ms desde o início (a abertura inteira dura FIM + a saída). */
export const TEMPO = {
  /** O Handy chega ao centro e o nome sai de trás dele */
  nome: 1400,
  /** O nome recolhe e o Handy volta ao centro */
  recolhe: 2700,
  /** O Handy sai de cena e a logo do AceleraDev entra (fica 1,3 s até o esmaecer) */
  logo: 3500,
  /** Começa o esmaecer para o app */
  fim: 4800,
  /** Duração do esmaecer */
  saida: 400,
}

type Fase = 'entra' | 'nome' | 'recolhe' | 'logo'

/**
 * Abertura do app, toda em código (nítida em qualquer tela): num fundo azul, o Handy entra saltitando, o nome sai
 * de trás dele e recolhe, o Handy se despede e a logo do AceleraDev aparece, com o "Powered by" abrindo à esquerda dela. Depois a abertura esmaece e revela o app.
 * Toca uma vez por sessão do navegador; clicar ou apertar uma tecla pula; com movimento reduzido é pulada.
 */
export function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  const [fase, setFase] = useState<Fase>('entra')
  const [saindo, setSaindo] = useState(false)
  // Largura do nome, medida antes da primeira pintura: sem o nome, o Handy fica deslocado meia largura, no centro da tela
  const nome = useRef<HTMLDivElement>(null)
  const [larguraNome, setLarguraNome] = useState(0)
  const poweredBy = useRef<HTMLDivElement>(null)
  const [larguraPoweredBy, setLarguraPoweredBy] = useState(0)
  useLayoutEffect(() => {
    setLarguraNome(nome.current?.offsetWidth ?? 0)
    setLarguraPoweredBy(poweredBy.current?.offsetWidth ?? 0)
  }, [])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const fim = useRef(aoTerminar)
  fim.current = aoTerminar

  function encerrar() {
    timers.current.forEach(clearTimeout)
    // O fundo de cor da abertura sai do <body> já no começo do esmaecer: senão ele aparece entre os painéis
    document.documentElement.classList.remove('abrindo')
    setSaindo(true)
    timers.current = [setTimeout(() => fim.current(), TEMPO.saida)]
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: roda uma vez, ao montar
  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE, '1')
    } catch {
      // sem sessionStorage a abertura só toca de novo no próximo carregamento
    }
    timers.current = reduzido()
      ? [setTimeout(encerrar, 0)]
      : [setTimeout(() => setFase('nome'), TEMPO.nome), setTimeout(() => setFase('recolhe'), TEMPO.recolhe), setTimeout(() => setFase('logo'), TEMPO.logo), setTimeout(encerrar, TEMPO.fim)]
    const aoTeclar = () => encerrar()
    window.addEventListener('keydown', aoTeclar)
    return () => {
      window.removeEventListener('keydown', aoTeclar)
      timers.current.forEach(clearTimeout)
    }
  }, [])

  const chegou = fase !== 'entra'
  const nomeAberto = fase === 'nome'
  const handySaiu = fase === 'logo'

  return (
    <div
      role="presentation"
      onClick={encerrar}
      // #2361ea: o azul da identidade da abertura, igual ao de antes de o JS montar (index.css)
      className={`abertura fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#2361ea] transition-opacity ease-out ${saindo ? 'opacity-0' : ''}`}
      style={{ transitionDuration: `${TEMPO.saida}ms` }}
    >
      {/*
        O layout já nasce no lugar final (Handy à esquerda, nome à direita) e só transform/opacity animam, sem
        recalcular layout a cada quadro. Fora da fase do nome, o Handy fica deslocado meio nome para a direita (centro).
        Por cima do nome: o nome sai de trás dele.
      */}
      <div className={`flex items-center justify-center transition-[opacity,scale] duration-300 ease-out ${handySaiu ? 'scale-90 opacity-0' : ''}`}>
        <div
          // A transição só liga ao chegar: senão a medida do nome, logo ao montar, já faria o Handy deslizar
          className={`relative z-10 shrink-0 will-change-transform ${chegou ? 'transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none' : ''}`}
          style={{ transform: nomeAberto ? 'none' : `translateX(${larguraNome / 2}px)` }}
        >
          <div className={chegou ? '' : 'abertura-caminho'}>
            <HandyFlat estado={chegou ? 'entrada' : 'andando'} className="h-[min(36vmin,220px)]" />
          </div>
        </div>
        <div ref={nome} className="overflow-hidden font-serif text-5xl leading-none sm:text-7xl">
          <p
            className={`whitespace-nowrap pl-[0.3em] pr-[0.1em] text-[#ffffff] transition-[translate,opacity] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none ${
              nomeAberto ? '' : '-translate-x-full opacity-0'
            }`}
          >
            Handy
          </p>
        </div>
      </div>

      {/*
        O "Powered by" abre para a esquerda do ícone do AceleraDev, como o nome do Handy abre para a direita dele: um
        contêiner que corta (overflow-hidden), com o texto deslizando de dentro para fora (translate + opacity, 900 ms,
        mesma curva), e o ícone se deslocando junto (começa no centro e vai para o lado). Só transform e opacity animam.
      */}
      <div className="pointer-events-none absolute flex items-center">
        <div ref={poweredBy} className="overflow-hidden font-serif text-2xl leading-none sm:text-4xl">
          <p
            className={`whitespace-nowrap pl-[0.1em] pr-[0.3em] text-[#ffffff]/70 transition-[translate,opacity] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none ${
              handySaiu ? '' : 'translate-x-full opacity-0'
            }`}
          >
            Powered by
          </p>
        </div>
        <div
          className={`w-[min(42vmin,240px)] shrink-0 will-change-transform ${handySaiu ? 'transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none' : ''}`}
          style={{ transform: handySaiu ? 'none' : `translateX(${-larguraPoweredBy / 2}px)` }}
        >
          <img
            src={logo}
            alt="AceleraDev"
            draggable={false}
            className={`w-full select-none transition-[opacity,scale] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${handySaiu ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`}
          />
        </div>
      </div>
    </div>
  )
}
