import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useIdioma } from '../../lib/i18n'
import { HUB_ACELERADEV, projetosAcelera } from '../../lib/projetosAcelera'
import { CARTAO } from './Base'

const INTERVALO_MS = 5000
const reduzido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const SETA = 'flex size-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500'

/**
 * Projetos da comunidade Acelera Dev num carrossel horizontal: rolagem nativa com scroll-snap (o swipe vem de graça),
 * mais setas, bolinhas, arrastar com o mouse, teclado e troca automática opcional (pausa com o mouse em cima ou o foco dentro).
 * 1 cartão no celular, 2 no tablet, 3 no computador.
 */
export function CarrosselProjetos() {
  const en = useIdioma() === 'en'
  const projetos = projetosAcelera
  const rotulo = en ? 'Acelera Dev community projects' : 'Projetos da comunidade Acelera Dev'
  const trilho = useRef<HTMLUListElement>(null)
  const arrasto = useRef<{ x: number; rolagem: number; moveu: boolean } | null>(null)
  const [pagina, setPagina] = useState(0)
  const [paginas, setPaginas] = useState(1)
  const [tocando, setTocando] = useState(false)
  const [pausado, setPausado] = useState(false)
  const [arrastando, setArrastando] = useState(false)

  /** Largura de um passo (cartão + espaço) e quantos cartões cabem por vez. */
  const medir = useCallback(() => {
    const el = trilho.current
    const a = el?.children[0] as HTMLElement | undefined
    const b = el?.children[1] as HTMLElement | undefined
    if (!el || !a) return { passo: 1, porPagina: 1 }
    const passo = b ? b.offsetLeft - a.offsetLeft : a.offsetWidth
    return { passo: passo || 1, porPagina: Math.max(1, Math.round(el.clientWidth / (passo || 1))) }
  }, [])

  const atualizar = useCallback(() => {
    const el = trilho.current
    if (!el) return
    const { passo, porPagina } = medir()
    const total = Math.ceil(projetos.length / porPagina)
    const fim = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
    setPaginas(total)
    setPagina(fim ? total - 1 : Math.min(total - 1, Math.round(el.scrollLeft / passo / porPagina)))
  }, [medir, projetos.length])

  useEffect(() => {
    atualizar()
    addEventListener('resize', atualizar)
    return () => removeEventListener('resize', atualizar)
  }, [atualizar])

  const ir = useCallback(
    (alvo: number) => {
      const el = trilho.current
      if (!el) return
      const { passo, porPagina } = medir()
      const p = Math.max(0, Math.min(alvo, Math.ceil(projetos.length / porPagina) - 1))
      el.scrollTo({ left: p * porPagina * passo, behavior: reduzido() ? 'auto' : 'smooth' })
    },
    [medir, projetos.length],
  )

  // Troca automática: só se a pessoa ligar, nunca com movimento reduzido; pausa com o mouse em cima ou o foco dentro
  useEffect(() => {
    if (!tocando || pausado || reduzido()) return
    const t = setInterval(() => ir(pagina + 1 >= paginas ? 0 : pagina + 1), INTERVALO_MS)
    return () => clearInterval(t)
  }, [tocando, pausado, pagina, paginas, ir])

  const aoTeclar = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') ir(pagina + 1)
    else if (e.key === 'ArrowLeft') ir(pagina - 1)
    else if (e.key === 'Home') ir(0)
    else if (e.key === 'End') ir(paginas - 1)
    else return
    e.preventDefault()
  }

  // Arrastar com o mouse (toque e caneta já rolam sozinhos pelo navegador)
  const aoApertar = (e: PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    arrasto.current = { x: e.clientX, rolagem: e.currentTarget.scrollLeft, moveu: false }
  }
  const aoMover = (e: PointerEvent<HTMLUListElement>) => {
    const a = arrasto.current
    if (!a) return
    const dx = e.clientX - a.x
    if (!a.moveu && Math.abs(dx) < 5) return
    if (!a.moveu) {
      a.moveu = true
      setArrastando(true)
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    e.currentTarget.scrollLeft = a.rolagem - dx
  }
  const aoSoltar = () => {
    const a = arrasto.current
    arrasto.current = null
    if (!a?.moveu) return
    setArrastando(false)
    const { passo } = medir()
    const el = trilho.current
    if (el) el.scrollTo({ left: Math.round(el.scrollLeft / passo) * passo, behavior: reduzido() ? 'auto' : 'smooth' })
  }

  return (
    <div
      role="region"
      aria-roledescription={en ? 'carousel' : 'carrossel'}
      aria-label={rotulo}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPausado(false)}
    >
      <ul
        ref={trilho}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a lista rola na horizontal e precisa de foco para as setas do teclado
        tabIndex={0}
        aria-label={en ? `${rotulo}: use the arrow keys to browse` : `${rotulo}: use as setas do teclado para navegar`}
        onScroll={atualizar}
        onKeyDown={aoTeclar}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoSoltar}
        onDragStart={(e) => e.preventDefault()}
        className={`flex gap-4 overflow-x-auto overscroll-x-contain rounded-[20px] px-0.5 pb-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500 ${
          arrastando ? 'cursor-grabbing select-none snap-none' : 'cursor-grab snap-x snap-mandatory'
        }`}
      >
        {projetos.map((p, i) => (
          <li
            key={p.nome}
            role="group"
            aria-roledescription="slide"
            aria-label={en ? `${i + 1} of ${projetos.length}` : `${i + 1} de ${projetos.length}`}
            className="min-w-0 shrink-0 basis-full snap-start sm:basis-[calc((100%-1rem)/2)] lg:basis-[calc((100%-2rem)/3)]"
          >
            <article className={`flex h-full flex-col gap-2.5 p-6 ${CARTAO}`}>
              <h3 className="font-serif text-2xl leading-7 text-slate-900">{p.nome}</h3>
              <p className="text-sm text-slate-500">{en ? 'by' : 'por'} {p.autor}</p>
              <p className="text-sm leading-6 text-slate-600">{p.descricao}</p>
              <ul aria-label={en ? 'Technologies' : 'Tecnologias'} className="flex flex-wrap gap-1.5">
                {p.stack.map((s) => (
                  <li key={s} className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {s}
                  </li>
                ))}
              </ul>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                className="btn-secondary mt-auto h-10 self-start bg-transparent text-sm no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              >
                {en ? 'Open the project' : 'Abrir o projeto'} <ArrowUpRight aria-hidden className="size-4" />
                <span className="sr-only">{en ? `${p.nome} (opens in a new tab)` : `${p.nome} (abre em nova aba)`}</span>
              </a>
            </article>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center justify-center gap-2.5">
        <button type="button" className={SETA} onClick={() => ir(pagina - 1)} disabled={pagina === 0} aria-label={en ? 'Previous projects' : 'Projetos anteriores'}>
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <div role="group" aria-label={en ? 'Carousel pages' : 'Páginas do carrossel'} className="flex items-center">
          {Array.from({ length: paginas }, (_, i) => (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: cada bolinha é uma página, a posição é a identidade
              key={i}
              type="button"
              onClick={() => ir(i)}
              aria-label={en ? `Go to page ${i + 1} of ${paginas}` : `Ir para a página ${i + 1} de ${paginas}`}
              aria-current={i === pagina ? 'true' : undefined}
              className="group flex size-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <span aria-hidden className={`block size-2 rounded-full transition-colors motion-reduce:transition-none ${i === pagina ? 'bg-brand-600' : 'bg-slate-300 group-hover:bg-slate-400'}`} />
            </button>
          ))}
        </div>
        <button type="button" className={SETA} onClick={() => ir(pagina + 1)} disabled={pagina >= paginas - 1} aria-label={en ? 'Next projects' : 'Próximos projetos'}>
          <ChevronRight aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          className={`${SETA} ml-1.5 ${tocando ? 'border-brand-600 bg-brand-600/10 text-brand-600' : ''}`}
          onClick={() => setTocando((t) => !t)}
          aria-pressed={tocando}
          aria-label={en ? (tocando ? 'Pause automatic advance' : 'Turn on automatic advance') : tocando ? 'Pausar a troca automática' : 'Ligar a troca automática'}
          title={en ? (tocando ? 'Pause' : 'Auto-advance') : tocando ? 'Pausar' : 'Troca automática'}
        >
          {tocando ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
        </button>
      </div>
      <p className="sr-only" aria-live={tocando ? 'off' : 'polite'}>
        {en ? `Page ${pagina + 1} of ${paginas}` : `Página ${pagina + 1} de ${paginas}`}
      </p>

      <p className="mt-4 text-center text-sm text-slate-500">
        {en ? 'Acelera Dev community projects. See them all on the ' : 'Projetos da comunidade Acelera Dev. Veja todos no '}
        <a href={HUB_ACELERADEV} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700 [.dark_&]:text-blue-900">
          Acelera Hub
        </a>
        <span className="sr-only"> {en ? '(opens in a new tab)' : '(abre em nova aba)'}</span>
      </p>
    </div>
  )
}
