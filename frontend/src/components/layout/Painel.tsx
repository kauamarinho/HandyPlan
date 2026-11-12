import { GripVertical, X } from 'lucide-react'
import { Suspense, useEffect, useRef, useState, type PointerEvent as ReactPointer } from 'react'
import { WIDGETS } from '../../widgets/registro'
import { useCelular } from '../../lib/useCelular'
import { LimiteErro } from '../ui/LimiteErro'
import { LIMITE, telasDe, useGuiasStore, type Geometria, type WidgetPos } from '../../stores/guiasStore'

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

/**
 * Painel de widgets da guia ativa. O layout é livre (posição e tamanho contínuos, sem grade nem encaixe).
 * O painel sempre rola, como a barra lateral: abaixo do último widget sobra uma tela vazia, para onde dá para
 * arrastar (em "Editar guia") ou adicionar widgets; ao ocupá-la, a próxima aparece sozinha. Durante o arrasto só o estado local
 * muda (fluido); o resultado é gravado ao soltar.
 */
export function Painel() {
  const guia = useGuiasStore((s) => s.guias.find((g) => g.id === s.ativa) ?? s.guias[0])
  const editando = useGuiasStore((s) => s.editando)
  const rolagem = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const [arrasto, setArrasto] = useState<({ id: string } & Geometria) | null>(null)
  const celular = useCelular()
  // Telas ocupadas pelos widgets, mais uma vazia abaixo
  const telas = telasDe(guia) + 1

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
  useEffect(() => {
    quantos.current = guia.widgets.length
    rolagem.current?.scrollTo({ top: 0 })
    // biome-ignore lint/correctness/useExhaustiveDependencies: ao trocar de guia
  }, [guia.id])

  function iniciar(e: ReactPointer, w: WidgetPos, modo: string) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const r = area.current!.getBoundingClientRect()
    const caixa = rolagem.current!
    // y e h em telas: a altura de uma tela é a altura visível do painel
    const alturaTela = r.height / telas
    const x0 = e.clientX
    const y0 = e.clientY + caixa.scrollTop
    const orig: Geometria = { x: w.x, y: w.y, w: w.w, h: w.h }
    let atual: Geometria = orig
    setArrasto({ id: w.id, ...orig })

    const mover = (ev: PointerEvent) => {
      // Perto da borda de cima ou de baixo, o painel rola junto
      const caixaR = caixa.getBoundingClientRect()
      if (ev.clientY > caixaR.bottom - BORDA_ROLAGEM) caixa.scrollTop += 14
      else if (ev.clientY < caixaR.top + BORDA_ROLAGEM) caixa.scrollTop -= 14
      const dx = (ev.clientX - x0) / r.width
      const dy = (ev.clientY + caixa.scrollTop - y0) / alturaTela
      const n = { ...orig }
      if (modo === 'mover') {
        n.x = entre(orig.x + dx, 0, 1 - orig.w)
        n.y = entre(orig.y + dy, 0, telas - orig.h)
      } else {
        if (modo.includes('e')) n.w = entre(orig.w + dx, LIMITE.minW, 1 - orig.x)
        if (modo.includes('s')) n.h = entre(orig.h + dy, LIMITE.minH, telas - orig.y)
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
    <div ref={rolagem} className="h-full min-h-0 overflow-y-auto overscroll-contain rounded-[20px]">
    {/* O quadro tem "telas" vezes a altura visível; y e h dos widgets são frações de uma tela */}
    <div
      ref={area}
      className={`relative min-h-0 rounded-[20px] transition-colors duration-300 ${editando ? 'painel-editando' : ''}`}
      style={{ height: `${telas * 100}%` }}
    >
      {guia.widgets.length === 0 && (
        <div className="absolute inset-x-0 top-0 flex items-center justify-center rounded-[20px] border-2 border-dashed border-slate-300 text-sm text-slate-500" style={{ height: `${100 / telas}%` }}>
          Guia vazia. Use “Editar guia” e depois “Adicionar widget”.
        </div>
      )}
      {/* Editando, uma linha tracejada marca onde começa cada tela */}
      {editando &&
        Array.from({ length: telas - 1 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: as linhas de tela são sempre as mesmas, em ordem fixa
          <div key={`tela-${i + 2}`} aria-hidden className="pointer-events-none absolute inset-x-3 border-t border-dashed border-slate-400/60" style={{ top: `${((i + 1) / telas) * 100}%` }}>
            <span className="absolute -top-2.5 right-0 rounded-full bg-[var(--shell-canvas)] px-2 text-[11px] text-slate-500">Tela {i + 2}</span>
          </div>
        ))}
      {guia.widgets.map((w) => {
        const def = WIDGETS[w.tipo]
        const g = arrasto?.id === w.id ? arrasto : w
        return (
          <div
            key={w.id}
            className="absolute p-1.5"
            style={{
              left: `${g.x * 100}%`,
              top: `${(g.y / telas) * 100}%`,
              width: `${g.w * 100}%`,
              height: `${(g.h / telas) * 100}%`,
              zIndex: arrasto?.id === w.id ? 20 : undefined,
            }}
          >
            <div
              className={`widget-moldura relative h-full min-h-0 rounded-[20px] ${editando ? 'editando' : ''} ${arrasto?.id === w.id ? 'arrastando' : ''}`}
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
                      {Math.round(g.w * 100)}% × {Math.round(g.h * 100)}% da tela
                    </span>
                  )}
                  {ALCAS.map((a) => (
                    <div key={a.modo} onPointerDown={(e) => iniciar(e, w, a.modo)} className={`alca group/alca absolute z-10 touch-none ${a.area}`}>
                      <span aria-hidden className={`absolute ${a.modo.length === 2 ? 'border-brand-500' : 'bg-brand-500'} ${a.barra}`} />
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )
      })}
    </div>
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
                <def.Componente className="h-full" widgetId={w.id} opcoes={w.opcoes} />
              </Suspense>
            </LimiteErro>
          </div>
        )
      })}
    </div>
  )
}
