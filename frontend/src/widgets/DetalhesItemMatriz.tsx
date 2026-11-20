import { Check, Plus, Trash2, X } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Modal } from '../components/ui/Modal'
import { SeletorData } from '../components/ui/SeletoresData'
import {
  adicionarItemChecklist,
  alternarConcluido,
  alternarEtiqueta,
  alternarItemChecklist,
  CORES_ETIQUETA,
  definirDescricao,
  definirPrazo,
  editarItem,
  editarItemChecklist,
  MAX_CHECKLIST,
  MAX_DESCRICAO,
  MAX_ETIQUETAS,
  MAX_NOME_ETIQUETA,
  MAX_TEXTO,
  nomearEtiqueta,
  progressoChecklist,
  removerItem,
  removerItemChecklist,
  type ItemMatriz,
  type Matriz,
} from '../lib/matriz'
import { COR_ETIQUETA } from './CartaoItemMatriz'

interface Props {
  item: ItemMatriz
  m: Matriz
  gravar: (m: Matriz) => void
  onFechar: () => void
}

const FOCAVEIS = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-1.5 text-sm font-medium text-slate-700">{titulo}</h3>
      {children}
    </section>
  )
}

export function DetalhesItemMatriz({ item, m, gravar, onFechar }: Props) {
  const raiz = useRef<HTMLDivElement>(null)
  const [novoPasso, setNovoPasso] = useState('')
  const { feitos, total } = progressoChecklist(item)
  const cheio = item.etiquetas.length >= MAX_ETIQUETAS

  const prenderFoco = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !raiz.current) return
    const alvos = Array.from(raiz.current.querySelectorAll<HTMLElement>(FOCAVEIS))
    if (alvos.length === 0) return
    const primeiro = alvos[0]
    const ultimo = alvos[alvos.length - 1]
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault()
      primeiro.focus()
    }
  }

  const adicionarPasso = () => {
    gravar(adicionarItemChecklist(m, item.id, novoPasso))
    setNovoPasso('')
  }

  return (
    <Modal aberto titulo="Detalhes do item" onFechar={onFechar}>
      <div ref={raiz} onKeyDown={prenderFoco}>
        <label className="block">
          <span className="label">Texto</span>
          <input autoFocus className="input" value={item.texto} maxLength={MAX_TEXTO} placeholder="Digite algo" onChange={(e) => gravar(editarItem(m, item.id, e.target.value))} />
        </label>

        <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={item.concluido} onChange={() => gravar(alternarConcluido(m, item.id))} className="size-4 accent-[var(--color-brand-600)]" />
          Concluído
        </label>

        <Secao titulo="Descrição">
          <textarea aria-label="Descrição" className="input min-h-24 resize-y" value={item.descricao} maxLength={MAX_DESCRICAO} onChange={(e) => gravar(definirDescricao(m, item.id, e.target.value))} />
          <p className="mt-1 text-right text-xs text-slate-500">
            {item.descricao.length}/{MAX_DESCRICAO}
          </p>
        </Secao>

        <Secao titulo="Etiquetas">
          <ul className="flex flex-wrap gap-2">
            {CORES_ETIQUETA.map((cor) => {
              const ativa = item.etiquetas.some((e) => e.cor === cor)
              return (
                <li key={cor}>
                  <button
                    type="button"
                    aria-pressed={ativa}
                    disabled={!ativa && cheio}
                    onClick={() => gravar(alternarEtiqueta(m, item.id, cor))}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs text-slate-700 transition focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-40 ${ativa ? 'border-slate-700 bg-slate-100' : 'border-slate-300 hover:bg-slate-50'}`}
                  >
                    <span aria-hidden className={`size-3 rounded-full ${COR_ETIQUETA[cor].fundo}`} />
                    {COR_ETIQUETA[cor].nome}
                    {ativa && <Check aria-hidden className="size-3" />}
                  </button>
                </li>
              )
            })}
          </ul>
          {item.etiquetas.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {item.etiquetas.map((e) => (
                <li key={e.cor} className="flex items-center gap-2">
                  <span aria-hidden className={`size-3 shrink-0 rounded-full ${COR_ETIQUETA[e.cor].fundo}`} />
                  <input
                    aria-label={`Nome da etiqueta ${COR_ETIQUETA[e.cor].nome}`}
                    className="input py-1.5"
                    value={e.nome}
                    maxLength={MAX_NOME_ETIQUETA}
                    placeholder="Nome (opcional)"
                    onChange={(ev) => gravar(nomearEtiqueta(m, item.id, e.cor, ev.target.value))}
                  />
                </li>
              ))}
            </ul>
          )}
        </Secao>

        <Secao titulo="Prazo">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <SeletorData valor={item.prazo ?? ''} onChange={(v) => gravar(definirPrazo(m, item.id, v))} />
            </div>
            {item.prazo && (
              <button type="button" aria-label="Remover o prazo" onClick={() => gravar(definirPrazo(m, item.id, null))} className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/[0.07] hover:text-slate-900">
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
        </Secao>

        <Secao titulo={total > 0 ? `Checklist (${feitos}/${total})` : 'Checklist'}>
          {total > 0 && (
            <ul className="space-y-1.5">
              {item.checklist.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  <input type="checkbox" aria-label={`Feito: ${p.texto}`} checked={p.feito} onChange={() => gravar(alternarItemChecklist(m, item.id, p.id))} className="size-4 shrink-0 accent-[var(--color-brand-600)]" />
                  <input
                    aria-label="Texto do passo"
                    className={`input py-1.5 ${p.feito ? 'text-slate-400 line-through' : ''}`}
                    value={p.texto}
                    maxLength={MAX_TEXTO}
                    onChange={(e) => gravar(editarItemChecklist(m, item.id, p.id, e.target.value))}
                  />
                  <button type="button" aria-label={`Remover o passo ${p.texto}`} onClick={() => gravar(removerItemChecklist(m, item.id, p.id))} className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-red-600">
                    <X aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {total < MAX_CHECKLIST ? (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                adicionarPasso()
              }}
            >
              <input aria-label="Novo passo do checklist" className="input py-1.5" value={novoPasso} maxLength={MAX_TEXTO} placeholder="Novo passo" onChange={(e) => setNovoPasso(e.target.value)} />
              <button type="submit" disabled={!novoPasso.trim()} className="btn-secondary shrink-0">
                <Plus aria-hidden className="size-4" /> Adicionar
              </button>
            </form>
          ) : (
            <p className="mt-2 text-xs text-slate-500">Limite de {MAX_CHECKLIST} passos.</p>
          )}
        </Secao>

        <div className="mt-7 flex justify-between gap-2.5">
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              gravar(removerItem(m, item.id))
              onFechar()
            }}
          >
            <Trash2 aria-hidden className="size-4" /> Apagar
          </button>
          <button type="button" className="btn-primary" onClick={onFechar}>
            Pronto
          </button>
        </div>
      </div>
    </Modal>
  )
}
