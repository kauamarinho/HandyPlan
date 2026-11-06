import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

/** Fontes do widget de texto (Google Fonts, carregadas só quando o widget aparece). */
export const FONTES = {
  inter: { nome: 'Inter', familia: "'Inter', sans-serif", google: 'Inter:ital,wght@0,400;0,700;1,400;1,700' },
  lora: { nome: 'Lora', familia: "'Lora', serif", google: 'Lora:ital,wght@0,400;0,700;1,400;1,700' },
  playfair: { nome: 'Playfair Display', familia: "'Playfair Display', serif", google: 'Playfair+Display:ital,wght@0,400;0,700;1,400;1,700' },
  merriweather: { nome: 'Merriweather', familia: "'Merriweather', serif", google: 'Merriweather:ital,wght@0,400;0,700;1,400;1,700' },
  grotesk: { nome: 'Space Grotesk', familia: "'Space Grotesk', sans-serif", google: 'Space+Grotesk:wght@400;700' },
  mono: { nome: 'JetBrains Mono', familia: "'JetBrains Mono', monospace", google: 'JetBrains+Mono:ital,wght@0,400;0,700;1,400;1,700' },
  bebas: { nome: 'Bebas Neue', familia: "'Bebas Neue', sans-serif", google: 'Bebas+Neue' },
  caveat: { nome: 'Caveat (manuscrita)', familia: "'Caveat', cursive", google: 'Caveat:wght@400;700' },
  dancing: { nome: 'Dancing Script', familia: "'Dancing Script', cursive", google: 'Dancing+Script:wght@400;700' },
  pacifico: { nome: 'Pacifico', familia: "'Pacifico', cursive", google: 'Pacifico' },
} as const
export type FonteId = keyof typeof FONTES

export type Alinhamento = 'left' | 'center' | 'right'

export interface Texto {
  conteudo: string
  fonte: FonteId
  /** px */
  tamanho: number
  /** hex, ou null = cor do tema */
  cor: string | null
  negrito: boolean
  italico: boolean
  alinhamento: Alinhamento
}

export const TEXTO_PADRAO: Texto = {
  conteudo: '',
  fonte: 'inter',
  tamanho: 18,
  cor: null,
  negrito: false,
  italico: false,
  alinhamento: 'left',
}

interface Estado {
  /** id do widget -> texto e estilo */
  porWidget: Record<string, Texto>
  atualizar: (widgetId: string, mudanca: Partial<Texto>) => void
}

/** Textos dos widgets de texto, um por instância do widget; ficam com os dados locais do usuário. */
export const useTextosStore = create<Estado>()(
  persist(
    (set) => ({
      porWidget: {},
      atualizar: (id, mudanca) =>
        set((s) => ({ porWidget: { ...s.porWidget, [id]: { ...TEXTO_PADRAO, ...s.porWidget[id], ...mudanca } } })),
    }),
    { name: 'handyplan-textos', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useTextosStore)

let fontesCarregadas = false
/** Um único <link> com todas as fontes; o navegador só baixa os arquivos das fontes que aparecem na tela. */
export function carregarFontes() {
  if (fontesCarregadas || typeof document === 'undefined') return
  fontesCarregadas = true
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?${Object.values(FONTES)
    .map((f) => `family=${f.google}`)
    .join('&')}&display=swap`
  document.head.appendChild(link)
}
