import { Bot } from 'lucide-react'
import { useState } from 'react'
import { Widget } from '../components/Widget'
import { Modal } from '../components/ui/Modal'
import { AGENTES, type Agente } from './agentes.config'

/** Avatar redondo do agente: a inicial do nome sobre a cor dele. */
function Avatar({ agente, tamanho = 'p' }: { agente: Agente; tamanho?: 'p' | 'g' }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-[#ffffff] ${tamanho === 'g' ? 'size-12 text-lg' : 'size-9 text-sm'}`}
      style={{ backgroundColor: agente.cor ?? 'var(--color-slate-500)' }}
    >
      {agente.nome.trim().charAt(0).toUpperCase()}
    </span>
  )
}

/** Cartões dos agentes (a lista vem de agentes.config.ts). Clicar abre a descrição completa numa janela. */
export function Agentes({ className = '' }: { className?: string }) {
  const [aberto, setAberto] = useState<Agente | null>(null)

  return (
    <Widget icone={<Bot />} titulo="Agentes" subtitulo={`${AGENTES.length} ${AGENTES.length === 1 ? 'agente' : 'agentes'}`} className={className}>
      <ul className="grid gap-2 @md:grid-cols-2 @3xl:grid-cols-3">
        {AGENTES.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => setAberto(a)}
              className="flex w-full items-start gap-3 rounded-2xl border border-slate-200 p-3 text-left transition-colors hover:bg-slate-900/[0.04] focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <Avatar agente={a} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">{a.nome}</span>
                <span className="mt-0.5 line-clamp-2 block text-xs text-slate-600">{a.descricao}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* A janela fecha com o X, com Esc ou clicando fora (o Modal do app cuida disso) */}
      <Modal aberto={!!aberto} titulo={aberto?.nome ?? ''} sobre="Agente" onFechar={() => setAberto(null)}>
        {aberto && (
          <div className="flex gap-4">
            <Avatar agente={aberto} tamanho="g" />
            <div className="min-w-0 flex-1 space-y-3 text-sm leading-relaxed text-slate-700">
              {aberto.descricaoCompleta.split(/\n\s*\n/).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </Widget>
  )
}
