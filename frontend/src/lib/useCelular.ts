import { useSyncExternalStore } from 'react'

const CONSULTA = '(max-width: 767px)'

/** true em telas de celular (menos de 768 px de largura); acompanha giro e redimensionamento. */
export function useCelular(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const m = matchMedia(CONSULTA)
      m.addEventListener('change', avisar)
      return () => m.removeEventListener('change', avisar)
    },
    () => matchMedia(CONSULTA).matches,
    () => false,
  )
}
