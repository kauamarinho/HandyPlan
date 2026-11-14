import { X } from 'lucide-react'
import { curva, setaEntre, type Lado, type Ponto } from '../../../lib/conexoes'
import type { Conexao, WidgetPos } from '../../../stores/guiasStore'

/** A seta que está sendo puxada de um losango, antes de soltar. */
export interface LigacaoEmCurso {
  inicio: Ponto
  lado: Lado
  fim: Ponto
}

// Azul fixo, como a seta do Miro: não muda com a cor de destaque
const COR = '#2563eb'

/**
 * As setas do modo livre, desenhadas por cima do quadro (em pixels do quadro, antes do zoom: o zoom do painel escala
 * tudo junto). Clicar numa seta a seleciona e mostra o botão de apagar; Delete também apaga.
 */
export function Conexoes({
  widgets,
  conexoes,
  larguraTela,
  alturaTela,
  ocultarDe,
  selecionada,
  aoSelecionar,
  aoApagar,
  rotuloApagar,
  emCurso,
  zoom,
}: {
  widgets: WidgetPos[]
  conexoes: Conexao[]
  larguraTela: number
  alturaTela: number
  /** Widget que está sendo arrastado: as setas dele somem até soltar, porque o desenho ainda não acompanha o movimento */
  ocultarDe: string | null
  selecionada: string | null
  aoSelecionar: (id: string | null) => void
  aoApagar: (id: string) => void
  rotuloApagar: string
  emCurso: LigacaoEmCurso | null
  /** Zoom do painel: espessura e pontas são divididas por ele para a seta ter o mesmo tamanho em qualquer zoom */
  zoom: number
}) {
  const porId = new Map(widgets.map((w) => [w.id, w]))
  const setas = conexoes.flatMap((c) => {
    const de = porId.get(c.de)
    const para = porId.get(c.para)
    if (!de || !para || c.de === ocultarDe || c.para === ocultarDe) return []
    return [{ c, seta: setaEntre(de, para, larguraTela, alturaTela, c.ladoDe && c.ladoPara ? [c.ladoDe, c.ladoPara] : undefined) }]
  })
  const temporaria = emCurso ? curva(emCurso.inicio, emCurso.lado, emCurso.fim, null) : null
  const apagavel = setas.find((s) => s.c.id === selecionada)

  return (
    <div aria-hidden={setas.length === 0 && !temporaria} className="pointer-events-none absolute inset-0 z-10">
      <svg className="absolute inset-0 size-full overflow-visible" role="img" aria-label="Setas entre widgets">
        <defs>
          <marker id="ponta-handy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth={9 / zoom} markerHeight={9 / zoom} markerUnits="userSpaceOnUse" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={COR} />
          </marker>
        </defs>
        {setas.map(({ c, seta }) => (
          <g key={c.id}>
            {/* Faixa larga e invisível: facilita acertar a seta com o mouse */}
            <path
              d={seta.d}
              fill="none"
              stroke="transparent"
              strokeWidth={18 / zoom}
              style={{ pointerEvents: "stroke", cursor: "pointer" }}
              onPointerDown={(e) => {
                e.stopPropagation()
                aoSelecionar(c.id)
              }}
            />
            <path d={seta.d} fill="none" stroke={COR} strokeWidth={(selecionada === c.id ? 4 : 2.5) / zoom} strokeLinecap="round" markerEnd="url(#ponta-handy)" />
          </g>
        ))}
        {temporaria && <path d={temporaria.d} fill="none" stroke={COR} strokeWidth={2.5 / zoom} strokeDasharray={`${6 / zoom} ${5 / zoom}`} strokeLinecap="round" markerEnd="url(#ponta-handy)" />}
      </svg>
      {apagavel && (
        <button
          type="button"
          aria-label={rotuloApagar}
          title={rotuloApagar}
          onClick={() => aoApagar(apagavel.c.id)}
          className="pointer-events-auto absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--color-white)] text-red-600 shadow-md ring-1 ring-slate-200 hover:bg-red-50"
          style={{ left: apagavel.seta.meio.x, top: apagavel.seta.meio.y, scale: 1 / zoom }}
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  )
}
