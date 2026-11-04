import type { Local } from '../types'

interface Props {
  origem?: Local | null
  destino?: Local | null
}

/**
 * TODO: renderizar o trajeto com Leaflet + OpenStreetMap
 * (react-leaflet, tiles de https://tile.openstreetmap.org, marcadores origem/destino).
 * Por enquanto o componente é um espaço reservado e não renderiza nada.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function MapaTrajeto(_props: Props) {
  return null
}
