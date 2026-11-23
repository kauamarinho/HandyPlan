import { Bot, UserRound } from 'lucide-react'
import { type ComponentType, useState } from 'react'
import { Widget } from '../components/Widget'
import { Modal } from '../components/ui/Modal'
import type { Agente } from './agentes.config'

/**
 * Avatar redondo, no mesmo círculo do Contato. Com imagem (campo `avatar` do agente), ela aparece recortada em círculo;
 * sem imagem, ou se o arquivo não existir, fica o avatar padrão de perfil.
 */
function Avatar({ agente, tamanho }: { agente: Agente; tamanho: string }) {
  const [falhou, setFalhou] = useState(false)
  const imagem = agente.avatar && !falhou ? agente.avatar : ''
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900/[0.07] text-slate-400 ${tamanho}`}>
      {imagem ? <img src={imagem} alt="" className="size-full object-cover" draggable={false} onError={() => setFalhou(true)} /> : <UserRound className="size-1/2" strokeWidth={1.5} />}
    </span>
  )
}

/** O widget de um agente, no formato do Contato: avatar grande no centro, e abaixo o nome e a descrição. Clicar abre a descrição completa. */
function CartaoAgente({ agente, className = '' }: { agente: Agente; className?: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <Widget icone={<Bot />} titulo="Agente" className={className}>
      <button
        type="button"
        onClick={() => setAberto(true)}
        title="Ver a descrição completa"
        className="flex min-h-full w-full flex-col items-center justify-center gap-3 rounded-2xl py-1 text-center transition-colors hover:bg-slate-900/[0.03] focus-visible:outline-2 focus-visible:outline-brand-500"
      >
        <Avatar agente={agente} tamanho="size-24" />
        <span className="flex min-w-0 max-w-full flex-col items-center">
          <span className="max-w-full truncate font-serif text-xl leading-7 text-slate-900">{agente.nome}</span>
          <span className="mt-1 line-clamp-3 max-w-full text-sm text-slate-500">{agente.descricao}</span>
        </span>
      </button>

      {/* Fecha com o X, com Esc ou clicando fora (o Modal do app cuida disso) */}
      <Modal aberto={aberto} titulo={agente.nome} sobre="Agente" onFechar={() => setAberto(false)}>
        <div className="flex gap-4">
          <Avatar agente={agente} tamanho="size-16" />
          <div className="min-w-0 flex-1 space-y-3 text-sm leading-relaxed text-slate-700">
            {agente.descricaoCompleta.split(/\n\s*\n/).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </Modal>
    </Widget>
  )
}

/** Um componente de widget para o agente (o registro de widgets cria um por agente do arquivo de config). */
export function criarWidgetDoAgente(agente: Agente): ComponentType<{ className?: string }> {
  const WidgetDoAgente = ({ className }: { className?: string }) => <CartaoAgente agente={agente} className={className} />
  WidgetDoAgente.displayName = `Agente(${agente.id})`
  return WidgetDoAgente
}
