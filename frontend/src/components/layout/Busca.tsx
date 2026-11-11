import { CornerDownLeft, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Tecla } from './navegacao'
import { useT } from '../../lib/i18n'

export interface ItemBusca {
  id: string
  grupo: string
  rotulo: string
  icone: ReactNode
  /** Texto extra usado só para encontrar o item */
  extra?: string
  acao: () => void
}

/** Sem acentos e em minúsculas: "anotacoes" encontra "Anotações". */
const limpar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Busca de páginas, guias, componentes e ações (Ctrl K): setas navegam, Enter abre, Esc fecha. */
export function Busca({ itens, onFechar }: { itens: ItemBusca[]; onFechar: () => void }) {
  const t = useT()
  const [texto, setTexto] = useState('')
  const [indice, setIndice] = useState(0)
  const lista = useRef<HTMLDivElement>(null)

  const achados = useMemo(() => {
    const q = limpar(texto.trim())
    return q ? itens.filter((i) => limpar(`${i.rotulo} ${i.grupo} ${i.extra ?? ''}`).includes(q)) : itens
  }, [itens, texto])
  const atual = Math.min(indice, Math.max(achados.length - 1, 0))

  // biome-ignore lint/correctness/useExhaustiveDependencies: rola quando a seleção ou a lista mudam
  useEffect(() => {
    lista.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [atual, achados])

  function escolher(i: ItemBusca | undefined) {
    if (!i) return
    onFechar()
    i.acao()
  }

  let grupoAnterior = ''
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[12vh]">
      <button type="button" tabIndex={-1} aria-label={t('fechar')} className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-[2px]" onClick={onFechar} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('buscar')}
        className="surgir relative flex max-h-[min(460px,70vh)] w-full max-w-[520px] flex-col overflow-hidden rounded-[20px] border border-slate-300 bg-white shadow-2xl"
      >
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 px-4">
          <Search aria-hidden className="size-[18px] shrink-0 text-slate-500" />
          <input
            // biome-ignore lint/a11y/noAutofocus: a busca abre para digitar
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="busca-lista"
            aria-activedescendant={achados[atual] ? `busca-${achados[atual].id}` : undefined}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setIndice(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                const n = achados.length
                if (n) setIndice((atual + (e.key === 'ArrowDown' ? 1 : n - 1)) % n)
              } else if (e.key === 'Enter') {
                e.preventDefault()
                escolher(achados[atual])
              } else if (e.key === 'Escape') {
                e.preventDefault()
                onFechar()
              }
            }}
            placeholder={t('buscarCampo')}
            className="min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
          />
          <Tecla>Esc</Tecla>
        </div>

        <div ref={lista} id="busca-lista" role="listbox" aria-label={t('buscar')} className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {achados.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-slate-500">
              {t('nadaEncontrado')} “{texto}”.
            </p>
          )}
          {achados.map((i, n) => {
            const cabecalho = i.grupo !== grupoAnterior
            grupoAnterior = i.grupo
            return (
              <div key={i.id}>
                {cabecalho && <p className="px-2.5 pb-1 pt-2.5 text-[13px] text-slate-500">{i.grupo}</p>}
                <div
                  id={`busca-${i.id}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={n === atual}
                  onPointerMove={() => n !== atual && setIndice(n)}
                  onClick={() => escolher(i)}
                  onKeyDown={(e) => e.key === 'Enter' && escolher(i)}
                  className={`flex h-9 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-sm font-medium ${
                    n === atual ? 'bg-slate-900/[0.07] text-slate-900' : 'text-slate-700'
                  }`}
                >
                  <span aria-hidden className="flex shrink-0 text-slate-500 [&>svg]:size-4">
                    {i.icone}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{i.rotulo}</span>
                  {n === atual && <CornerDownLeft aria-hidden className="size-3.5 text-slate-400" />}
                </div>
              </div>
            )
          })}
        </div>

        <div aria-hidden className="flex h-10 shrink-0 items-center gap-4 border-t border-slate-200 px-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Tecla>↑</Tecla>
            <Tecla>↓</Tecla> {t('navegar')}
          </span>
          <span className="flex items-center gap-1.5">
            <Tecla>↵</Tecla> {t('abrir')}
          </span>
          <span className="flex items-center gap-1.5">
            <Tecla>Esc</Tecla> {t('fechar')}
          </span>
        </div>
      </div>
    </div>
  )
}
