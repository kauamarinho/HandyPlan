import { Columns3, Palette, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Widget } from '../components/Widget'
import {
  adicionarCartao,
  adicionarColuna,
  cartoesDa,
  CORES_KANBAN,
  editarCartao,
  MAX_COLUNAS,
  moverCartao,
  quadroPadrao,
  removerCartao,
  removerColuna,
  renomearColuna,
  trocarCor,
  type Quadro,
} from '../lib/kanban'
import { useKanbanStore } from '../stores/quadrosStore'

interface Props {
  className?: string
  widgetId?: string
}

const PADRAO = quadroPadrao()

/**
 * Kanban: colunas com cartões que se arrastam de uma para outra (e para antes de outro cartão).
 * Cada coluna tem nome e cor editáveis; remover uma coluna leva os cartões para a primeira.
 */
export function Kanban({ className = '', widgetId = 'kanban' }: Props) {
  const q = useKanbanStore((s) => s.quadros[widgetId]) ?? PADRAO
  const gravar = (novo: Quadro) => useKanbanStore.getState().definir(widgetId, novo)
  // Coluna sobre a qual um cartão está sendo arrastado (para destacá-la)
  const [sobre, setSobre] = useState<string | null>(null)

  return (
    <Widget
      icone={<Columns3 />}
      titulo="Kanban"
      subtitulo={`${q.cartoes.length} ${q.cartoes.length === 1 ? 'cartão' : 'cartões'} · ${q.colunas.length} colunas`}
      className={className}
      preencher
      acao={
        q.colunas.length < MAX_COLUNAS && (
          <button type="button" onClick={() => gravar(adicionarColuna(q))} className="rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
            + Coluna
          </button>
        )
      }
    >
      <div className="-mx-1 flex min-h-0 flex-1 gap-3 overflow-x-auto px-1 pb-1">
        {q.colunas.map((col) => {
          const cartoes = cartoesDa(q, col.id)
          return (
            <section
              key={col.id}
              aria-label={col.nome}
              onDragOver={(e) => {
                e.preventDefault()
                setSobre(col.id)
              }}
              onDragLeave={() => setSobre((s) => (s === col.id ? null : s))}
              onDrop={(e) => {
                e.preventDefault()
                setSobre(null)
                const id = e.dataTransfer.getData('text/plain')
                // Soltar sobre um cartão coloca o arrastado antes dele; soltar no espaço da coluna, no fim
                const alvo = (e.target as HTMLElement).closest('[data-cartao]')?.getAttribute('data-cartao') ?? null
                if (id) gravar(moverCartao(q, id, col.id, alvo))
              }}
              className={`group/col flex w-52 shrink-0 flex-col rounded-xl p-1.5 transition-colors ${sobre === col.id ? 'bg-brand-500/10' : 'bg-slate-900/[0.03]'}`}
            >
              <header className="mb-1.5 flex items-center gap-1 px-1">
                <input
                  aria-label={`Nome da coluna ${col.nome}`}
                  value={col.nome}
                  onChange={(e) => gravar(renomearColuna(q, col.id, e.target.value))}
                  // Fundo pastel nos dois temas: texto escuro fixo (text-slate-900 viraria branco no tema escuro)
                  className="min-w-0 flex-1 rounded-md px-2 py-0.5 text-xs font-semibold text-[#1f2937] outline-none"
                  style={{ backgroundColor: CORES_KANBAN[col.cor] }}
                />
                <span className="text-xs tabular-nums text-slate-500">{cartoes.length}</span>
                <button
                  type="button"
                  aria-label={`Trocar a cor da coluna ${col.nome}`}
                  title="Trocar a cor"
                  onClick={() => gravar(trocarCor(q, col.id))}
                  className="flex size-5 items-center justify-center rounded text-slate-400 opacity-0 transition hover:text-slate-900 focus-visible:opacity-100 group-hover/col:opacity-100"
                >
                  <Palette aria-hidden className="size-3" />
                </button>
                {q.colunas.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remover a coluna ${col.nome}`}
                    onClick={() => gravar(removerColuna(q, col.id))}
                    className="flex size-5 items-center justify-center rounded text-slate-400 opacity-0 transition hover:text-red-600 focus-visible:opacity-100 group-hover/col:opacity-100"
                  >
                    <X aria-hidden className="size-3" />
                  </button>
                )}
              </header>
              <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
                {cartoes.map((c) => (
                  <li
                    key={c.id}
                    data-cartao={c.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}
                    className="group cursor-grab rounded-xl border border-slate-200 bg-[var(--color-white)] px-2.5 py-2 shadow-sm active:cursor-grabbing"
                  >
                    <div className="flex items-start gap-1">
                      <input
                        aria-label="Texto do cartão"
                        value={c.texto}
                        placeholder="Digite algo"
                        maxLength={300}
                        onChange={(e) => gravar(editarCartao(q, c.id, e.target.value))}
                        className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                      />
                      <button
                        type="button"
                        aria-label="Remover o cartão"
                        onClick={() => gravar(removerCartao(q, c.id))}
                        className="flex size-5 shrink-0 items-center justify-center rounded text-slate-400 opacity-0 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X aria-hidden className="size-3" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => gravar(adicionarCartao(q, col.id))}
                className="mt-1.5 flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs text-slate-500 hover:bg-slate-900/5 hover:text-slate-900"
              >
                <Plus aria-hidden className="size-3.5" /> Cartão
              </button>
            </section>
          )
        })}
      </div>
    </Widget>
  )
}
