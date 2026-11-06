import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export type Ajuste = 'cobrir' | 'conter'

export interface Imagem {
  /** data URL já comprimida (WebP/JPEG) */
  src: string
  nome: string
  ajuste: Ajuste
}

interface Estado {
  /** id do widget -> imagem */
  porWidget: Record<string, Imagem>
  definir: (widgetId: string, imagem: Imagem | null) => void
  ajustar: (widgetId: string, ajuste: Ajuste) => void
}

/** Imagens das guias de imagem, uma por widget; ficam com os dados locais do usuário, no navegador. */
export const useImagensStore = create<Estado>()(
  persist(
    (set) => ({
      porWidget: {},
      definir: (id, imagem) =>
        set((s) => {
          const porWidget = { ...s.porWidget }
          if (imagem) porWidget[id] = imagem
          else delete porWidget[id]
          return { porWidget }
        }),
      ajustar: (id, ajuste) =>
        set((s) => (s.porWidget[id] ? { porWidget: { ...s.porWidget, [id]: { ...s.porWidget[id], ajuste } } } : s)),
    }),
    { name: 'handyplan-imagens', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useImagensStore)

/**
 * Reduz a imagem (lado maior até 1600 px) e comprime em WebP (ou JPEG), para caber no armazenamento do navegador.
 * Fotos de celular de vários MB viram poucas centenas de KB.
 */
export async function comprimirImagem(arquivo: Blob, ladoMaximo = 1600): Promise<string> {
  const bitmap = await createImageBitmap(arquivo)
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const webp = canvas.toDataURL('image/webp', 0.85)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85)
}
