import { ROSTOS } from '../lib/rostos'

/** Carinha de um humor do Handy, em SVG (substitui os emojis). */
export function RostoHumor({ humor, className = 'size-7' }: { humor: string; className?: string }) {
  const formas = ROSTOS[humor] ?? ROSTOS.contente
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx={12} cy={12} r={10} />
      {formas.map((f, i) =>
        f.tipo === 'circle' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa, a posição é a identidade
          <circle key={i} cx={f.cx} cy={f.cy} r={f.r} fill={f.preenchido ?? 'none'} stroke={f.preenchido && f.preenchido !== 'currentColor' ? 'none' : undefined} />
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: idem
          <path key={i} d={f.d} fill={f.preenchido ?? 'none'} stroke={f.preenchido && f.preenchido !== 'currentColor' ? 'none' : undefined} />
        ),
      )}
    </svg>
  )
}
