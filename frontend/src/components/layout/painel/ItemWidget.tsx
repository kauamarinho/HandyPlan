import { ArrowRight, GripVertical, X } from 'lucide-react'
import { memo, Suspense, useCallback, type PointerEvent as ReactPointer } from 'react'
import { flushSync } from 'react-dom'
import { useT } from '../../../lib/i18n'
import type { Lado } from '../../../lib/conexoes'
import { ajustarPorTeclado } from '../../../lib/tecladoPainel'
import { useGuiasStore, type WidgetPos } from '../../../stores/guiasStore'
import { WIDGETS } from '../../../widgets/registro'
import { LimiteErro } from '../../ui/LimiteErro'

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


const LADOS: { lado: Lado; posicao: string }[] = [
  { lado: 'cima', posicao: 'left-1/2 -top-2 -translate-x-1/2' },
  { lado: 'direita', posicao: '-right-2 top-1/2 -translate-y-1/2' },
  { lado: 'baixo', posicao: 'left-1/2 -bottom-2 -translate-x-1/2' },
  { lado: 'esquerda', posicao: '-left-2 top-1/2 -translate-y-1/2' },
]

/** Segurar o topo de um widget por esse tempo (ms) entra em "Editar guia" e já começa a arrastar. */
const SEGURAR_MS = 150
/** Faixa do topo do widget (px) que vale como "pegador", como a barra de edição. */
const TOPO_PEGADOR = 56
const INTERATIVO = 'button, a, input, textarea, select, label, [role="switch"], [role="combobox"], [contenteditable="true"]'

export type Ligar = (e: ReactPointer, w: WidgetPos, lado: Lado) => void

export type Iniciar = (ponto: { clientX: number; clientY: number }, w: WidgetPos, modo: string) => void

/**
 * Um widget no painel. Memorizado: arrastar um widget não redesenha os outros.
 * Fora da edição, segurar o topo dele por SEGURAR_MS entra em "Editar guia" e já começa a arrastar.
 */
export const ItemWidget = memo(function ItemWidget({
  w,
  guiaId,
  telas,
  colunas,
  origemX,
  origemY,
  editando,
  arrastando,
  livre,
  selecionado,
  alvo,
  selecionar,
  ligar,
  iniciar,
  registrar,
  rotulo,
}: {
  w: WidgetPos
  guiaId: string
  telas: number
  colunas: number
  /** Quanto o quadro se estende antes do ponto (0, 0), em telas (ver origemDoQuadro) */
  origemX: number
  origemY: number
  editando: boolean
  arrastando: boolean
  /** Modo livre: o widget pode ser selecionado e ligado a outro por uma seta */
  livre: boolean
  selecionado: boolean
  /** O ponteiro está sobre ele no meio de uma seta */
  alvo: boolean
  selecionar: (id: string) => void
  ligar: Ligar
  iniciar: Iniciar
  registrar: (id: string, el: HTMLDivElement | null) => void
  rotulo?: React.RefObject<HTMLSpanElement | null>
}) {
  const t = useT()
  const def = WIDGETS[w.tipo]
  const ref = useCallback((el: HTMLDivElement | null) => registrar(w.id, el), [registrar, w.id])

  function pegar(e: ReactPointer, modo: string) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    iniciar(e, w, modo)
  }

  /** Setas movem o widget; Shift + setas o redimensionam (alternativa ao arrasto, para quem não usa mouse). */
  function teclado(e: React.KeyboardEvent) {
    const nova = ajustarPorTeclado(w, e.key, e.shiftKey, telas, colunas, { x: origemX, y: origemY })
    if (!nova) return
    e.preventDefault()
    useGuiasStore.getState().definirGeometria(guiaId, w.id, nova)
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
      onPointerDownCapture={() => livre && !editando && selecionar(w.id)}
      className={`absolute p-1.5 ${arrastando ? 'will-change-transform' : ''}`}
      style={{
        left: `${((w.x + origemX) / colunas) * 100}%`,
        top: `${((w.y + origemY) / telas) * 100}%`,
        width: `${(w.w / colunas) * 100}%`,
        height: `${(w.h / telas) * 100}%`,
        zIndex: arrastando ? 20 : undefined,
      }}
    >
      <div
        onPointerDown={segurar}
        className={`widget-moldura relative h-full min-h-0 rounded-[20px] ${editando ? 'editando' : ''} ${arrastando ? 'arrastando' : ''} ${selecionado && livre ? 'ring-2 ring-brand-500' : ''} ${alvo ? 'ring-4 ring-brand-500/60' : ''}`}
      >
        <div className={`h-full min-h-0 transition duration-300 ${editando ? 'pointer-events-none opacity-55 saturate-50' : ''}`}>
          <LimiteErro titulo={def.titulo}>
            <Suspense fallback={<div className="card h-full animate-pulse" />}>
              <def.Componente className="h-full" widgetId={w.id} opcoes={w.opcoes} />
            </Suspense>
          </LimiteErro>
        </div>

        {/* Modo livre, widget selecionado: um losango em cada lado; arraste até outro widget para ligar com uma seta */}
        {selecionado && livre && !editando &&
          LADOS.map((l) => (
            <button
              key={l.lado}
              type="button"
              onPointerDown={(e) => ligar(e, w, l.lado)}
              aria-label={`${t('ligarWidget')} (${def.titulo})`}
              title={t('ligarWidget')}
              className={`absolute z-20 flex size-4 cursor-crosshair touch-none items-center justify-center rounded-md bg-brand-600 text-[#ffffff] shadow-md outline-none transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-brand-300 ${l.posicao}`}
              // O zoom do painel encolhe tudo, inclusive o losango: a escala inversa o mantém do mesmo tamanho na tela
              style={{ rotate: '45deg', scale: 'calc(1 / var(--z, 1))' }}
            >
              <ArrowRight aria-hidden className="size-2.5" style={{ rotate: '-45deg' }} />
            </button>
          ))}

        {editando && (
          <>
            <div
              onPointerDown={(e) => pegar(e, 'mover')}
              className="barra-edicao absolute inset-x-0 top-0 flex h-10 cursor-grab touch-none select-none items-center gap-2 rounded-t-[20px] border-b border-slate-200 bg-white px-3 text-sm font-semibold active:cursor-grabbing"
            >
              <button
                type="button"
                onKeyDown={teclado}
                aria-label={`${def.titulo}. ${t('moverComTeclado')}`}
                title={t('moverComTeclado')}
                className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <GripVertical aria-hidden className="size-4" />
              </button>
              <span aria-hidden className="flex text-brand-600 [&>svg]:size-4">{def.icone}</span>
              <span className="min-w-0 flex-1 truncate">{def.titulo}</span>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => useGuiasStore.getState().removerWidget(guiaId, w.id)}
                aria-label={`${t('removerWidget')} ${def.titulo}`}
                className="flex size-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-red-50 hover:text-red-600"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            {arrastando && (
              <span ref={rotulo} className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white">
                {Math.round(w.w * 100)}% × {Math.round(w.h * 100)}% {t('daTela')}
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
