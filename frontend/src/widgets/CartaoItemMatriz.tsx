import { CalendarClock, CheckSquare } from 'lucide-react'
import { progressoChecklist, situacaoDoPrazo, type CorEtiqueta, type Etiqueta, type ItemMatriz, type SituacaoPrazo } from '../lib/matriz'

export const COR_ETIQUETA: Record<CorEtiqueta, { fundo: string; nome: string }> = {
  vermelho: { fundo: 'bg-red-500', nome: 'Vermelho' },
  laranja: { fundo: 'bg-orange-500', nome: 'Laranja' },
  amarelo: { fundo: 'bg-amber-400', nome: 'Amarelo' },
  verde: { fundo: 'bg-emerald-500', nome: 'Verde' },
  azul: { fundo: 'bg-sky-500', nome: 'Azul' },
  roxo: { fundo: 'bg-violet-500', nome: 'Roxo' },
  rosa: { fundo: 'bg-pink-500', nome: 'Rosa' },
  cinza: { fundo: 'bg-slate-400', nome: 'Cinza' },
}

const formatarPrazo = (prazo: string) => new Date(`${prazo}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

const ROTULO_PRAZO: Record<SituacaoPrazo, string> = { vencido: 'Vencido', breve: 'Vence em breve', ok: '' }
const TOM_PRAZO: Record<SituacaoPrazo, string> = {
  vencido: 'bg-red-50 text-red-700',
  breve: 'bg-amber-50 text-amber-700',
  ok: 'bg-slate-100 text-slate-600',
}

function Faixa({ etiqueta }: { etiqueta: Etiqueta }) {
  const { fundo, nome } = COR_ETIQUETA[etiqueta.cor]
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-slate-700">
      <span aria-hidden className={`h-1.5 ${etiqueta.nome ? 'w-2.5' : 'w-6'} rounded-full ${fundo}`} />
      {etiqueta.nome ? <span>{etiqueta.nome}</span> : <span className="sr-only">{nome}</span>}
    </span>
  )
}

function BadgePrazo({ prazo, concluido }: { prazo: string; concluido: boolean }) {
  const situacao = concluido ? 'ok' : situacaoDoPrazo(prazo)
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${TOM_PRAZO[situacao]}`}>
      <CalendarClock aria-hidden className="size-3" />
      {formatarPrazo(prazo)}
      {ROTULO_PRAZO[situacao] && <span>· {ROTULO_PRAZO[situacao]}</span>}
    </span>
  )
}

function BadgeChecklist({ item }: { item: ItemMatriz }) {
  const { feitos, total } = progressoChecklist(item)
  if (total === 0) return null
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${feitos === total ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
    >
      <CheckSquare aria-hidden className="size-3" />
      <span className="sr-only">Checklist: </span>
      {feitos}/{total}
    </span>
  )
}

interface Props {
  item: ItemMatriz
  onAbrir: () => void
  onAlternarConcluido: () => void
}

export function CartaoItemMatriz({ item, onAbrir, onAlternarConcluido }: Props) {
  const temBadges = item.prazo !== null || item.checklist.length > 0
  return (
    <li
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', item.id)}
      className="flex cursor-grab items-start gap-1.5 rounded-lg border border-slate-200 bg-[var(--color-white)] px-2 py-1 shadow-sm active:cursor-grabbing"
    >
      <input type="checkbox" aria-label="Concluído" checked={item.concluido} onChange={onAlternarConcluido} className="mt-0.5 size-3.5 shrink-0 cursor-pointer accent-[var(--color-brand-600)]" />
      <button type="button" data-item-matriz={item.id} onClick={onAbrir} className="min-w-0 flex-1 rounded text-left focus-visible:outline-2 focus-visible:outline-brand-500">
        {item.etiquetas.length > 0 && (
          <span className="mb-0.5 flex flex-wrap gap-x-1.5 gap-y-0.5">
            {item.etiquetas.map((e) => (
              <Faixa key={e.cor} etiqueta={e} />
            ))}
          </span>
        )}
        <span className={`block break-words text-xs ${item.concluido ? 'text-slate-400 line-through' : item.texto ? 'text-slate-800' : 'text-slate-400'}`}>{item.texto || 'Sem título'}</span>
        {temBadges && (
          <span className="mt-0.5 flex flex-wrap gap-1">
            {item.prazo && <BadgePrazo prazo={item.prazo} concluido={item.concluido} />}
            <BadgeChecklist item={item} />
          </span>
        )}
      </button>
    </li>
  )
}
