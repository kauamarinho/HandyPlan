import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from './armazenamentoUsuario'
import { coresDoConjunto, useAparenciaStore } from './aparencia'

/** Cores que o usuário pode dar a cada tarefa (calendário, programação semanal). */
export const CORES = [
  { id: 'azul', nome: 'Azul', hex: '#3b82f6' },
  { id: 'ceu', nome: 'Céu', hex: '#0ea5e9' },
  { id: 'ciano', nome: 'Ciano', hex: '#06b6d4' },
  { id: 'verde-agua', nome: 'Verde-água', hex: '#14b8a6' },
  { id: 'verde', nome: 'Verde', hex: '#22c55e' },
  { id: 'lima', nome: 'Lima', hex: '#84cc16' },
  { id: 'amarelo', nome: 'Amarelo', hex: '#eab308' },
  { id: 'laranja', nome: 'Laranja', hex: '#f97316' },
  { id: 'vermelho', nome: 'Vermelho', hex: '#ef4444' },
  { id: 'rosa', nome: 'Rosa', hex: '#ec4899' },
  { id: 'roxo', nome: 'Roxo', hex: '#a855f7' },
  { id: 'indigo', nome: 'Índigo', hex: '#6366f1' },
  { id: 'cinza', nome: 'Cinza', hex: '#94a3b8' },
]

interface Estado {
  /** id da tarefa -> hex escolhido */
  porTarefa: Record<string, string>
  definir: (tarefaId: number, hex: string | null) => void
}

export const useCoresStore = create<Estado>()(
  persist(
    (set) => ({
      porTarefa: {},
      definir: (id, hex) =>
        set((s) => {
          const p = { ...s.porTarefa }
          if (hex) p[id] = hex
          else delete p[id]
          return { porTarefa: p }
        }),
    }),
    { name: 'handyplan-cores', storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

const padrao = (titulo: string) => CORES[[...titulo].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length].hex

/**
 * Converte uma cor base (de CORES) para a do conjunto escolhido na Aparência (Vibrante, Pastel, Neon...).
 * Cores fora da lista passam como estão.
 */
export function useMapaDeCores() {
  const conjunto = useAparenciaStore((s) => s.coresWidgets)
  const paleta = useAparenciaStore((s) => s.paleta)
  const cores = coresDoConjunto(conjunto, paleta)
  return (hex: string) => {
    const i = CORES.findIndex((c) => c.hex === hex)
    return i >= 0 ? (cores[i] ?? hex) : hex
  }
}

/**
 * As cores que o seletor oferece: uma por cor realmente diferente no conjunto ativo, para não mostrar
 * bolinhas iguais. Cada item traz a cor base (o que a tarefa guarda) e a cor já convertida (o que se vê).
 */
export function useCoresEscolhiveis() {
  const mapa = useMapaDeCores()
  const vistas = new Set<string>()
  return CORES.flatMap((c) => {
    const cor = mapa(c.hex)
    if (vistas.has(cor)) return []
    vistas.add(cor)
    return [{ ...c, cor }]
  })
}

/** Cor da tarefa: a escolhida pelo usuário ou, sem escolha, uma derivada do título; já no conjunto de cores ativo. */
export function useCorDaTarefa() {
  const porTarefa = useCoresStore((s) => s.porTarefa)
  const mapa = useMapaDeCores()
  return (t: { id: number; titulo: string }) => mapa(porTarefa[t.id] ?? padrao(t.titulo))
}

registrarStoreDoUsuario(useCoresStore)
