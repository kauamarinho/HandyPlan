import { Grid2x2, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Widget } from '../components/Widget'
import {
  adicionarEixo,
  adicionarItem,
  alternarConcluido,
  itensDa,
  matrizPadrao,
  MAX_EIXO,
  MIN_EIXO,
  moverItem,
  removerEixo,
  renomearEixo,
  type Matriz as Dados,
} from '../lib/matriz'
import { useMatrizStore } from '../stores/quadrosStore'
import { CartaoItemMatriz } from './CartaoItemMatriz'
import { DetalhesItemMatriz } from './DetalhesItemMatriz'

interface Props {
  className?: string
  widgetId?: string
}

const PADRAO = matrizPadrao()
const CABECALHO = 'w-full rounded-md bg-transparent px-1.5 py-1 text-center text-xs font-semibold text-slate-600 outline-none hover:bg-slate-900/[0.04] focus:bg-slate-900/[0.06]'

/**
 * Matriz: uma grade de linhas por colunas, começando pela matriz de Eisenhower (urgente × importante).
 * Os itens ficam nas células e se arrastam de uma para outra; linhas e colunas se renomeiam, de 2 a 4 de cada.
 */
export function Matriz({ className = '', widgetId = 'matriz' }: Props) {
  const m = useMatrizStore((s) => s.matrizes[widgetId]) ?? PADRAO
  const gravar = (novo: Dados) => useMatrizStore.getState().definir(widgetId, novo)
  // Célula sobre a qual um item está sendo arrastado ("linha|coluna")
  const [sobre, setSobre] = useState<string | null>(null)
  const [abertoId, setAbertoId] = useState<string | null>(null)
  const aberto = m.itens.find((i) => i.id === abertoId)

  const fechar = () => {
    const id = abertoId
    setAbertoId(null)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-item-matriz="${id}"]`)?.focus())
  }

  return (
    <Widget
      icone={<Grid2x2 />}
      titulo="Matriz"
      subtitulo={`${m.itens.length} ${m.itens.length === 1 ? 'item' : 'itens'} · ${m.linhas.length} × ${m.colunas.length}`}
      className={className}
      preencher
      acao={
        <>
          {m.linhas.length < MAX_EIXO && (
            <button type="button" onClick={() => gravar(adicionarEixo(m, 'linha'))} className="rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
              + Linha
            </button>
          )}
          {m.colunas.length < MAX_EIXO && (
            <button type="button" onClick={() => gravar(adicionarEixo(m, 'coluna'))} className="rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
              + Coluna
            </button>
          )}
        </>
      }
    >
      <div
        className="grid min-h-0 flex-1 gap-1.5"
        style={{ gridTemplateColumns: `minmax(4.5rem, 0.5fr) repeat(${m.colunas.length}, minmax(0, 1fr))`, gridTemplateRows: `auto repeat(${m.linhas.length}, minmax(0, 1fr))` }}
      >
        <span aria-hidden />
        {m.colunas.map((c) => (
          <div key={c.id} className="group/e flex items-center">
            <input aria-label={`Nome da coluna ${c.nome}`} value={c.nome} onChange={(e) => gravar(renomearEixo(m, 'coluna', c.id, e.target.value))} className={CABECALHO} />
            {m.colunas.length > MIN_EIXO && (
              <button
                type="button"
                aria-label={`Remover a coluna ${c.nome}`}
                onClick={() => gravar(removerEixo(m, 'coluna', c.id))}
                className="flex size-5 shrink-0 items-center justify-center rounded text-slate-400 opacity-0 hover:text-red-600 focus-visible:opacity-100 group-hover/e:opacity-100"
              >
                <X aria-hidden className="size-3" />
              </button>
            )}
          </div>
        ))}
        {m.linhas.map((l) => (
          <Linha key={l.id} l={l} m={m} gravar={gravar} sobre={sobre} setSobre={setSobre} aoAbrir={setAbertoId} />
        ))}
      </div>
      {aberto && <DetalhesItemMatriz item={aberto} m={m} gravar={gravar} onFechar={fechar} />}
    </Widget>
  )
}

interface PropsLinha {
  l: Dados['linhas'][number]
  m: Dados
  gravar: (m: Dados) => void
  sobre: string | null
  setSobre: (v: string | null) => void
  aoAbrir: (id: string) => void
}

function Linha({ l, m, gravar, sobre, setSobre, aoAbrir }: PropsLinha) {
  return (
    <>
      <div className="group/e flex items-center gap-0.5">
        <input aria-label={`Nome da linha ${l.nome}`} value={l.nome} onChange={(e) => gravar(renomearEixo(m, 'linha', l.id, e.target.value))} className={CABECALHO} />
        {m.linhas.length > MIN_EIXO && (
          <button
            type="button"
            aria-label={`Remover a linha ${l.nome}`}
            onClick={() => gravar(removerEixo(m, 'linha', l.id))}
            className="flex size-5 shrink-0 items-center justify-center rounded text-slate-400 opacity-0 hover:text-red-600 focus-visible:opacity-100 group-hover/e:opacity-100"
          >
            <X aria-hidden className="size-3" />
          </button>
        )}
      </div>
      {m.colunas.map((c) => {
        const chave = `${l.id}|${c.id}`
        return (
          <section
            key={c.id}
            aria-label={`${l.nome}, ${c.nome}`}
            onDragOver={(e) => {
              e.preventDefault()
              setSobre(chave)
            }}
            onDragLeave={() => setSobre(sobre === chave ? null : sobre)}
            onDrop={(e) => {
              e.preventDefault()
              setSobre(null)
              const id = e.dataTransfer.getData('text/plain')
              if (id) gravar(moverItem(m, id, l.id, c.id))
            }}
            className={`flex min-h-0 flex-col rounded-xl p-1.5 transition-colors ${sobre === chave ? 'bg-brand-500/15' : 'bg-slate-900/[0.04]'}`}
          >
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
              {itensDa(m, l.id, c.id).map((i) => (
                <CartaoItemMatriz key={i.id} item={i} onAbrir={() => aoAbrir(i.id)} onAlternarConcluido={() => gravar(alternarConcluido(m, i.id))} />
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                const novo = adicionarItem(m, l.id, c.id)
                gravar(novo)
                if (novo.itens.length > m.itens.length) aoAbrir(novo.itens[novo.itens.length - 1].id)
              }}
              aria-label={`Adicionar item em ${l.nome}, ${c.nome}`}
              className="mt-1 flex items-center gap-1 rounded-md px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-900/5 hover:text-slate-900"
            >
              <Plus aria-hidden className="size-3" /> Item
            </button>
          </section>
        )
      })}
    </>
  )
}
