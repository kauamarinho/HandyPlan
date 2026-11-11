import { GripVertical, X } from 'lucide-react'
import { Suspense, useRef, useState, type PointerEvent as ReactPointer } from 'react'
import { WIDGETS } from '../../widgets/registro'
import { useCelular } from '../../lib/useCelular'
import { LimiteErro } from '../ui/LimiteErro'
import { LIMITE, useGuiasStore, type Geometria, type WidgetPos } from '../../stores/guiasStore'

const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/**
 * Alças de redimensionamento: a área de toque (invisível, generosa) e a barrinha visível dentro dela.
 * Bordas têm uma barrinha no meio; cantos, um ponto. Só aparecem com o mouse sobre o componente.
 */
const ALCAS: { modo: string; area: string; barra: string }[] = [
  { modo: 'n', area: 'inset-x-6 -top-1.5 h-3 cursor-ns-resize', barra: 'left-1/2 top-1/2 h-1 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 's', area: 'inset-x-6 -bottom-1.5 h-3 cursor-ns-resize', barra: 'left-1/2 top-1/2 h-1 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'w', area: 'inset-y-6 -left-1.5 w-3 cursor-ew-resize', barra: 'left-1/2 top-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'e', area: 'inset-y-6 -right-1.5 w-3 cursor-ew-resize', barra: 'left-1/2 top-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'nw', area: '-left-1.5 -top-1.5 size-5 cursor-nwse-resize', barra: 'left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'ne', area: '-right-1.5 -top-1.5 size-5 cursor-nesw-resize', barra: 'left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'sw', area: '-bottom-1.5 -left-1.5 size-5 cursor-nesw-resize', barra: 'left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full' },
  { modo: 'se', area: '-bottom-1.5 -right-1.5 size-5 cursor-nwse-resize', barra: 'left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full' },
]

/**
 * Painel de widgets da guia ativa. O layout é livre (posição e tamanho contínuos, sem grade nem encaixe).
 * Durante o arrasto só o estado local muda (fluido); o resultado é gravado ao soltar.
 */
export function Painel() {
  const guia = useGuiasStore((s) => s.guias.find((g) => g.id === s.ativa) ?? s.guias[0])
  const editando = useGuiasStore((s) => s.editando)
  const area = useRef<HTMLDivElement>(null)
  const [arrasto, setArrasto] = useState<({ id: string } & Geometria) | null>(null)
  const celular = useCelular()

  function iniciar(e: ReactPointer, w: WidgetPos, modo: string) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const r = area.current!.getBoundingClientRect()
    const x0 = e.clientX
    const y0 = e.clientY
    const orig: Geometria = { x: w.x, y: w.y, w: w.w, h: w.h }
    let atual: Geometria = orig
    setArrasto({ id: w.id, ...orig })

    const mover = (ev: PointerEvent) => {
      const dx = (ev.clientX - x0) / r.width
      const dy = (ev.clientY - y0) / r.height
      const n = { ...orig }
      if (modo === 'mover') {
        n.x = entre(orig.x + dx, 0, 1 - orig.w)
        n.y = entre(orig.y + dy, 0, 1 - orig.h)
      } else {
        if (modo.includes('e')) n.w = entre(orig.w + dx, LIMITE.minW, 1 - orig.x)
        if (modo.includes('s')) n.h = entre(orig.h + dy, LIMITE.minH, 1 - orig.y)
        if (modo.includes('w')) {
          n.x = entre(orig.x + dx, 0, orig.x + orig.w - LIMITE.minW)
          n.w = orig.x + orig.w - n.x
        }
        if (modo.includes('n')) {
          n.y = entre(orig.y + dy, 0, orig.y + orig.h - LIMITE.minH)
          n.h = orig.y + orig.h - n.y
        }
      }
      atual = n
      setArrasto({ id: w.id, ...n })
    }
    const fim = () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', fim)
      window.removeEventListener('pointercancel', fim)
      useGuiasStore.getState().definirGeometria(guia.id, w.id, atual)
      setArrasto(null)
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', fim)
    window.addEventListener('pointercancel', fim)
  }

  // No celular o layout livre não cabe: os widgets viram uma coluna rolável, na ordem de leitura (de cima para baixo).
  if (celular) return <PainelCelular widgets={guia.widgets} />

  return (
    <div ref={area} className={`relative h-full min-h-0 overflow-hidden rounded-[20px] transition-colors duration-300 ${editando ? 'painel-editando' : ''}`}>
      {guia.widgets.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center rounded-[20px] border-2 border-dashed border-slate-300 text-sm text-slate-500">
          Guia vazia. Use “Editar guia” e depois “Adicionar widget”.
        </div>
      )}
      {guia.widgets.map((w) => {
        const def = WIDGETS[w.tipo]
        const g = arrasto?.id === w.id ? arrasto : w
        return (
          <div
            key={w.id}
            className="absolute p-1.5"
            style={{
              left: `${g.x * 100}%`,
              top: `${g.y * 100}%`,
              width: `${g.w * 100}%`,
              height: `${g.h * 100}%`,
              zIndex: arrasto?.id === w.id ? 20 : undefined,
            }}
          >
            <div
              className={`widget-moldura relative h-full min-h-0 rounded-[20px] ${editando ? 'editando' : ''} ${arrasto?.id === w.id ? 'arrastando' : ''}`}
            >
              <div className={`h-full min-h-0 transition duration-300 ${editando ? 'pointer-events-none opacity-55 saturate-50' : ''}`}>
                <LimiteErro titulo={def.titulo}>
                  <Suspense fallback={<div className="card h-full animate-pulse" />}>
                    <def.Componente className="h-full" widgetId={w.id} />
                  </Suspense>
                </LimiteErro>
              </div>

              {editando && (
                <>
                  <div
                    onPointerDown={(e) => iniciar(e, w, 'mover')}
                    className="barra-edicao absolute inset-x-0 top-0 flex h-10 cursor-grab touch-none select-none items-center gap-2 rounded-t-[20px] border-b border-slate-200 bg-white px-3 text-sm font-semibold active:cursor-grabbing"
                  >
                    <GripVertical aria-hidden className="size-4 text-slate-400" />
                    <span aria-hidden className="flex text-brand-600 [&>svg]:size-4">{def.icone}</span>
                    <span className="min-w-0 flex-1 truncate">{def.titulo}</span>
                    <button type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => useGuiasStore.getState().removerWidget(guia.id, w.id)}
                      aria-label={`Remover ${def.titulo}`}
                      className="flex size-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                  {arrasto?.id === w.id && (
                    <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white">
                      {Math.round(g.w * 100)}% × {Math.round(g.h * 100)}%
                    </span>
                  )}
                  {ALCAS.map((a) => (
                    <div key={a.modo} onPointerDown={(e) => iniciar(e, w, a.modo)} className={`alca group/alca absolute z-10 touch-none ${a.area}`}>
                      <span aria-hidden className={`absolute bg-brand-500 ${a.barra}`} />
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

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
                <def.Componente className="h-full" widgetId={w.id} />
              </Suspense>
            </LimiteErro>
          </div>
        )
      })}
    </div>
  )
}
