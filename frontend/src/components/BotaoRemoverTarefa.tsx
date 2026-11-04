import { X } from 'lucide-react'
import { useUiStore } from '../stores/uiStore'
import type { Tarefa } from '../types'

/** X que aparece ao passar o mouse no cartão da tarefa (o pai precisa da classe `group`). */
export function BotaoRemoverTarefa({ tarefa, className = '' }: { tarefa: Tarefa; className?: string }) {
  const pedir = useUiStore((s) => s.pedirExclusaoTarefa)
  return (
    <button
      type="button"
      aria-label={`Remover ${tarefa.titulo}`}
      title="Remover tarefa"
      onClick={(e) => {
        e.stopPropagation()
        pedir(tarefa)
      }}
      className={`flex size-5 shrink-0 items-center justify-center rounded text-slate-500 opacity-0 transition hover:bg-slate-200 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100 ${className}`}
    >
      <X aria-hidden className="size-3.5" />
    </button>
  )
}
