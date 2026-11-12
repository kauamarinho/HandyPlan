import { Check, CodeXml, Copy } from 'lucide-react'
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

interface Arquivo {
  nome: string
  linguagem: Linguagem
  conteudo: string
}

const PADRAO: Arquivo = {
  nome: 'Main.java',
  linguagem: 'java',
  conteudo: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Olá, Handy!");\n    }\n}\n',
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

/** Cores do tema Darcula (IntelliJ): o editor é sempre escuro, como numa IDE. */
const CORES: Record<TipoToken, string> = {
  texto: '#bcbec4',
  palavra: '#cf8e6d',
  string: '#6aab73',
  numero: '#2aacb8',
  comentario: '#7a7e85',
  anotacao: '#b3ae60',
  funcao: '#56a8f5',
  tipo: '#bcbec4',
}

const ESPACOS = '    '
const FONTE = "'JetBrains Mono', ui-monospace, 'Cascadia Code', Consolas, monospace"
// Texto e realce precisam ter exatamente a mesma métrica para o cursor cair no lugar certo
const METRICA = 'm-0 whitespace-pre p-3 text-[13px] leading-5 [tab-size:4]'

/** Uma área de código no estilo de uma IDE: números de linha, realce de sintaxe e salvamento automático. */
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
    const antes = a.value.slice(0, a.selectionStart)
    const quebras = antes.split('\n')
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

  return (
    <Widget
      icone={<CodeXml />}
      titulo="Código"
      subtitulo={`${linhas} ${linhas === 1 ? 'linha' : 'linhas'} · salvo automaticamente`}
      className={className}
      preencher
      acao={
        <div className="flex items-center gap-1">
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
          <button type="button" onClick={copiar} aria-label="Copiar o código" title="Copiar o código" className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
            {copiado ? <Check aria-hidden className="size-4 text-emerald-600" /> : <Copy aria-hidden className="size-4" />}
          </button>
        </div>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-black/40 bg-[#1e1f22] text-[#bcbec4]" style={{ fontFamily: FONTE }}>
        {/* Aba do arquivo, como numa IDE */}
        <div className="flex shrink-0 items-center border-b border-black/40 bg-[#2b2d30]">
          <label className="flex items-center gap-2 border-b-2 border-[#3574f0] px-3 py-1.5 text-xs">
            <span aria-hidden className="size-2 rounded-full bg-[#cf8e6d]" />
            <span className="sr-only">Nome do arquivo</span>
            <input
              value={arquivo.nome}
              onChange={(e) => atualizar({ nome: e.target.value })}
              spellCheck={false}
              className="w-36 bg-transparent text-[#dfe1e5] outline-none"
            />
          </label>
        </div>

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Números de linha */}
          <div aria-hidden className="relative w-11 shrink-0 overflow-hidden border-r border-black/30 text-right text-[#4b5059]">
            <div ref={numeros} className={`${METRICA} pr-2`}>
              {Array.from({ length: linhas }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: o número da linha é a própria posição
                <div key={i} className={i + 1 === cursor.linha ? 'text-[#a1a3ab]' : ''}>
                  {i + 1}
                </div>
              ))}
            </div>
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <pre ref={realce} aria-hidden className={`pointer-events-none absolute left-0 top-0 ${METRICA}`} style={{ fontFamily: FONTE }}>
              {tokens.map((t, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a lista é refeita a cada tecla, a posição é a identidade
                <span key={i} style={{ color: CORES[t.tipo], fontStyle: t.tipo === 'comentario' ? 'italic' : undefined }}>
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
              className={`absolute inset-0 h-full w-full resize-none overflow-auto bg-transparent text-transparent caret-[#dfe1e5] outline-none selection:bg-[#214283] placeholder:text-[#5a5d63] ${METRICA}`}
              style={{ fontFamily: FONTE }}
            />
          </div>
        </div>

        {/* Barra de status */}
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-black/40 bg-[#2b2d30] px-3 py-1 text-[11px] text-[#868a91]">
          <span className="tabular-nums">
            {cursor.linha}:{cursor.coluna}
          </span>
          <span>{ling.rotulo}</span>
          <span>UTF-8</span>
        </div>
      </div>
    </Widget>
  )
}
