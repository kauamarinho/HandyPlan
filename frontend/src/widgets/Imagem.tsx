import { Image as ImageIcon, ImagePlus, Maximize2, Minimize2, RefreshCw, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { toast } from 'sonner'
import { Widget, BotaoIcone } from '../components/Widget'
import { comprimirImagem, useImagensStore } from '../stores/imagensStore'

/**
 * Imagem livre na guia: foto, quadro de metas, mapa da faculdade…
 * Arraste um arquivo, cole com Ctrl+V ou escolha no computador. Fica salva no navegador.
 */
export function Imagem({ className = '', widgetId = 'imagem' }: { className?: string; widgetId?: string }) {
  const imagem = useImagensStore((s) => s.porWidget[widgetId])
  const entrada = useRef<HTMLInputElement>(null)
  const [arrastando, setArrastando] = useState(false)
  const [carregando, setCarregando] = useState(false)

  async function usar(arquivo: File | Blob | null | undefined, nome = 'imagem') {
    if (!arquivo) return
    if (!arquivo.type.startsWith('image/')) {
      toast.error('Escolha um arquivo de imagem (JPG, PNG, WebP, GIF…).')
      return
    }
    setCarregando(true)
    try {
      const src = await comprimirImagem(arquivo)
      useImagensStore.getState().definir(widgetId, { src, nome, ajuste: imagem?.ajuste ?? 'cobrir' })
    } catch {
      toast.error('Não consegui abrir essa imagem.')
    } finally {
      setCarregando(false)
    }
  }

  function aoSoltar(e: DragEvent) {
    e.preventDefault()
    setArrastando(false)
    const f = e.dataTransfer.files[0]
    usar(f, f?.name)
  }

  function aoColar(e: ClipboardEvent) {
    const item = [...e.clipboardData.items].find((i) => i.type.startsWith('image/'))
    if (!item) return
    e.preventDefault()
    usar(item.getAsFile(), 'imagem colada')
  }

  const cobrir = imagem?.ajuste !== 'conter'

  return (
    <Widget
      icone={<ImageIcon />}
      titulo="Imagem"
      subtitulo={imagem?.nome}
      className={className}
      preencher
      acao={
        imagem && (
          <>
            <BotaoIcone
              rotulo={cobrir ? 'Mostrar a imagem inteira' : 'Preencher o espaço'}
              onClick={() => useImagensStore.getState().ajustar(widgetId, cobrir ? 'conter' : 'cobrir')}
            >
              {cobrir ? <Minimize2 aria-hidden className="size-4" /> : <Maximize2 aria-hidden className="size-4" />}
            </BotaoIcone>
            <BotaoIcone rotulo="Trocar a imagem" onClick={() => entrada.current?.click()}>
              <RefreshCw aria-hidden className="size-4" />
            </BotaoIcone>
            <BotaoIcone rotulo="Remover a imagem" onClick={() => useImagensStore.getState().definir(widgetId, null)}>
              <Trash2 aria-hidden className="size-4" />
            </BotaoIcone>
          </>
        )
      }
    >
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          usar(f, f?.name)
          e.target.value = ''
        }}
      />
      {/* biome-ignore lint/a11y/noStaticElementInteractions: área de soltar/colar; o botão interno cobre o teclado */}
      <div
        tabIndex={-1}
        onPaste={aoColar}
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={aoSoltar}
        className={`relative min-h-0 flex-1 overflow-hidden rounded-xl outline-none transition ${
          arrastando ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : ''
        }`}
      >
        {imagem ? (
          <img
            src={imagem.src}
            alt={imagem.nome}
            className={`size-full ${cobrir ? 'object-cover' : 'object-contain'}`}
            draggable={false}
          />
        ) : (
          <button
            type="button"
            onClick={() => entrada.current?.click()}
            disabled={carregando}
            className="flex size-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100">
              {carregando ? <Upload aria-hidden className="size-6 animate-pulse" /> : <ImagePlus aria-hidden className="size-6" />}
            </span>
            <span className="text-sm font-semibold">{carregando ? 'Preparando a imagem…' : 'Adicionar uma imagem'}</span>
            <span className="text-xs">Arraste um arquivo aqui, cole com Ctrl+V ou clique para escolher</span>
          </button>
        )}
      </div>
    </Widget>
  )
}
