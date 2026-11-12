import { ChevronRight, Download, File as FileIcon, FileImage, FileText, FolderTree, ListChecks, Paperclip, Plus, Trash2, Upload, X } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { toast } from 'sonner'
import { BotaoAdicionar, Widget } from '../components/Widget'
import { Vazio } from '../components/ui/Estados'
import { useBlocosStore, type Arquivo, type ItemLista, type Topico } from '../stores/blocosStore'
import { novoId } from '../stores/guiasStore'

/*
 * Componentes livres: a pessoa escreve o conteúdo. Cada instância do widget guarda o seu (pelo widgetId).
 */

interface Props {
  className?: string
  widgetId?: string
}

const SEM_ITENS: never[] = []

// ---------- Tópicos: estrutura em árvore ----------

/** Aplica uma mudança ao tópico de um id, em qualquer nível; devolver null remove. */
function mudar(lista: Topico[], id: string, f: (t: Topico) => Topico | null): Topico[] {
  return lista.flatMap((t) => {
    if (t.id === id) {
      const novo = f(t)
      return novo ? [novo] : []
    }
    return [{ ...t, filhos: mudar(t.filhos, id, f) }]
  })
}

const contar = (lista: Topico[]): number => lista.reduce((n, t) => n + 1 + contar(t.filhos), 0)
const novoTopico = (): Topico => ({ id: novoId(), texto: '', aberto: true, filhos: [] })

/** Tópicos e subtópicos que abrem e fecham: para organizar um assunto, um projeto ou uma matéria em níveis. */
export function Topicos({ className = '', widgetId = 'topicos' }: Props) {
  const topicos = useBlocosStore((s) => s.topicos[widgetId]) ?? SEM_ITENS
  const [foco, setFoco] = useState<string | null>(null)
  const gravar = (novo: Topico[]) => useBlocosStore.getState().definir('topicos', widgetId, novo)

  function adicionar(paiId?: string) {
    const novo = novoTopico()
    setFoco(novo.id)
    gravar(paiId ? mudar(topicos, paiId, (t) => ({ ...t, aberto: true, filhos: [...t.filhos, novo] })) : [...topicos, novo])
  }

  const linha = (t: Topico, nivel: number) => (
    // biome-ignore lint/a11y/useFocusableInteractive: o foco fica nos botões de dentro da linha
    <li key={t.id} role="treeitem" aria-expanded={t.filhos.length ? t.aberto : undefined}>
      <div className="group flex h-9 items-center gap-1 rounded-lg pr-1 transition-colors hover:bg-slate-900/5" style={{ paddingLeft: nivel * 18 }}>
        {t.filhos.length > 0 ? (
          <button
            type="button"
            aria-label={t.aberto ? 'Recolher' : 'Expandir'}
            onClick={() => gravar(mudar(topicos, t.id, (x) => ({ ...x, aberto: !x.aberto })))}
            className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:text-slate-900"
          >
            <ChevronRight aria-hidden className={`size-4 transition-transform duration-200 ${t.aberto ? 'rotate-90' : ''}`} />
          </button>
        ) : (
          <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
            <span className="size-1.5 rounded-full bg-slate-400" />
          </span>
        )}
        <input
          aria-label="Tópico"
          value={t.texto}
          placeholder="Escreva o tópico"
          // biome-ignore lint/a11y/noAutofocus: o foco vai para o tópico que acabou de ser criado
          autoFocus={foco === t.id}
          onChange={(e) => gravar(mudar(topicos, t.id, (x) => ({ ...x, texto: e.target.value })))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              adicionar()
            }
          }}
          className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400 ${nivel === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'}`}
        />
        <button
          type="button"
          aria-label="Adicionar subtópico"
          title="Adicionar subtópico"
          onClick={() => adicionar(t.id)}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 opacity-0 transition hover:bg-slate-900/10 hover:text-slate-900 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Plus aria-hidden className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Remover tópico"
          title="Remover (com os subtópicos)"
          onClick={() => gravar(mudar(topicos, t.id, () => null))}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      </div>
      {t.aberto && t.filhos.length > 0 && <ul role="group">{t.filhos.map((f) => linha(f, nivel + 1))}</ul>}
    </li>
  )

  const total = contar(topicos)
  return (
    <Widget
      icone={<FolderTree />}
      titulo="Tópicos"
      subtitulo={total ? `${total} ${total === 1 ? 'item' : 'itens'}` : 'Organize um assunto em níveis'}
      className={className}
      rodape={<BotaoAdicionar rotulo="Adicionar tópico" onClick={() => adicionar()} />}
    >
      {topicos.length === 0 ? (
        <Vazio icone={<FolderTree className="text-slate-400" />} titulo="Nenhum tópico" texto="Crie o primeiro e depois use o + de cada linha para abrir subtópicos." />
      ) : (
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: árvore de tópicos com níveis que abrem e fecham
        <ul role="tree" aria-label="Tópicos">
          {topicos.map((t) => linha(t, 0))}
        </ul>
      )}
    </Widget>
  )
}

// ---------- Lista: itens livres, com rolagem ----------

/** Lista livre para marcar: compras, leituras, ideias. Cresce o quanto precisar e rola dentro do componente. */
export function Lista({ className = '', widgetId = 'lista' }: Props) {
  const itens = useBlocosStore((s) => s.listas[widgetId]) ?? SEM_ITENS
  const [texto, setTexto] = useState('')
  const gravar = (novo: ItemLista[]) => useBlocosStore.getState().definir('listas', widgetId, novo)
  const feitos = itens.filter((i) => i.feito).length

  function adicionar() {
    const t = texto.trim()
    if (!t) return
    gravar([...itens, { id: novoId(), texto: t, feito: false }])
    setTexto('')
  }

  return (
    <Widget
      icone={<ListChecks />}
      titulo="Lista"
      subtitulo={itens.length ? `${feitos} de ${itens.length} marcados` : 'Itens livres para marcar'}
      className={className}
      preencher
      acao={
        feitos > 0 && (
          <button type="button" onClick={() => gravar(itens.filter((i) => !i.feito))} className="rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
            Limpar marcados
          </button>
        )
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          adicionar()
        }}
        className="mb-2 flex shrink-0 gap-2"
      >
        <input aria-label="Novo item" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva e aperte Enter" maxLength={200} className="input h-10 py-0" />
        <button type="submit" aria-label="Adicionar item" disabled={!texto.trim()} className="btn-secondary size-10 shrink-0 p-0">
          <Plus aria-hidden className="size-4" />
        </button>
      </form>
      {itens.length === 0 ? (
        <Vazio icone={<ListChecks className="text-slate-400" />} titulo="Lista vazia" texto="Compras, leituras, ideias: o que você quiser marcar depois." />
      ) : (
        <ul className="-mr-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-2">
          {itens.map((i) => (
            <li key={i.id} className="group flex min-h-9 items-center gap-2.5 rounded-lg px-1.5 transition-colors hover:bg-slate-900/5">
              <input
                type="checkbox"
                checked={i.feito}
                aria-label={i.texto}
                onChange={() => gravar(itens.map((x) => (x.id === i.id ? { ...x, feito: !x.feito } : x)))}
                className="size-4 shrink-0 accent-[var(--color-brand-600)]"
              />
              <span className={`min-w-0 flex-1 break-words py-1.5 text-sm ${i.feito ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{i.texto}</span>
              <button
                type="button"
                aria-label={`Remover ${i.texto}`}
                onClick={() => gravar(itens.filter((x) => x.id !== i.id))}
                className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Widget>
  )
}

// ---------- Arquivos: envio e guarda de arquivos ----------

/** Os arquivos ficam no armazenamento do navegador, que é pequeno: daí os limites. */
const LIMITE_ARQUIVO = 1.5 * 1024 * 1024
const LIMITE_TOTAL = 3 * 1024 * 1024

const tamanho = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`)

const lerComoDataURL = (f: File) =>
  new Promise<string>((ok, erro) => {
    const leitor = new FileReader()
    leitor.onload = () => ok(String(leitor.result))
    leitor.onerror = () => erro(leitor.error)
    leitor.readAsDataURL(f)
  })

function IconeArquivo({ tipo }: { tipo: string }) {
  if (tipo.startsWith('image/')) return <FileImage aria-hidden className="size-5" />
  if (tipo.startsWith('text/') || tipo.includes('pdf') || tipo.includes('document')) return <FileText aria-hidden className="size-5" />
  return <FileIcon aria-hidden className="size-5" />
}

/** Área para soltar arquivos (ou escolher no computador) e a lista do que foi guardado, com download. */
export function Arquivos({ className = '', widgetId = 'arquivos' }: Props) {
  const arquivos = useBlocosStore((s) => s.arquivos[widgetId]) ?? SEM_ITENS
  const entrada = useRef<HTMLInputElement>(null)
  const [arrastando, setArrastando] = useState(false)
  const gravar = (novo: Arquivo[]) => useBlocosStore.getState().definir('arquivos', widgetId, novo)
  const usado = arquivos.reduce((t, a) => t + a.tamanho, 0)

  async function receber(lista: FileList | null) {
    if (!lista?.length) return
    const novos: Arquivo[] = []
    let total = usado
    for (const f of lista) {
      if (f.size > LIMITE_ARQUIVO) {
        toast.error(`“${f.name}” é grande demais`, { description: `O limite por arquivo é ${tamanho(LIMITE_ARQUIVO)}.` })
        continue
      }
      if (total + f.size > LIMITE_TOTAL) {
        toast.error('Este componente está cheio', { description: `Cabem ${tamanho(LIMITE_TOTAL)} no total. Remova um arquivo para liberar espaço.` })
        break
      }
      try {
        novos.push({ id: novoId(), nome: f.name, tipo: f.type || 'application/octet-stream', tamanho: f.size, dados: await lerComoDataURL(f) })
        total += f.size
      } catch {
        toast.error(`Não consegui ler “${f.name}”.`)
      }
    }
    if (novos.length) {
      gravar([...arquivos, ...novos])
      toast.success(novos.length === 1 ? `“${novos[0].nome}” guardado` : `${novos.length} arquivos guardados`)
    }
  }

  function aoSoltar(e: DragEvent) {
    e.preventDefault()
    setArrastando(false)
    receber(e.dataTransfer.files)
  }

  return (
    <Widget icone={<Paperclip />} titulo="Arquivos" subtitulo={arquivos.length ? `${arquivos.length} ${arquivos.length === 1 ? 'arquivo' : 'arquivos'} · ${tamanho(usado)}` : 'Guardados neste navegador'} className={className} preencher>
      <input ref={entrada} type="file" multiple hidden onChange={(e) => receber(e.target.files).then(() => (e.target.value = ''))} />
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={aoSoltar}
        className={`flex shrink-0 flex-col items-center gap-1 rounded-2xl border border-dashed px-4 py-5 text-center transition-colors ${
          arrastando ? 'border-brand-500 bg-brand-500/10' : 'border-slate-300 hover:border-slate-400 hover:bg-slate-900/[0.03]'
        }`}
      >
        <span aria-hidden className="mb-1 flex size-10 items-center justify-center rounded-full bg-slate-900/[0.06] text-slate-600">
          <Upload className="size-5" />
        </span>
        <span className="text-sm font-medium text-slate-900">Arraste arquivos ou clique para escolher</span>
        <span className="text-xs text-slate-500">
          Até {tamanho(LIMITE_ARQUIVO)} por arquivo, {tamanho(LIMITE_TOTAL)} no total
        </span>
      </button>

      {arquivos.length > 0 && (
        <ul className="-mr-2 mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-2">
          {arquivos.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-900/[0.06] text-slate-600">
                <IconeArquivo tipo={a.tipo} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-900">{a.nome}</span>
                <span className="block text-xs text-slate-500">{tamanho(a.tamanho)}</span>
              </span>
              <a href={a.dados} download={a.nome} aria-label={`Baixar ${a.nome}`} title="Baixar" className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-900/[0.07] hover:text-slate-900">
                <Download aria-hidden className="size-4" />
              </a>
              <button
                type="button"
                aria-label={`Remover ${a.nome}`}
                title="Remover"
                onClick={() => gravar(arquivos.filter((x) => x.id !== a.id))}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-500/10 hover:text-red-600"
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Widget>
  )
}
