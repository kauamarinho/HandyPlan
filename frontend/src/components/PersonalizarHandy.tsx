import * as Popover from '@radix-ui/react-popover'
import { Check, RotateCcw, Shirt, Sparkles } from 'lucide-react'
import { cssDoFundo, FUNDOS, useAparenciaStore, type FundoId } from '../lib/aparencia'

/**
 * Botão sobre o palco do Handy: escolhe o cenário (o fundo atrás dele).
 * O Handy é a ilustração original, então a figura em si não muda; o fundo muda ao vivo.
 */
export function PersonalizarHandy() {
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        aria-label="Cenário do Handy"
        title="Cenário do Handy"
        className="absolute right-2 top-2 z-10 flex size-9 items-center justify-center rounded-full bg-white/20 text-[#ffffff] shadow-lg ring-1 ring-white/30 backdrop-blur-md transition hover:scale-105 hover:bg-white/30 data-[state=open]:bg-white/35"
      >
        <Shirt aria-hidden className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          side="bottom"
          sideOffset={8}
          collisionPadding={12}
          className="surgir z-[60] w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10"
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Cenário do Handy</p>
              <p className="text-xs text-slate-500">O fundo atrás dele, no chat.</p>
            </div>
            <button
              type="button"
              onClick={() => useAparenciaStore.getState().restaurarHandy()}
              title="Voltar ao cenário original"
              aria-label="Voltar ao cenário original"
              className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw aria-hidden className="size-4" />
            </button>
          </div>
          <Cenarios />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function Cenarios() {
  const visual = useAparenciaStore((s) => s.handy)
  const paleta = useAparenciaStore((s) => s.paleta)
  return (
    <div role="radiogroup" aria-label="Cenário" className="grid grid-cols-4 gap-2">
      {(Object.keys(FUNDOS) as FundoId[]).map((id) => {
        const ativo = visual.fundo === id
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => useAparenciaStore.getState().definirHandy({ fundo: id })}
            className="group flex flex-col items-center gap-1"
          >
            <span
              aria-hidden
              className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl transition group-hover:-translate-y-0.5 group-hover:shadow-md ${
                ativo ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : ''
              }`}
              style={{ background: cssDoFundo({ ...visual, fundo: id }, paleta) }}
            >
              {FUNDOS[id].tipo === 2 && <Sparkles className="size-4 text-[#ffffff]/80" />}
              {FUNDOS[id].tipo === 3 && (
                <span className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.35)_18%,transparent_20%)] bg-[length:10px_10px]" />
              )}
              {ativo && <Check className="relative size-4 text-[#ffffff] drop-shadow" />}
            </span>
            <span className="text-center text-[10px] leading-tight text-slate-600">{FUNDOS[id].nome}</span>
          </button>
        )
      })}
    </div>
  )
}
