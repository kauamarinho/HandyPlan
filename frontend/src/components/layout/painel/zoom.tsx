import { Move } from 'lucide-react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useT } from '../../../lib/i18n'
import { useGuiasStore } from '../../../stores/guiasStore'

export const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/**
 * Modo livre, como no Miro: a roda do mouse afasta e aproxima (de 30% a 100%) e arrastar o fundo move o painel.
 * O afastamento é guardado por guia: ao sair do modo livre a guia fica exatamente como a pessoa deixou.
 */
export const ZOOM_MIN = 0.1
export const ZOOM_MAX = 1
export const useZoomPainel = create<{
  niveis: Record<string, number>
  definirNivel: (guiaId: string, n: number) => void
  /** Pedidos para levar a vista de uma guia de volta ao início (ao restaurar o padrão); não é guardado */
  inicio: Record<string, number>
  voltarAoInicio: (guiaId: string) => void
}>()(
  persist(
    (set) => ({
      niveis: {},
      inicio: {},
      voltarAoInicio: (guiaId) => set((s) => ({ inicio: { ...s.inicio, [guiaId]: (s.inicio[guiaId] ?? 0) + 1 } })),
      definirNivel: (guiaId, n) => set((s) => ({ niveis: { ...s.niveis, [guiaId]: Math.round(entre(n, ZOOM_MIN, ZOOM_MAX) * 100) / 100 } })),
    }),
    { name: 'handyplan-zoom', partialize: (s) => ({ niveis: s.niveis }) },
  ),
)

/** O ícone do modo livre; ligado, mostra o zoom da guia. */
export function BotaoZoom({ className = '' }: { className?: string }) {
  const t = useT()
  // A guia ativa entra pela assinatura (não por getState dentro do seletor): trocar de guia atualiza a porcentagem
  const ativa = useGuiasStore((s) => s.ativa)
  const livre = useGuiasStore((s) => !!s.guias.find((g) => g.id === s.ativa)?.livre)
  const nivel = useZoomPainel((s) => s.niveis[ativa] ?? 1)
  return (
    <button
      type="button"
      aria-pressed={livre}
      onClick={() => useGuiasStore.getState().definirModoLivre(ativa, !livre)}
      title={livre ? t('modoLivreSair') : t('modoLivreDica')}
      className={`${className} ${livre ? 'border-brand-500 bg-brand-500/10 text-brand-700' : ''}`}
    >
      <Move aria-hidden className="size-4" />
      <span className={livre ? 'tabular-nums' : 'hidden xl:inline'}>{livre ? `${Math.round(nivel * 100)}%` : t('modoLivre')}</span>
    </button>
  )
}

