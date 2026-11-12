import { Check, CodeXml, Copy, Moon, Sun } from 'lucide-react'
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Widget } from '../components/Widget'
import { Selecao } from '../components/ui/Selecao'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import { type Linguagem, realcar, type TipoToken } from '../lib/realce'
import { carregarFontes } from '../stores/textosStore'

const LINGUAGENS: { valor: Linguagem; rotulo: string; extensao: string }[] = [
  { valor: 'java', rotulo: 'Java', extensao: 'java' },
  { valor: 'typescript', rotulo: 'TypeScript / JavaScript', extensao: 'ts' },
  { valor: 'python', rotulo: 'Python', extensao: 'py' },
  { valor: 'sql', rotulo: 'SQL', extensao: 'sql' },
  { valor: 'shell', rotulo: 'Terminal (Shell)', extensao: 'sh' },
  { valor: 'json', rotulo: 'JSON', extensao: 'json' },
  { valor: 'texto', rotulo: 'Texto puro', extensao: 'txt' },
]

type Ide = 'intellij' | 'vscode'
type Cor = 'escuro' | 'claro'

interface Arquivo {
  nome: string
  linguagem: Linguagem
  conteudo: string
  ide: Ide
  cor: Cor
}

const PADRAO: Arquivo = {
  nome: 'Main.java',
  linguagem: 'java',
  conteudo: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Olá, Handy!");\n    }\n}\n',
  ide: 'intellij',
  cor: 'escuro',
}

/** O código de cada widget, um arquivo por instância; fica com os dados locais do usuário. */
const useCodigosStore = create<{ porWidget: Record<string, Arquivo>; atualizar: (id: string, m: Partial<Arquivo>) => void }>()(
  persist(
    (set) => ({
      porWidget: {},
      atualizar: (id, m) => set((s) => ({ porWidget: { ...s.porWidget, [id]: { ...PADRAO, ...s.porWidget[id], ...m } } })),
    }),
    { name: 'handyplan-codigos', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)
registrarStoreDoUsuario(useCodigosStore)

interface Visual {
  fonte: string
  fundo: string
  barra: string
  borda: string
  /** Aba ativa: cor do fundo e da marca (embaixo no IntelliJ, em cima no VS Code) */
  aba: string
  marcaAba: string
  marcaEmCima: boolean
  textoAba: string
  numeros: string
  numeroAtual: string
  cursor: string
  selecao: string
  status: string
  textoStatus: string
  tokens: Record<TipoToken, string>
}

const INTELLIJ = "'JetBrains Mono', ui-monospace, 'Cascadia Code', Consolas, monospace"
const VSCODE = "Consolas, 'Cascadia Code', 'Courier New', ui-monospace, monospace"

/** As cores de verdade de cada IDE: Darcula e Light no IntelliJ, Dark+ e Light+ no VS Code. */
const VISUAIS: Record<Ide, Record<Cor, Visual>> = {
  intellij: {
    escuro: {
      fonte: INTELLIJ, fundo: '#1e1f22', barra: '#2b2d30', borda: '#1a1b1e', aba: '#1e1f22', marcaAba: '#3574f0', marcaEmCima: false,
      textoAba: '#dfe1e5', numeros: '#4b5059', numeroAtual: '#a1a3ab', cursor: '#dfe1e5', selecao: '#214283', status: '#2b2d30', textoStatus: '#868a91',
      tokens: { texto: '#bcbec4', palavra: '#cf8e6d', string: '#6aab73', numero: '#2aacb8', comentario: '#7a7e85', anotacao: '#b3ae60', funcao: '#56a8f5', tipo: '#bcbec4' },
    },
    claro: {
      fonte: INTELLIJ, fundo: '#ffffff', barra: '#f7f8fa', borda: '#ebecf0', aba: '#ffffff', marcaAba: '#3574f0', marcaEmCima: false,
      textoAba: '#000000', numeros: '#aeb3c2', numeroAtual: '#767a8a', cursor: '#000000', selecao: '#a6d2ff', status: '#f7f8fa', textoStatus: '#6c707e',
      tokens: { texto: '#080808', palavra: '#0033b3', string: '#067d17', numero: '#1750eb', comentario: '#8c8c8c', anotacao: '#9e880d', funcao: '#00627a', tipo: '#000000' },
    },
  },
  vscode: {
    escuro: {
      fonte: VSCODE, fundo: '#1e1e1e', barra: '#252526', borda: '#1e1e1e', aba: '#1e1e1e', marcaAba: '#0078d4', marcaEmCima: true,
      textoAba: '#ffffff', numeros: '#858585', numeroAtual: '#c6c6c6', cursor: '#aeafad', selecao: '#264f78', status: '#007acc', textoStatus: '#ffffff',
      tokens: { texto: '#d4d4d4', palavra: '#569cd6', string: '#ce9178', numero: '#b5cea8', comentario: '#6a9955', anotacao: '#dcdcaa', funcao: '#dcdcaa', tipo: '#4ec9b0' },
    },
    claro: {
      fonte: VSCODE, fundo: '#ffffff', barra: '#f3f3f3', borda: '#e5e5e5', aba: '#ffffff', marcaAba: '#005fb8', marcaEmCima: true,
      textoAba: '#333333', numeros: '#237893', numeroAtual: '#0b216f', cursor: '#000000', selecao: '#add6ff', status: '#007acc', textoStatus: '#ffffff',
      tokens: { texto: '#000000', palavra: '#0000ff', string: '#a31515', numero: '#098658', comentario: '#008000', anotacao: '#795e26', funcao: '#795e26', tipo: '#267f99' },
    },
  },
}

const ESPACOS = '    '
// Texto e realce precisam ter exatamente a mesma métrica para o cursor cair no lugar certo
const METRICA = 'm-0 whitespace-pre p-3 text-[13px] leading-5 [tab-size:4]'

/** Uma área de código no estilo de uma IDE (IntelliJ ou VS Code, escura ou clara): números de linha, realce e salvamento automático. */
export function Codigo({ className = '', widgetId = 'codigo' }: { className?: string; widgetId?: string }) {
  useEffect(carregarFontes, [])
  const arquivo = useCodigosStore((s) => s.porWidget[widgetId]) ?? PADRAO
  const atualizar = (m: Partial<Arquivo>) => useCodigosStore.getState().atualizar(widgetId, m)
  const area = useRef<HTMLTextAreaElement>(null)
  const realce = useRef<HTMLPreElement>(null)
  const numeros = useRef<HTMLDivElement>(null)
  const sair = useRef(false)
  const [cursor, setCursor] = useState({ linha: 1, coluna: 1 })
  const [copiado, setCopiado] = useState(false)

  const v = VISUAIS[arquivo.ide ?? 'intellij'][arquivo.cor ?? 'escuro']
  const tokens = useMemo(() => realcar(arquivo.conteudo, arquivo.linguagem), [arquivo.conteudo, arquivo.linguagem])
  const linhas = arquivo.conteudo.split('\n').length

  // O realce e os números de linha ficam atrás do textarea e acompanham a rolagem dele
  function sincronizar() {
    const a = area.current
    if (!a) return
    if (realce.current) realce.current.style.transform = `translate(${-a.scrollLeft}px, ${-a.scrollTop}px)`
    if (numeros.current) numeros.current.style.transform = `translateY(${-a.scrollTop}px)`
  }

  function lerCursor() {
    const a = area.current
    if (!a) return
    const quebras = a.value.slice(0, a.selectionStart).split('\n')
    setCursor({ linha: quebras.length, coluna: quebras[quebras.length - 1].length + 1 })
  }

  /** Troca o trecho selecionado por outro texto, mantendo o desfazer do navegador quando possível. */
  function inserir(texto: string) {
    const a = area.current
    if (!a) return
    a.focus()
    // execCommand preserva o Ctrl+Z; sem ele, troca o valor direto
    if (!document.execCommand?.('insertText', false, texto)) {
      const { selectionStart: i, selectionEnd: f, value } = a
      atualizar({ conteudo: value.slice(0, i) + texto + value.slice(f) })
      requestAnimationFrame(() => a.setSelectionRange(i + texto.length, i + texto.length))
    }
  }

  function teclar(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Escape') {
      // Esc e depois Tab sai do editor (o Tab sozinho indenta)
      sair.current = true
      return
    }
    if (e.key === 'Tab' && !sair.current && !e.shiftKey) {
      e.preventDefault()
      inserir(ESPACOS)
    } else if (e.key === 'Enter') {
      // A linha nova começa com a mesma indentação da atual
      const a = e.currentTarget
      const inicioLinha = a.value.lastIndexOf('\n', a.selectionStart - 1) + 1
      const indentacao = /^[ \t]*/.exec(a.value.slice(inicioLinha))?.[0] ?? ''
      if (indentacao) {
        e.preventDefault()
        inserir(`\n${indentacao}`)
      }
    }
    sair.current = false
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(arquivo.conteudo)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
    } catch {
      // sem permissão de área de transferência: nada a fazer
    }
  }

  const ling = LINGUAGENS.find((l) => l.valor === arquivo.linguagem) ?? LINGUAGENS[0]
  const escuro = (arquivo.cor ?? 'escuro') === 'escuro'

  return (
    <Widget
      icone={<CodeXml />}
      titulo="Código"
      subtitulo={`${linhas} ${linhas === 1 ? 'linha' : 'linhas'} · salvo automaticamente`}
      className={className}
      preencher
      acao={
        <div className="flex flex-wrap items-center gap-1">
          <Selecao
            rotulo="Linguagem"
            valor={arquivo.linguagem}
            onChange={(linguagem) => {
              // O nome acompanha a linguagem enquanto ainda for o nome padrão de outra
              const ext = LINGUAGENS.find((l) => l.valor === linguagem)?.extensao
              const padrao = /^(Main|main|script|consulta|dados|nota)\.\w+$/.test(arquivo.nome)
              atualizar({ linguagem, ...(padrao && ext ? { nome: arquivo.nome.replace(/\.\w+$/, `.${ext}`) } : {}) })
            }}
            opcoes={LINGUAGENS.map((l) => ({ valor: l.valor, rotulo: l.rotulo }))}
          />
          <Selecao
            rotulo="Estilo da IDE"
            valor={arquivo.ide ?? 'intellij'}
            onChange={(ide) => atualizar({ ide })}
            opcoes={[
              { valor: 'intellij', rotulo: 'IntelliJ' },
              { valor: 'vscode', rotulo: 'VS Code' },
            ]}
          />
          <button
            type="button"
            onClick={() => atualizar({ cor: escuro ? 'claro' : 'escuro' })}
            aria-label={escuro ? 'Editor claro' : 'Editor escuro'}
            title={escuro ? 'Editor claro' : 'Editor escuro'}
            className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900"
          >
            {escuro ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
          </button>
          <button type="button" onClick={copiar} aria-label="Copiar o código" title="Copiar o código" className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
            {copiado ? <Check aria-hidden className="size-4 text-emerald-600" /> : <Copy aria-hidden className="size-4" />}
          </button>
        </div>
      }
    >
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border"
        style={{ fontFamily: v.fonte, background: v.fundo, borderColor: v.borda, color: v.tokens.texto, ['--selecao' as string]: v.selecao }}
      >
        {/* Aba do arquivo, como na IDE escolhida */}
        <div className="flex shrink-0 items-stretch border-b" style={{ background: v.barra, borderColor: v.borda }}>
          <label
            className="flex items-center gap-2 px-3 py-1.5 text-xs"
            style={{ background: v.aba, color: v.textoAba, boxShadow: `inset 0 ${v.marcaEmCima ? '' : '-'}2px 0 ${v.marcaAba}` }}
          >
            <span aria-hidden className="size-2 rounded-full" style={{ background: v.tokens.palavra }} />
            <span className="sr-only">Nome do arquivo</span>
            <input value={arquivo.nome} onChange={(e) => atualizar({ nome: e.target.value })} spellCheck={false} className="w-36 bg-transparent outline-none" />
          </label>
        </div>

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Números de linha */}
          <div aria-hidden className="relative w-11 shrink-0 overflow-hidden text-right" style={{ color: v.numeros }}>
            <div ref={numeros} className={`${METRICA} pr-2`}>
              {Array.from({ length: linhas }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: o número da linha é a própria posição
                <div key={i} style={i + 1 === cursor.linha ? { color: v.numeroAtual } : undefined}>
                  {i + 1}
                </div>
              ))}
            </div>
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <pre ref={realce} aria-hidden className={`pointer-events-none absolute left-0 top-0 ${METRICA}`} style={{ fontFamily: v.fonte }}>
              {tokens.map((t, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a lista é refeita a cada tecla, a posição é a identidade
                <span key={i} style={{ color: v.tokens[t.tipo], fontStyle: t.tipo === 'comentario' ? 'italic' : undefined }}>
                  {t.texto}
                </span>
              ))}
              {/* linha final vazia não colapsa */}
              {'\n'}
            </pre>
            <textarea
              ref={area}
              value={arquivo.conteudo}
              onChange={(e) => atualizar({ conteudo: e.target.value })}
              onKeyDown={teclar}
              onScroll={sincronizar}
              onSelect={lerCursor}
              onKeyUp={lerCursor}
              onClick={lerCursor}
              aria-label={`Código, ${ling.rotulo}`}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              placeholder="Cole ou digite o seu código…"
              className={`absolute inset-0 h-full w-full resize-none overflow-auto bg-transparent text-transparent outline-none selection:bg-[var(--selecao)] placeholder:text-[var(--apagado)] ${METRICA}`}
              style={{ fontFamily: v.fonte, caretColor: v.cursor, ['--apagado' as string]: v.numeros }}
            />
          </div>
        </div>

        {/* Barra de status */}
        <div className="flex shrink-0 items-center justify-end gap-3 px-3 py-1 text-[11px]" style={{ background: v.status, color: v.textoStatus }}>
          <span className="tabular-nums">
            {arquivo.ide === 'vscode' ? `Ln ${cursor.linha}, Col ${cursor.coluna}` : `${cursor.linha}:${cursor.coluna}`}
          </span>
          <span>{ling.rotulo}</span>
          <span>UTF-8</span>
        </div>
      </div>
    </Widget>
  )
}
