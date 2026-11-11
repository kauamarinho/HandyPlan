import { Suspense } from 'react'
import { HandyFlat } from '../HandyFlat'
import { LimiteErro } from '../ui/LimiteErro'
import { cssDoFundo, useAparenciaStore } from '../../lib/aparencia'
import { telasDe, type Guia, type TipoWidget } from '../../stores/guiasStore'
import { WIDGETS } from '../../widgets/registro'

/**
 * Retrato de um componente: o próprio widget, com os dados da pessoa, desenhado em tamanho real e reduzido.
 * É só imagem (inert): não recebe clique nem foco. O Handy usa a figura do mascote, para não abrir um
 * canvas 3D por miniatura.
 */
export function Miniatura({ tipo, className = '' }: { tipo: TipoWidget; className?: string }) {
  const visual = useAparenciaStore((s) => s.handy)
  const paleta = useAparenciaStore((s) => s.paleta)
  const def = WIDGETS[tipo]
  if (tipo === 'handy')
    return (
      <span aria-hidden className={`flex items-end justify-center overflow-hidden ${className}`} style={{ background: cssDoFundo(visual, paleta) }}>
        <HandyFlat className="h-[88%]" />
      </span>
    )
  // O retrato respeita a proporção do tamanho sugerido: um componente largo e baixo aparece largo e baixo
  const largura = (def.w / 12) * 1040
  const altura = (def.h / 12) * 660
  const escala = Math.min(156 / altura, 300 / largura)
  return (
    <span aria-hidden className={`relative block overflow-hidden ${className}`}>
      <span inert className="pointer-events-none absolute left-1/2 top-1/2 block origin-center select-none" style={{ width: largura, height: altura, transform: `translate(-50%, -50%) scale(${escala})` }}>
        <LimiteErro titulo={def.titulo}>
          <Suspense fallback={<span className="card block h-full animate-pulse" />}>
            <def.Componente className="h-full" widgetId={`previa-${tipo}`} />
          </Suspense>
        </LimiteErro>
      </span>
    </span>
  )
}

/** Planta de uma guia: cada componente no lugar e no tamanho em que está, com o próprio ícone. */
export function PlantaGuia({ guia, className = '' }: { guia: Guia; className?: string }) {
  // Guias com mais de uma tela aparecem inteiras, achatadas na mesma caixa
  const telas = telasDe(guia)
  if (guia.widgets.length === 0)
    return (
      <span aria-hidden className={`flex items-center justify-center text-xs text-slate-500 ${className}`}>
        Guia vazia
      </span>
    )
  return (
    <span aria-hidden className={`block p-3 ${className}`}>
      <span className="relative block h-full w-full">
        {guia.widgets.map((w) => (
          <span
            key={w.id}
            className="absolute flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 [&>svg]:size-4"
            style={{ left: `calc(${w.x * 100}% + 2px)`, top: `calc(${(w.y / telas) * 100}% + 2px)`, width: `calc(${w.w * 100}% - 4px)`, height: `calc(${(w.h / telas) * 100}% - 4px)` }}
          >
            {WIDGETS[w.tipo].icone}
          </span>
        ))}
      </span>
    </span>
  )
}
