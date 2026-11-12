import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useCatalogo } from '../../lib/catalogo'
import type { TipoWidget } from '../../stores/guiasStore'

/**
 * A lista de componentes do "Adicionar widget", em grupos por categoria que abrem e fecham: a janela fica curta
 * e a pessoa vai abrindo só o grupo que quer. Abre com o primeiro grupo aberto.
 */
export function EscolherWidget({ aoEscolher }: { aoEscolher: (tipo: TipoWidget) => void }) {
  const catalogo = useCatalogo()
  const [abertos, setAbertos] = useState<string[]>(() => (catalogo[0] ? [catalogo[0].id] : []))
  const alternar = (id: string) => setAbertos((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))

  return (
    <div className="space-y-2">
      {catalogo.map((g) => {
        const aberto = abertos.includes(g.id)
        return (
          <section key={g.id} className="overflow-hidden rounded-2xl border border-slate-200">
            <button
              type="button"
              aria-expanded={aberto}
              onClick={() => alternar(g.id)}
              className="flex h-12 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-slate-900/[0.04]"
            >
              <span className="flex-1 text-[0.9375rem] font-semibold text-slate-900">{g.nome}</span>
              <span className="rounded-full bg-slate-900/[0.06] px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">{g.itens.length}</span>
              <ChevronDown aria-hidden className={`size-4 text-slate-500 transition-transform duration-200 ${aberto ? '' : '-rotate-90'}`} />
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${aberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <ul className={`min-h-0 space-y-1.5 overflow-hidden px-2 ${aberto ? 'pb-2' : 'invisible'}`}>
                {g.itens.map((c) => (
                  <li key={c.tipo}>
                    <button
                      type="button"
                      onClick={() => aoEscolher(c.tipo)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-brand-500/10"
                    >
                      <span aria-hidden className="flex shrink-0 text-slate-500 [&>svg]:size-5">
                        {c.icone}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900">{c.titulo}</span>
                        <span className="block truncate text-xs text-slate-500">{c.descricao}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )
      })}
    </div>
  )
}
