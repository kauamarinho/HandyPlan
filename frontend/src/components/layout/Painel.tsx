import { GripVertical, X } from 'lucide-react'
import { Suspense, useRef, useState, type PointerEvent as ReactPointer } from 'react'
import { WIDGETS } from '../../widgets/registro'
import { LimiteErro } from '../ui/LimiteErro'
import { LIMITE, useGuiasStore, type Geometria, type WidgetPos } from '../../stores/guiasStore'

const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/** Alças de redimensionamento: borda ou canto -> direções (n/s/e/w). */
const ALCAS: { modo: string; classe: string }[] = [
  { modo: 'n', classe: 'inset-x-4 -top-1 h-3 cursor-ns-resize' },
  { modo: 's', classe: 'inset-x-4 -bottom-1 h-3 cursor-ns-resize' },
  { modo: 'w', classe: 'inset-y-4 -left-1 w-3 cursor-ew-resize' },
  { modo: 'e', classe: 'inset-y-4 -right-1 w-3 cursor-ew-resize' },
  { modo: 'nw', classe: '-left-1 -top-1 size-5 cursor-nwse-resize' },
  { modo: 'ne', classe: '-right-1 -top-1 size-5 cursor-nesw-resize' },
  { modo: 'sw', classe: '-bottom-1 -left-1 size-5 cursor-nesw-resize' },
  { modo: 'se', classe: '-bottom-1 -right-1 size-5 cursor-nwse-resize' },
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

  return (
    <div ref={area} className="relative h-full min-h-0 overflow-hidden">
      {guia.widgets.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-sm text-slate-500">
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
            <div className={`relative h-full min-h-0 ${editando ? 'rounded-2xl outline-2 outline-dashed outline-slate-400' : ''}`}>
              <div className={`h-full min-h-0 ${editando ? 'pointer-events-none opacity-30 blur-[1px]' : ''}`}>
                <LimiteErro titulo={def.titulo}>
                  <Suspense fallback={<div className="card h-full" />}>
                    <def.Componente className="h-full" />
                  </Suspense>
                </LimiteErro>
              </div>

              {editando && (
                <>
                  <div
                    onPointerDown={(e) => iniciar(e, w, 'mover')}
                    className="absolute inset-x-0 top-0 flex h-10 cursor-grab touch-none select-none items-center gap-2 rounded-t-2xl bg-slate-100 px-3 text-sm font-semibold active:cursor-grabbing"
                  >
                    <GripVertical aria-hidden className="size-4 text-slate-400" />
                    <span aria-hidden className="flex text-slate-500 [&>svg]:size-4">{def.icone}</span>
                    <span className="min-w-0 flex-1 truncate">{def.titulo}</span>
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => useGuiasStore.getState().removerWidget(guia.id, w.id)}
                      aria-label={`Remover ${def.titulo}`}
                      className="flex size-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                  {ALCAS.map((a) => (
                    <div key={a.modo} onPointerDown={(e) => iniciar(e, w, a.modo)} className={`absolute z-10 touch-none ${a.classe}`} />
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
