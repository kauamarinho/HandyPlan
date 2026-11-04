import { useEffect, useState } from 'react'

/** Data/hora atual, atualizada periodicamente. */
export function useAgora(intervaloMs = 20000): Date {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return agora
}
