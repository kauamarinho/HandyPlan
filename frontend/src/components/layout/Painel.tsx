import { GripVertical, Move, X } from 'lucide-react'
import { memo, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointer } from 'react'
import { flushSync } from 'react-dom'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { WIDGETS } from '../../widgets/registro'
import { useCelular } from '../../lib/useCelular'
import { LimiteErro } from '../ui/LimiteErro'
import { colunasDe, LIMITE, telasDe, useGuiasStore, type Geometria, type WidgetPos } from '../../stores/guiasStore'

const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/**
 * Alças de redimensionamento: a área de toque (invisível, generosa) e a barrinha visível dentro dela.
 * Bordas têm uma barra no meio; cantos, uma barra em "L". Só aparecem com o mouse sobre o componente.
 */
const ALCAS: { modo: string; area: string; barra: string }[] = [
  { modo: 'n', area: 'inset-x-8 -top-2 h-4 cursor-ns-resize', barra: 'left-1/2 top-1/2 h-[5px] w-12 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 's', area: 'inset-x-8 -bottom-2 h-4 cursor-ns-resize', barra: 'left-1/2 top-1/2 h-[5px] w-12 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'w', area: 'inset-y-8 -left-2 w-4 cursor-ew-resize', barra: 'left-1/2 top-1/2 h-12 w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'e', area: 'inset-y-8 -right-2 w-4 cursor-ew-resize', barra: 'left-1/2 top-1/2 h-12 w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full' },
  // Cantos: uma barra dobrada em "L" que segue a curva do canto do componente
  { modo: 'nw', area: '-left-2 -top-2 size-7 cursor-nwse-resize', barra: 'left-[5px] top-[5px] size-5 rounded-tl-[14px] border-l-[5px] border-t-[5px]' },
  { modo: 'ne', area: '-right-2 -top-2 size-7 cursor-nesw-resize', barra: 'right-[5px] top-[5px] size-5 rounded-tr-[14px] border-r-[5px] border-t-[5px]' },
  { modo: 'sw', area: '-bottom-2 -left-2 size-7 cursor-nesw-resize', barra: 'bottom-[5px] left-[5px] size-5 rounded-bl-[14px] border-b-[5px] border-l-[5px]' },
  { modo: 'se', area: '-bottom-2 -right-2 size-7 cursor-nwse-resize', barra: 'bottom-[5px] right-[5px] size-5 rounded-br-[14px] border-b-[5px] border-r-[5px]' },
]

/** Perto da borda do painel (px), arrastar um widget faz o painel rolar. */
const BORDA_ROLAGEM = 56
/** Segurar o topo de um widget por esse tempo (ms) entra em "Editar guia" e já começa a arrastar. */
const SEGURAR_MS = 350
/** Faixa do topo do widget (px) que vale como "pegador", como a barra de edição. */
const TOPO_PEGADOR = 56
const INTERATIVO = 'button, a, input, textarea, select, label, [role="switch"], [role="combobox"], [contenteditable="true"]'

type Iniciar = (ponto: { clientX: number; clientY: number }, w: WidgetPos, modo: string) => void

/**
 * Modo livre, como no Miro: a roda do mouse afasta e aproxima (de 30% a 100%) e arrastar o fundo move o painel.
 * O afastamento é guardado por guia: ao sair do modo livre a guia fica exatamente como a pessoa deixou.
 */
const ZOOM_MIN = 0.3
const ZOOM_MAX = 1
export const useZoomPainel = create<{ livre: boolean; niveis: Record<string, number>; alternar: () => void; definirNivel: (guiaId: string, n: number) => void }>()(
  persist(
    (set) => ({
      livre: false,
      niveis: {},
      alternar: () => set((s) => ({ livre: !s.livre })),
      definirNivel: (guiaId, n) => set((s) => ({ niveis: { ...s.niveis, [guiaId]: Math.round(entre(n, ZOOM_MIN, ZOOM_MAX) * 100) / 100 } })),
    }),
    { name: 'handyplan-zoom', partialize: (s) => ({ niveis: s.niveis }) },
  ),
)

/** O ícone do modo livre; ligado, mostra o zoom da guia. */
export function BotaoZoom({ className = '' }: { className?: string }) {
  const livre = useZoomPainel((s) => s.livre)
  const alternar = useZoomPainel((s) => s.alternar)
  const nivel = useZoomPainel((s) => s.niveis[useGuiasStore.getState().ativa] ?? 1)
  return (
    <button
      type="button"
      aria-pressed={livre}
      onClick={alternar}
      title={livre ? 'Sair do modo livre (o painel fica como você deixou)' : 'Modo livre: a roda do mouse afasta e aproxima, e arrastar o fundo move o painel'}
      className={`${className} ${livre ? 'border-brand-500 bg-brand-500/10 text-brand-700' : ''}`}
    >
      <Move aria-hidden className="size-4" />
      <span className={livre ? 'tabular-nums' : 'hidden xl:inline'}>{livre ? `${Math.round(nivel * 100)}%` : 'Modo livre'}</span>
    </button>
  )
}

/**
 * Painel de widgets da guia ativa. O layout é livre (posição e tamanho contínuos, sem grade nem encaixe).
 * O painel rola para baixo e, como no Miro, também para a direita: x, y, w e h são medidos em "telas"
 * (1 = a largura ou a altura visível). Editando, sobra uma tela vazia abaixo e outra à direita para arrastar.
 *
 * Arrasto fluido: durante o movimento nada passa pelo React. O widget se move por transform (ou muda de tamanho
 * direto no estilo), um quadro por vez (requestAnimationFrame), e os outros widgets não são redesenhados.
 * O resultado é gravado no store só ao soltar.
 */
export function Painel() {
  const guia = useGuiasStore((s) => s.guias.find((g) => g.id === s.ativa) ?? s.guias[0])
  const editando = useGuiasStore((s) => s.editando)
  const rolagem = useRef<HTMLDivElement>(null)
  const elementos = useRef(new Map<string, HTMLDivElement>())
  const rotulo = useRef<HTMLSpanElement | null>(null)
  const [arrastandoId, setArrastandoId] = useState<string | null>(null)
  const celular = useCelular()
  // Telas ocupadas pelos widgets, mais uma vazia abaixo (e, editando, uma à direita)
  const telas = telasDe(guia) + 1
  const colunas = colunasDe(guia) + (editando ? 1 : 0)
  const guiaDoZoom = guia.id
  const livre = useZoomPainel((st) => st.livre)
  const zoom = useZoomPainel((st) => st.niveis[guia.id] ?? 1)
  // Os handlers leem os valores mais novos (ex.: segurar para editar acrescenta a coluna da direita no meio do gesto)
  const medidas = useRef({ telas, colunas, zoom })
  medidas.current = { telas, colunas, zoom }

  // Zoom ligado: a roda do mouse afasta e aproxima, mantendo parado o ponto sob o cursor (como num mapa)
  useEffect(() => {
    const caixa = rolagem.current
    if (!caixa || !livre) return
    const aoRolar = (e: WheelEvent) => {
      e.preventDefault()
      const antes = medidas.current.zoom
      const depois = entre(antes * (e.deltaY < 0 ? 1.1 : 1 / 1.1), ZOOM_MIN, ZOOM_MAX)
      if (depois === antes) return
      const r = caixa.getBoundingClientRect()
      const mx = e.clientX - r.left
      const my = e.clientY - r.top
      const px = (caixa.scrollLeft + mx) / antes
      const py = (caixa.scrollTop + my) / antes
      flushSync(() => useZoomPainel.getState().definirNivel(guiaDoZoom, depois))
      const nivel = useZoomPainel.getState().niveis[guiaDoZoom] ?? 1
      caixa.scrollLeft = px * nivel - mx
      caixa.scrollTop = py * nivel - my
    }
    caixa.addEventListener('wheel', aoRolar, { passive: false })
    return () => caixa.removeEventListener('wheel', aoRolar)
  }, [livre, guiaDoZoom])

  // Widget novo: o painel rola até ele (pode ter ido para uma tela mais abaixo)
  const quantos = useRef(guia.widgets.length)
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a quantidade de widgets da guia muda
  useEffect(() => {
    const antes = quantos.current
    quantos.current = guia.widgets.length
    if (guia.widgets.length <= antes || !rolagem.current) return
    const novo = guia.widgets[guia.widgets.length - 1]
    const alturaTela = rolagem.current.clientHeight
    rolagem.current.scrollTo({ top: Math.max(0, novo.y * alturaTela - 24), behavior: 'smooth' })
  }, [guia.widgets.length])
  // biome-ignore lint/correctness/useExhaustiveDependencies: ao trocar de guia
  useEffect(() => {
    quantos.current = guia.widgets.length
    rolagem.current?.scrollTo({ top: 0, left: 0 })
  }, [guia.id])

  const guiaId = guia.id
  const iniciar = useCallback<Iniciar>(
    (ponto, w, modo) => {
      const caixa = rolagem.current
      const el = elementos.current.get(w.id)
      if (!caixa || !el) return
      // Uma tela é a área visível do painel, na largura e na altura. Com zoom, uma tela ocupa menos pixels
      // na tela de verdade (escala), mas o transform é aplicado dentro da área ampliada (base)
      const escala = medidas.current.zoom
      const larguraBase = caixa.clientWidth
      const alturaBase = caixa.clientHeight
      const larguraTela = larguraBase * escala
      const alturaTela = alturaBase * escala
      const x0 = ponto.clientX + caixa.scrollLeft
      const y0 = ponto.clientY + caixa.scrollTop
      const orig: Geometria = { x: w.x, y: w.y, w: w.w, h: w.h }
      let atual: Geometria = orig
      let pendente: PointerEvent | null = null
      let quadro = 0
      setArrastandoId(w.id)

      const aplicar = () => {
        quadro = 0
        const ev = pendente
        if (!ev) return
        // Perto das bordas, o painel rola junto
        const r = caixa.getBoundingClientRect()
        if (ev.clientY > r.bottom - BORDA_ROLAGEM) caixa.scrollTop += 14
        else if (ev.clientY < r.top + BORDA_ROLAGEM) caixa.scrollTop -= 14
        if (ev.clientX > r.right - BORDA_ROLAGEM) caixa.scrollLeft += 14
        else if (ev.clientX < r.left + BORDA_ROLAGEM) caixa.scrollLeft -= 14

        const { telas: t, colunas: c } = medidas.current
        const dx = (ev.clientX + caixa.scrollLeft - x0) / larguraTela
        const dy = (ev.clientY + caixa.scrollTop - y0) / alturaTela
        const n = { ...orig }
        if (modo === 'mover') {
          n.x = entre(orig.x + dx, 0, c - orig.w)
          n.y = entre(orig.y + dy, 0, t - orig.h)
          // Só transform: a placa de vídeo move o widget sem recalcular o layout
          el.style.transform = `translate3d(${(n.x - orig.x) * larguraBase}px, ${(n.y - orig.y) * alturaBase}px, 0)`
        } else {
          if (modo.includes('e')) n.w = entre(orig.w + dx, LIMITE.minW, c - orig.x)
          if (modo.includes('s')) n.h = entre(orig.h + dy, LIMITE.minH, t - orig.y)
          if (modo.includes('w')) {
            n.x = entre(orig.x + dx, 0, orig.x + orig.w - LIMITE.minW)
            n.w = orig.x + orig.w - n.x
          }
          if (modo.includes('n')) {
            n.y = entre(orig.y + dy, 0, orig.y + orig.h - LIMITE.minH)
            n.h = orig.y + orig.h - n.y
          }
          el.style.left = `${(n.x / c) * 100}%`
          el.style.top = `${(n.y / t) * 100}%`
          el.style.width = `${(n.w / c) * 100}%`
          el.style.height = `${(n.h / t) * 100}%`
        }
        if (rotulo.current) rotulo.current.textContent = `${Math.round(n.w * 100)}% × ${Math.round(n.h * 100)}% da tela`
        atual = n
      }
      const mover = (ev: PointerEvent) => {
        pendente = ev
        if (!quadro) quadro = requestAnimationFrame(aplicar)
      }
      const fim = () => {
        window.removeEventListener('pointermove', mover)
        window.removeEventListener('pointerup', fim)
        window.removeEventListener('pointercancel', fim)
        if (quadro) cancelAnimationFrame(quadro)
        // Grava e redesenha na mesma passada, e só então tira o transform: o widget não pisca de volta
        flushSync(() => {
          useGuiasStore.getState().definirGeometria(guiaId, w.id, atual)
          setArrastandoId(null)
        })
        el.style.transform = ''
      }
      window.addEventListener('pointermove', mover)
      window.addEventListener('pointerup', fim)
      window.addEventListener('pointercancel', fim)
    },
    [guiaId],
  )

  const registrar = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) elementos.current.set(id, el)
    else elementos.current.delete(id)
  }, [])

  // No celular o layout livre não cabe: os widgets viram uma coluna rolável, na ordem de leitura (de cima para baixo).
  if (celular) return <PainelCelular widgets={guia.widgets} />

  // Modo livre: arrastar o fundo move o painel (as mãos do Miro); sobre um widget, o clique segue normal
  function panoramica(e: ReactPointer<HTMLDivElement>) {
    const caixa = rolagem.current
    if (!livre || !caixa || e.button !== 0 || (e.target as HTMLElement).closest('[data-widget]')) return
    let x = e.clientX
    let y = e.clientY
    const mover = (ev: PointerEvent) => {
      caixa.scrollLeft -= ev.clientX - x
      caixa.scrollTop -= ev.clientY - y
      x = ev.clientX
      y = ev.clientY
    }
    const fim = () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', fim)
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', fim)
  }

  return (
    <div ref={rolagem} onPointerDown={panoramica} className={`h-full min-h-0 overflow-auto overscroll-contain rounded-[20px] ${livre ? 'cursor-grab active:cursor-grabbing' : ''}`}>
      {/* O quadro tem "telas" vezes a altura visível e "colunas" vezes a largura */}
      <div
        className={`relative min-h-0 rounded-[20px] transition-colors duration-300 ${editando ? 'painel-editando' : ''}`}
        // zoom (e não transform: scale) muda o layout de verdade: as barras de rolagem acompanham, e o conteúdo dos widgets
        // diminui (ou cresce) junto com eles, como no Miro
        // (a porcentagem do pai já vem dividida pelo zoom: multiplicar de volta deixa o quadro com colunas × a largura real)
        style={{ height: `${telas * 100 * zoom}%`, width: `${colunas * 100 * zoom}%`, zoom }}
      >
        {guia.widgets.length === 0 && (
          <div
            className="absolute left-0 top-0 flex items-center justify-center rounded-[20px] border-2 border-dashed border-slate-300 text-sm text-slate-500"
            style={{ height: `${100 / telas}%`, width: `${100 / colunas}%` }}
          >
            Guia vazia. Use “Editar guia” e depois “Adicionar widget”.
          </div>
        )}
        {/* Editando, linhas tracejadas marcam onde começa cada tela, abaixo e à direita */}
        {editando &&
          Array.from({ length: telas - 1 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas de tela são sempre as mesmas, em ordem fixa
            <div key={`tela-${i + 2}`} aria-hidden className="pointer-events-none absolute inset-x-3 border-t border-dashed border-slate-400/60" style={{ top: `${((i + 1) / telas) * 100}%` }}>
              <span className="absolute -top-2.5 left-3 rounded-full bg-[var(--shell-canvas)] px-2 text-[11px] text-slate-500">Tela {i + 2}</span>
            </div>
          ))}
        {editando &&
          Array.from({ length: colunas - 1 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas de coluna são sempre as mesmas, em ordem fixa
            <div key={`coluna-${i + 2}`} aria-hidden className="pointer-events-none absolute inset-y-3 border-l border-dashed border-slate-400/60" style={{ left: `${((i + 1) / colunas) * 100}%` }}>
              <span className="absolute left-2 top-2 whitespace-nowrap rounded-full bg-[var(--shell-canvas)] px-2 text-[11px] text-slate-500">Arraste para cá →</span>
            </div>
          ))}
        {guia.widgets.map((w) => (
          <ItemWidget
            key={w.id}
            w={w}
            guiaId={guiaId}
            telas={telas}
            colunas={colunas}
            editando={editando}
            arrastando={arrastandoId === w.id}
            iniciar={iniciar}
            registrar={registrar}
            rotulo={arrastandoId === w.id ? rotulo : undefined}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * Um widget no painel. Memorizado: arrastar um widget não redesenha os outros.
 * Fora da edição, segurar o topo dele por SEGURAR_MS entra em "Editar guia" e já começa a arrastar.
 */
const ItemWidget = memo(function ItemWidget({
  w,
  guiaId,
  telas,
  colunas,
  editando,
  arrastando,
  iniciar,
  registrar,
  rotulo,
}: {
  w: WidgetPos
  guiaId: string
  telas: number
  colunas: number
  editando: boolean
  arrastando: boolean
  iniciar: Iniciar
  registrar: (id: string, el: HTMLDivElement | null) => void
  rotulo?: React.RefObject<HTMLSpanElement | null>
}) {
  const def = WIDGETS[w.tipo]
  const ref = useCallback((el: HTMLDivElement | null) => registrar(w.id, el), [registrar, w.id])

  function pegar(e: ReactPointer, modo: string) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    iniciar(e, w, modo)
  }

  /** Segurar o topo do widget (fora da edição) liga a edição e começa a arrastar, sem ir ao botão "Editar guia". */
  function segurar(e: ReactPointer<HTMLDivElement>) {
    if (editando || e.button !== 0 || e.pointerType === 'touch') return
    if ((e.target as HTMLElement).closest(INTERATIVO)) return
    if (e.clientY - e.currentTarget.getBoundingClientRect().top > TOPO_PEGADOR) return
    let ponto = { clientX: e.clientX, clientY: e.clientY }
    const inicio = ponto
    const cancelar = () => {
      clearTimeout(espera)
      window.removeEventListener('pointermove', acompanhar)
      window.removeEventListener('pointerup', cancelar)
      window.removeEventListener('pointercancel', cancelar)
    }
    const acompanhar = (ev: PointerEvent) => {
      ponto = { clientX: ev.clientX, clientY: ev.clientY }
      // Mexeu antes do tempo: era seleção de texto ou rolagem, não um "segurar"
      if (Math.hypot(ev.clientX - inicio.clientX, ev.clientY - inicio.clientY) > 6) cancelar()
    }
    const espera = setTimeout(() => {
      cancelar()
      window.getSelection()?.removeAllRanges()
      flushSync(() => useGuiasStore.getState().definirEdicao(true))
      iniciar(ponto, w, 'mover')
    }, SEGURAR_MS)
    window.addEventListener('pointermove', acompanhar)
    window.addEventListener('pointerup', cancelar)
    window.addEventListener('pointercancel', cancelar)
  }

  return (
    <div
      ref={ref}
      data-widget
      className={`absolute p-1.5 ${arrastando ? 'will-change-transform' : ''}`}
      style={{
        left: `${(w.x / colunas) * 100}%`,
        top: `${(w.y / telas) * 100}%`,
        width: `${(w.w / colunas) * 100}%`,
        height: `${(w.h / telas) * 100}%`,
        zIndex: arrastando ? 20 : undefined,
      }}
    >
      <div
        onPointerDown={segurar}
        className={`widget-moldura relative h-full min-h-0 rounded-[20px] ${editando ? 'editando' : ''} ${arrastando ? 'arrastando' : ''}`}
      >
        <div className={`h-full min-h-0 transition duration-300 ${editando ? 'pointer-events-none opacity-55 saturate-50' : ''}`}>
          <LimiteErro titulo={def.titulo}>
            <Suspense fallback={<div className="card h-full animate-pulse" />}>
              <def.Componente className="h-full" widgetId={w.id} opcoes={w.opcoes} />
            </Suspense>
          </LimiteErro>
        </div>

        {editando && (
          <>
            <div
              onPointerDown={(e) => pegar(e, 'mover')}
              className="barra-edicao absolute inset-x-0 top-0 flex h-10 cursor-grab touch-none select-none items-center gap-2 rounded-t-[20px] border-b border-slate-200 bg-white px-3 text-sm font-semibold active:cursor-grabbing"
            >
              <GripVertical aria-hidden className="size-4 text-slate-400" />
              <span aria-hidden className="flex text-brand-600 [&>svg]:size-4">{def.icone}</span>
              <span className="min-w-0 flex-1 truncate">{def.titulo}</span>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => useGuiasStore.getState().removerWidget(guiaId, w.id)}
                aria-label={`Remover ${def.titulo}`}
                className="flex size-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-red-50 hover:text-red-600"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            {arrastando && (
              <span ref={rotulo} className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white">
                {Math.round(w.w * 100)}% × {Math.round(w.h * 100)}% da tela
              </span>
            )}
            {ALCAS.map((a) => (
              <div key={a.modo} onPointerDown={(e) => pegar(e, a.modo)} className={`alca group/alca absolute z-10 touch-none ${a.area}`}>
                <span aria-hidden className={`absolute ${a.modo.length === 2 ? 'border-brand-500' : 'bg-brand-500'} ${a.barra}`} />
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
})

function PainelCelular({ widgets }: { widgets: WidgetPos[] }) {
  const ordem = [...widgets].sort((a, b) => a.y - b.y || a.x - b.x)
  if (ordem.length === 0)
    return (
      <div className="flex h-full items-center justify-center rounded-[20px] border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
        Guia vazia. Adicione widgets pelo computador ou crie uma guia a partir de um modelo.
      </div>
    )
  return (
    <div className="h-full space-y-3 overflow-y-auto overscroll-contain pb-6">
      {ordem.map((w) => {
        const def = WIDGETS[w.tipo]
        // Altura proporcional à do layout do computador, dentro de limites confortáveis para o polegar
        const altura = Math.round(Math.min(620, Math.max(340, w.h * 900)))
        return (
          <div key={w.id} style={{ height: altura }}>
            <LimiteErro titulo={def.titulo}>
              <Suspense fallback={<div className="card h-full animate-pulse" />}>
                <def.Componente className="h-full" widgetId={w.id} opcoes={w.opcoes} />
              </Suspense>
            </LimiteErro>
          </div>
        )
      })}
    </div>
  )
}
