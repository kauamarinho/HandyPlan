import { FileText } from 'lucide-react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Widget } from '../components/Widget'
import { Segmentado } from '../components/ui/Segmentado'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import { alternarTarefa, renderizarMarkdown } from '../lib/markdown'

type Modo = 'editar' | 'ver' | 'dividir'

interface Documento {
  texto: string
  modo: Modo
}

const PADRAO: Documento = {
  texto: '# Título\n\nEscreva em **Markdown**: *itálico*, `código` e [links](https://www.markdownguide.org).\n\n- [x] Listas de tarefas\n- [ ] Que dá para marcar\n\n> Citações também.\n',
  modo: 'dividir',
}

/** O texto de cada widget Markdown; fica com os dados locais do usuário e salva sozinho a cada alteração. */
export const useMarkdownStore = create<{ porWidget: Record<string, Documento>; atualizar: (id: string, m: Partial<Documento>) => void }>()(
  persist(
    (set) => ({
      porWidget: {},
      atualizar: (id, m) => set((s) => ({ porWidget: { ...s.porWidget, [id]: { ...PADRAO, ...s.porWidget[id], ...m } } })),
    }),
    { name: 'handyplan-markdown', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)
registrarStoreDoUsuario(useMarkdownStore)

/** Texto em Markdown com edição e pré-visualização (só a edição, só a leitura ou lado a lado). O HTML nunca é injetado: veja lib/markdown. */
export function Markdown({ className = '', widgetId = 'markdown' }: { className?: string; widgetId?: string }) {
  const doc = useMarkdownStore((s) => s.porWidget[widgetId]) ?? PADRAO
  const atualizar = (m: Partial<Documento>) => useMarkdownStore.getState().atualizar(widgetId, m)

  const editor = (
    <textarea
      aria-label="Texto em Markdown"
      value={doc.texto}
      onChange={(e) => atualizar({ texto: e.target.value })}
      placeholder="Escreva em Markdown…"
      spellCheck
      className="min-h-0 w-full flex-1 resize-none bg-transparent font-mono text-[13px] leading-relaxed outline-none placeholder:text-slate-400"
    />
  )
  const leitura = (
    <div className="md min-h-0 w-full flex-1 overflow-y-auto" role="region" aria-label="Pré-visualização">
      {doc.texto.trim() ? renderizarMarkdown(doc.texto, { aoAlternarTarefa: (l) => atualizar({ texto: alternarTarefa(doc.texto, l) }) }) : <p className="text-slate-400">Nada para mostrar ainda.</p>}
    </div>
  )

  return (
    <Widget
      icone={<FileText />}
      titulo="Markdown"
      className={className}
      preencher
      acao={
        <Segmentado
          rotulo="Modo"
          valor={doc.modo}
          onChange={(modo) => atualizar({ modo })}
          opcoes={[
            { valor: 'editar', rotulo: 'Editar' },
            { valor: 'dividir', rotulo: 'Dividido' },
            { valor: 'ver', rotulo: 'Ver' },
          ]}
        />
      }
    >
      {doc.modo === 'editar' && editor}
      {doc.modo === 'ver' && leitura}
      {doc.modo === 'dividir' && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 @xl:flex-row">
          <div className="flex min-h-0 flex-1 flex-col @xl:border-r @xl:border-slate-200 @xl:pr-3">{editor}</div>
          <div className="flex min-h-0 flex-1 flex-col border-t border-slate-200 pt-3 @xl:border-t-0 @xl:pt-0">{leitura}</div>
        </div>
      )}
    </Widget>
  )
}
