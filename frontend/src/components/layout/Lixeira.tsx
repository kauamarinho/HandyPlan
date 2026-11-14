import { ChevronRight, RotateCcw, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { DIAS_NA_LIXEIRA, useGuiasStore } from '../../stores/guiasStore'

/** Quantos dias faltam para a guia sair sozinha da lixeira. */
function diasRestantes(excluidaEm: string) {
  return Math.max(0, DIAS_NA_LIXEIRA - Math.floor((Date.now() - Date.parse(excluidaEm)) / 864e5))
}

/**
 * Lixeira das guias, logo abaixo de "Nova guia": abre e fecha, restaura a guia com os widgets
 * ou apaga de vez (com confirmação). Guias saem sozinhas depois de DIAS_NA_LIXEIRA dias.
 */
export function Lixeira({ classeItem, classeInativo }: { classeItem: string; classeInativo: string }) {
  const lixeira = useGuiasStore((s) => s.lixeira)
  const [aberta, setAberta] = useState(false)
  const [apagando, setApagando] = useState<string | 'tudo' | null>(null)

  // A Lixeira só aparece quando há guia excluída
  if (lixeira.length === 0) return null

  return (
    // mt-10: o espaço de uma aba (40 px) separa a Lixeira das guias
    <div className="mt-10">
      <button type="button" aria-expanded={aberta} onClick={() => setAberta(!aberta)} className={`${classeItem} h-10 gap-3 px-[13px] text-sm font-medium ${classeInativo}`}>
        <Trash2 aria-hidden className="size-[18px] shrink-0" />
        <span className="flex-1 text-left">Lixeira</span>
        {lixeira.length > 0 && <span className="text-xs tabular-nums text-slate-500">{lixeira.length}</span>}
        <ChevronRight aria-hidden className={`size-4 text-slate-400 transition-transform ${aberta ? 'rotate-90' : ''}`} />
      </button>

      {aberta && (
        <div className="surgir ml-[13px] border-l border-slate-200 pl-2">
          {lixeira.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-500">Vazia. Guias excluídas ficam aqui por {DIAS_NA_LIXEIRA} dias.</p>
          ) : (
            <>
              <ul className="flex flex-col gap-0.5 py-1">
                {lixeira.map((g) => (
                  <li key={g.id} className="group flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-slate-900/5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-slate-800">{g.nome}</span>
                      <span className="block text-[11px] text-slate-500">some em {diasRestantes(g.excluidaEm)} dias</span>
                    </span>
                    {apagando === g.id ? (
                      <button
                        type="button"
                        autoFocus
                        onBlur={() => setApagando(null)}
                        onClick={() => {
                          useGuiasStore.getState().apagarDaLixeira(g.id)
                          setApagando(null)
                        }}
                        className="rounded-md bg-red-600 px-2 py-0.5 text-xs font-semibold text-[#ffffff]"
                      >
                        Apagar?
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          title="Restaurar"
                          aria-label={`Restaurar a guia ${g.nome}`}
                          onClick={() => {
                            useGuiasStore.getState().restaurarDaLixeira(g.id)
                            toast.success(`Guia “${g.nome}” restaurada`)
                          }}
                          className="flex size-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-900/10 hover:text-slate-900"
                        >
                          <RotateCcw aria-hidden className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Apagar de vez"
                          aria-label={`Apagar de vez a guia ${g.nome}`}
                          onClick={() => setApagando(g.id)}
                          className="flex size-7 items-center justify-center rounded-md text-slate-500 hover:bg-red-500/10 hover:text-red-600"
                        >
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onBlur={() => apagando === 'tudo' && setApagando(null)}
                onClick={() => {
                  if (apagando !== 'tudo') return setApagando('tudo')
                  useGuiasStore.getState().esvaziarLixeira()
                  setApagando(null)
                }}
                className={`mb-1 ml-2 rounded-md px-2 py-1 text-xs font-medium ${apagando === 'tudo' ? 'bg-red-600 text-[#ffffff]' : 'text-slate-500 hover:text-red-600'}`}
              >
                {apagando === 'tudo' ? 'Apagar tudo de vez?' : 'Esvaziar lixeira'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
