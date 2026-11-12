import { Camera, Pencil, Phone, Check, UserRound } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Widget, BotaoIcone } from '../components/Widget'
import { comprimirImagem } from '../stores/imagensStore'
import { CONTATO_VAZIO, useContatosStore } from '../stores/contatosStore'

/** Cartão de contato, em pé: foto, nome, apelido e telefone. Cada componente guarda uma pessoa. */
export function Contato({ className = '', widgetId = 'contato' }: { className?: string; widgetId?: string }) {
  const salvo = useContatosStore((s) => s.porWidget[widgetId])
  const contato = salvo ?? CONTATO_VAZIO
  const vazio = !contato.nome && !contato.telefone && !contato.apelido && !contato.foto
  const [editando, setEditando] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)
  const mudar = (parte: Partial<typeof contato>) => useContatosStore.getState().definir(widgetId, { ...contato, ...parte })
  const emEdicao = editando || vazio

  async function trocarFoto(arquivo?: File) {
    if (!arquivo) return
    if (!arquivo.type.startsWith('image/')) {
      toast.error('Escolha um arquivo de imagem.')
      return
    }
    try {
      mudar({ foto: await comprimirImagem(arquivo, 320) })
    } catch {
      toast.error('Não consegui abrir essa imagem.')
    }
  }

  const foto = (
    <button
      type="button"
      onClick={() => entrada.current?.click()}
      aria-label="Escolher a foto"
      title="Escolher a foto"
      className="group/foto relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900/[0.07] text-slate-400 transition hover:bg-slate-900/10"
    >
      {contato.foto ? <img src={contato.foto} alt="" className="size-full object-cover" draggable={false} /> : <UserRound aria-hidden className="size-12" strokeWidth={1.5} />}
      <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition group-hover/foto:opacity-100">
        <Camera className="size-5" />
      </span>
    </button>
  )

  return (
    <Widget
      icone={<UserRound />}
      titulo="Contato"
      className={className}
      acao={
        !vazio && (
          <BotaoIcone rotulo={editando ? 'Concluir' : 'Editar contato'} onClick={() => setEditando((e) => !e)}>
            {editando ? <Check aria-hidden className="size-4" /> : <Pencil aria-hidden className="size-4" />}
          </BotaoIcone>
        )
      }
    >
      <input ref={entrada} type="file" accept="image/*" hidden onChange={(e) => { trocarFoto(e.target.files?.[0]); e.target.value = '' }} />
      <div className="flex min-h-full flex-col items-center justify-center gap-3 py-1 text-center">
        {foto}
        {emEdicao ? (
          <div className="w-full space-y-2">
            <input aria-label="Nome" className="input" placeholder="Nome" maxLength={60} value={contato.nome} onChange={(e) => mudar({ nome: e.target.value })} />
            <input aria-label="Apelido" className="input" placeholder="Apelido" maxLength={30} value={contato.apelido} onChange={(e) => mudar({ apelido: e.target.value })} />
            <input aria-label="Telefone" className="input" type="tel" inputMode="tel" placeholder="Telefone" maxLength={24} value={contato.telefone} onChange={(e) => mudar({ telefone: e.target.value.replace(/[^\d+()\s-]/g, '') })} />
          </div>
        ) : (
          <div className="min-w-0 max-w-full">
            <p className="truncate font-serif text-xl leading-7 text-slate-900">{contato.nome || 'Sem nome'}</p>
            {contato.apelido && <p className="truncate text-sm text-slate-500">“{contato.apelido}”</p>}
            {contato.telefone && (
              <a href={`tel:${contato.telefone.replace(/[^\d+]/g, '')}`} className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-sm font-medium tabular-nums text-slate-700 transition hover:border-slate-400 hover:text-slate-900">
                <Phone aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">{contato.telefone}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </Widget>
  )
}
