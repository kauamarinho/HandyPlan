import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

interface ModalProps {
  aberto: boolean
  titulo: string
  /** Linha pequena acima do título (de onde vem a pergunta) */
  sobre?: string
  onFechar: () => void
  /** "estreito" para confirmações curtas */
  largura?: 'normal' | 'estreito'
  children: ReactNode
}

/** Janela sobre a página: cantos bem arredondados, título serifado e o fechar no canto. */
export function Modal({ aberto, titulo, sobre, onFechar, largura = 'normal', children }: ModalProps) {
  useEffect(() => {
    if (!aberto) return
    // Esc com um seletor (popover do Radix) aberto fecha só o seletor, não o modal.
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[data-radix-popper-content-wrapper]') && onFechar()
    document.addEventListener('keydown', onKey)
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = anterior
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <button type="button" tabIndex={-1} aria-label="Fechar" className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-[2px]" onClick={onFechar} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`surgir relative flex max-h-[92dvh] w-full flex-col rounded-t-[28px] border border-slate-200 bg-white shadow-2xl sm:rounded-[28px] ${largura === 'estreito' ? 'sm:max-w-md' : 'sm:max-w-xl'}`}
      >
        <div className="flex items-start justify-between gap-4 px-7 pb-1 pt-6">
          <div className="min-w-0">
            {sobre && <p className="text-[13px] text-slate-500">{sobre}</p>}
            <h2 className="font-serif text-[1.625rem] leading-8 text-slate-900">{titulo}</h2>
          </div>
          <button type="button" className="-mr-2 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-900/[0.07] hover:text-slate-900" onClick={onFechar} aria-label="Fechar">
            <X aria-hidden className="size-[18px]" />
          </button>
        </div>
        <div className="overflow-y-auto px-7 pb-7 pt-4">{children}</div>
      </div>
    </div>
  )
}

interface ConfirmarProps {
  aberto: boolean
  sobre?: string
  titulo: string
  texto: string
  /** Rótulo do botão que confirma */
  confirmar: string
  /** Ação que apaga ou desfaz algo: o botão fica vermelho */
  perigo?: boolean
  onConfirmar: () => void
  onFechar: () => void
}

/** Pergunta de confirmação, no lugar do confirm() do navegador. */
export function Confirmar({ aberto, sobre, titulo, texto, confirmar, perigo = false, onConfirmar, onFechar }: ConfirmarProps) {
  return (
    <Modal aberto={aberto} sobre={sobre} titulo={titulo} onFechar={onFechar} largura="estreito">
      <p className="leading-7 text-slate-600">{texto}</p>
      <div className="mt-7 flex justify-end gap-2.5">
        <button type="button" className="btn-secondary bg-transparent" onClick={onFechar}>
          Cancelar
        </button>
        <button
          type="button"
          // biome-ignore lint/a11y/noAutofocus: o foco vai para a ação principal da pergunta
          autoFocus
          className={perigo ? 'btn-danger' : 'btn-primary'}
          onClick={() => {
            onConfirmar()
            onFechar()
          }}
        >
          {confirmar}
        </button>
      </div>
    </Modal>
  )
}
