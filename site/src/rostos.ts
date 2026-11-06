/**
 * Carinhas dos humores do Handy em SVG (traço no estilo dos ícones Lucide), no lugar de emojis.
 * Só dados: o app (React) e o site (Astro) desenham a partir daqui. viewBox 0 0 24 24.
 */
export type Forma =
  | { tipo: 'path'; d: string; preenchido?: string }
  | { tipo: 'circle'; cx: number; cy: number; r: number; preenchido?: string }

const OLHOS_PONTO: Forma[] = [
  { tipo: 'circle', cx: 8.6, cy: 10, r: 1.15, preenchido: 'currentColor' },
  { tipo: 'circle', cx: 15.4, cy: 10, r: 1.15, preenchido: 'currentColor' },
]
const AZUL = '#60a5fa'
const VERMELHO = '#ef4444'

export const ROSTOS: Record<string, Forma[]> = {
  contente: [...OLHOS_PONTO, { tipo: 'path', d: 'M8.2 14.4q3.8 3 7.6 0' }],
  feliz: [
    { tipo: 'path', d: 'M7 10.6q1.6-2.2 3.2 0' },
    { tipo: 'path', d: 'M13.8 10.6q1.6-2.2 3.2 0' },
    { tipo: 'path', d: 'M7.6 13.4h8.8q-1 4.4-4.4 4.4t-4.4-4.4z' },
  ],
  triste: [
    ...OLHOS_PONTO,
    { tipo: 'path', d: 'M7 8.6l3-1.2M17 8.6l-3-1.2' },
    { tipo: 'path', d: 'M8.6 16.6q3.4-2.8 6.8 0' },
  ],
  raiva: [
    ...OLHOS_PONTO,
    { tipo: 'path', d: 'M7 7.4l3.2 1.6M17 7.4l-3.2 1.6' },
    { tipo: 'path', d: 'M9 16.2q3-1.4 6 0' },
  ],
  chorando: [
    { tipo: 'path', d: 'M7 9.4q1.6 2 3.2 0M13.8 9.4q1.6 2 3.2 0' },
    { tipo: 'path', d: 'M8.6 13q-1.3 2 0 3 1.3-1 0-3z', preenchido: AZUL },
    { tipo: 'path', d: 'M15.4 13q-1.3 2 0 3 1.3-1 0-3z', preenchido: AZUL },
    { tipo: 'path', d: 'M9.6 17q2.4-1.8 4.8 0' },
  ],
  surpreso: [
    { tipo: 'circle', cx: 8.6, cy: 9.8, r: 1.6, preenchido: 'currentColor' },
    { tipo: 'circle', cx: 15.4, cy: 9.8, r: 1.6, preenchido: 'currentColor' },
    { tipo: 'circle', cx: 12, cy: 15.4, r: 1.8 },
  ],
  apaixonado: [
    { tipo: 'path', d: 'M8.6 11.9l-2-1.9a1.2 1.2 0 0 1 2-1.3 1.2 1.2 0 0 1 2 1.3z', preenchido: VERMELHO },
    { tipo: 'path', d: 'M15.4 11.9l-2-1.9a1.2 1.2 0 0 1 2-1.3 1.2 1.2 0 0 1 2 1.3z', preenchido: VERMELHO },
    { tipo: 'path', d: 'M8.2 14.4q3.8 3 7.6 0' },
  ],
  sonolento: [
    { tipo: 'path', d: 'M7.2 10.4h3M13.8 10.4h3' },
    { tipo: 'path', d: 'M10.6 15.4q1.4.8 2.8 0' },
    { tipo: 'path', d: 'M17.5 3.5h3l-3 3h3' },
  ],
}
