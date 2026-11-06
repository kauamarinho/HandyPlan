import { ROSTOS } from './rostos'

/** Carinha de um humor do Handy em SVG (mesmo desenho do app, em rostos.ts). */
export function Rosto({ humor, tamanho = 30 }: { humor: string; tamanho?: number }) {
  const formas = ROSTOS[humor] ?? ROSTOS.contente
  const traco = (p?: string) => (p && p !== 'currentColor' ? 'none' : undefined)
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx={12} cy={12} r={10} />
      {formas.map((f, i) =>
        f.tipo === 'circle' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa
          <circle key={i} cx={f.cx} cy={f.cy} r={f.r} fill={f.preenchido ?? 'none'} stroke={traco(f.preenchido)} />
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa
          <path key={i} d={f.d} fill={f.preenchido ?? 'none'} stroke={traco(f.preenchido)} />
        ),
      )}
    </svg>
  )
}
