import { Pin, Star, X } from 'lucide-react'
import { Reorder } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { MODELOS, useGuiasStore, type Guia } from '../../stores/guiasStore'

/**
 * Abas das guias: segure e arraste para mudar a ordem (ou Alt + setas no teclado).
 * O X vira um "Excluir?" na própria aba; um segundo clique confirma. Esc, clicar fora ou esperar cancela.
 */
export function AbasGuias({
  vertical = false,
  livres = false,
  destacar = true,
  aoEscolher,
  aoAtiva,
}: {
  vertical?: boolean
  /** true: as áreas livres (o conjunto "Modo livre"); false: as guias comuns */
  livres?: boolean
  /** false: nenhuma guia aparece como ativa (ex.: com uma página de leitura aberta) */
  destacar?: boolean
  /** Chamado depois de escolher uma guia (ex.: para voltar ao painel) */
  aoEscolher?: () => void
  /** Clicar na guia que já está aberta (ex.: ampliar o painel) */
  aoAtiva?: () => void
}) {
  const { guias, ativa, editando } = useGuiasStore()
  const ativaId = (guias.find((g) => g.id === ativa) ?? guias[0]).id
  const lista = guias.filter((g) => !!g.livre === livres)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const arrastou = useRef(false)

  // A confirmação some sozinha depois de alguns segundos
  useEffect(() => {
    if (!confirmando) return
    const t = setTimeout(() => setConfirmando(null), 6000)
    return () => clearTimeout(t)
  }, [confirmando])

  if (lista.length === 0) return null

  return (
    <Reorder.Group
      as="ul"
      axis={vertical ? 'y' : 'x'}
      values={lista}
      // Reordena só este conjunto: as guias do outro ficam onde estavam
      onReorder={(nova: Guia[]) => {
        const fila = [...nova]
        useGuiasStore.getState().reordenarGuias(guias.map((g) => (!!g.livre === livres ? (fila.shift() as Guia) : g).id))
      }}
      className={vertical ? 'flex flex-col gap-0.5' : 'flex items-center gap-1'}
    >
      {lista.map((g) => {
        const ativo = destacar && g.id === ativaId
        const renomeando = editando && ativo
        const pedindo = confirmando === g.id
        return (
          <Reorder.Item
            as="li"
            key={g.id}
            // O mesmo layoutId nos dois conjuntos faz a aba deslizar de Guias para Modo livre, em vez de sumir e aparecer
            layoutId={`aba-${g.id}`}
            value={g}
            // Renomeando, o arraste atrapalharia a seleção do texto
            dragListener={!renomeando && !pedindo}
            onDragStart={() => {
              arrastou.current = true
            }}
            onDragEnd={() => {
              // o clique que encerra o arraste não deve trocar de guia
              setTimeout(() => {
                arrastou.current = false
              }, 0)
            }}
            whileDrag={{ scale: vertical ? 1.03 : 1.06, zIndex: 10, boxShadow: '0 10px 24px -10px rgb(15 23 42 / 0.45)' }}
            transition={{ type: 'spring', stiffness: 600, damping: 40 }}
            className={`group relative flex shrink-0 select-none items-center border border-transparent text-sm font-medium transition-colors ${
              vertical ? 'min-h-10 rounded-xl' : 'rounded-lg'
            } ${
              vertical ? 'w-full touch-pan-x' : 'touch-pan-x md:touch-pan-y'
            } ${
              renomeando ? '' : 'cursor-grab active:cursor-grabbing'
            } ${
              // Pedindo confirmação, a aba fica avermelhada (translúcido: funciona no claro e no escuro)
              pedindo
                ? 'bg-red-500/15 text-red-500 ring-1 ring-red-500/40'
                : ativo
                  ? 'border-brand-500/50 bg-[var(--color-white)] font-semibold text-[color:var(--ativo-texto)] shadow-sm'
                  : 'text-slate-700 hover:bg-slate-900/10 hover:text-slate-900'
            }`}
          >
            {renomeando ? (
              <input
                aria-label="Nome da guia"
                value={g.nome}
                maxLength={24}
                onChange={(e) => useGuiasStore.getState().renomearGuia(g.id, e.target.value)}
                onBlur={(e) => !e.target.value.trim() && useGuiasStore.getState().renomearGuia(g.id, MODELOS[g.modelo].rotulo)}
                size={Math.max(g.nome.length, 4)}
                className={`rounded-lg bg-transparent px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 ${vertical ? 'w-full min-w-0' : ''}`}
              />
            ) : (
              <button
                type="button"
                className={vertical ? 'min-w-0 flex-1 truncate px-[13px] py-2 text-left' : 'px-3 py-1.5'}
                title={ativo && aoAtiva ? 'Clique para ampliar ou reduzir o painel' : 'Segure e arraste para mudar a ordem'}
                aria-current={ativo ? 'page' : undefined}
                aria-keyshortcuts={vertical ? 'Alt+ArrowUp Alt+ArrowDown' : 'Alt+ArrowLeft Alt+ArrowRight'}
                onClick={() => {
                  if (arrastou.current) return
                  if (ativo) aoAtiva?.()
                  useGuiasStore.getState().definirAtiva(g.id)
                  aoEscolher?.()
                }}
                onKeyDown={(e) => {
                  const antes = vertical ? 'ArrowUp' : 'ArrowLeft'
                  const depois = vertical ? 'ArrowDown' : 'ArrowRight'
                  if (!e.altKey || (e.key !== antes && e.key !== depois)) return
                  e.preventDefault()
                  useGuiasStore.getState().moverGuia(g.id, e.key === antes ? -1 : 1)
                }}
              >
                {g.nome}
              </button>
            )}

            {/* Favoritar: a estrela fica à vista quando a guia é favorita, e ela aparece em "Favoritas" */}
            {!pedindo && !renomeando && (
              <button
                key="favoritar"
                type="button"
                aria-label={g.favorita ? `Tirar a guia ${g.nome} das favoritas` : `Favoritar a guia ${g.nome}`}
                aria-pressed={!!g.favorita}
                title={g.favorita ? 'Favorita. Clique para tirar' : 'Favoritar guia'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => useGuiasStore.getState().alternarFavorita(g.id)}
                className={`mr-0.5 size-5 items-center justify-center rounded text-xs hover:bg-slate-200 focus-visible:flex ${g.favorita ? 'flex text-amber-500' : 'hidden text-slate-500 hover:text-slate-900 group-hover:flex'}`}
              >
                <Star aria-hidden className={`size-3.5 ${g.favorita ? 'fill-current' : ''}`} />
              </button>
            )}
            {/* Fixar: a guia fixada mostra o alfinete sempre e não pode ser excluída */}
            {!pedindo && !renomeando && (
              <button
                key="fixar"
                type="button"
                aria-label={g.fixada ? `Soltar a guia ${g.nome}` : `Fixar a guia ${g.nome}`}
                aria-pressed={!!g.fixada}
                title={g.fixada ? 'Guia fixada. Clique para soltar' : 'Fixar guia'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => useGuiasStore.getState().alternarFixada(g.id)}
                className={`mr-0.5 size-5 items-center justify-center rounded text-xs hover:bg-slate-200 focus-visible:flex ${g.fixada ? 'flex text-brand-600' : 'hidden text-slate-500 hover:text-slate-900 group-hover:flex'}`}
              >
                <Pin aria-hidden className={`size-3.5 ${g.fixada ? 'fill-current' : ''}`} />
              </button>
            )}
            {guias.length > 1 && !g.fixada &&
              (pedindo ? (
                <button
                  key="confirmar"
                  type="button"
                  autoFocus
                  onClick={() => {
                    setConfirmando(null)
                    useGuiasStore.getState().excluirGuia(g.id)
                  }}
                  onBlur={() => setConfirmando(null)}
                  onKeyDown={(e) => e.key === 'Escape' && setConfirmando(null)}
                  aria-label={`Mandar a guia ${g.nome} para a lixeira`}
                  className="surgir mr-1 rounded-md bg-red-600 px-2 py-0.5 text-xs font-semibold text-[#ffffff] shadow-sm transition hover:bg-red-700"
                >
                  Lixeira?
                </button>
              ) : (
                <button
                  key="excluir"
                  type="button"
                  aria-label={`Excluir guia ${g.nome}`}
                  title="Excluir guia"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setConfirmando(g.id)}
                  className="mr-1 hidden size-5 items-center justify-center rounded text-xs text-slate-500 hover:bg-slate-200 hover:text-red-600 focus-visible:flex group-hover:flex"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              ))}
          </Reorder.Item>
        )
      })}
    </Reorder.Group>
  )
}
