import { Check, Copy } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useIdioma } from '../../lib/i18n'
import { useRevelarAoRolar } from '../../lib/useRevelarAoRolar'

/** Data por extenso no idioma escolhido, a partir de AAAA-MM-DD. */
export function useData(): (iso: string) => string {
  const idioma = useIdioma()
  const formato = new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return (iso) => formato.format(new Date(`${iso}T00:00:00Z`))
}

interface PaginaProps {
  /** Linha pequena acima do título (a seção a que a página pertence) */
  sobre?: string
  titulo: string
  resumo: string
  numeros?: { valor: string | number; rotulo: string }[]
  /** Botões logo abaixo do resumo */
  acoes?: ReactNode
  /** Seções da página: viram a barra de atalhos fixa sob o cabeçalho */
  secoes?: { id: string; rotulo: string }[]
  largura?: 'media' | 'larga'
  children: ReactNode
}

/** Página de leitura: cabeçalho (título serifado, resumo e números), atalhos das seções e o conteúdo numa coluna central. */
export function Pagina({ sobre = 'Handy', titulo, resumo, numeros = [], acoes, secoes, largura = 'media', children }: PaginaProps) {
  const [atual, setAtual] = useState(secoes?.[0]?.id)
  const raiz = useRef<HTMLDivElement>(null)
  useRevelarAoRolar(raiz)
  return (
    <div ref={raiz} className={`pagina mx-auto pb-24 pt-6 ${largura === 'larga' ? 'max-w-[1080px]' : 'max-w-[860px]'}`}>
      <header className={`flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pb-8 ${secoes ? '' : 'border-b border-slate-200'}`}>
        <div className="min-w-0 max-w-[52ch]">
          <p className="text-[13px] font-medium text-slate-500">{sobre}</p>
          <h1 className="mt-1.5 font-serif text-[2.5rem] leading-[2.75rem] text-slate-900 md:text-5xl md:leading-[3.25rem]">{titulo}</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">{resumo}</p>
          {acoes && <div className="mt-6 flex flex-wrap gap-3">{acoes}</div>}
        </div>
        {numeros.length > 0 && (
          <dl className="flex divide-x divide-slate-200">
            {numeros.map((n) => (
              <div key={n.rotulo} className="flex flex-col-reverse px-5 first:pl-0 last:pr-0">
                <dt className={`whitespace-nowrap text-slate-500 ${numeros.length === 1 ? 'mt-1 text-sm' : 'text-xs'}`}>{n.rotulo}</dt>
                <dd className={`whitespace-nowrap font-serif tabular-nums text-slate-900 ${numeros.length === 1 ? 'text-[4.5rem] leading-[4.5rem]' : 'text-[1.625rem] leading-8'}`}>{n.valor}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>

      {secoes && (
        <nav aria-label={titulo} className="sticky top-0 z-20 -mx-3 flex gap-1 overflow-x-auto border-b border-slate-200 bg-[var(--shell-canvas)] px-3 py-2 [scrollbar-width:none]">
          {secoes.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={atual === s.id ? 'true' : undefined}
              onClick={() => {
                setAtual(s.id)
                document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className={`relative h-9 shrink-0 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors hover:bg-slate-900/5 hover:text-slate-900 ${
                atual === s.id ? 'text-slate-900 after:absolute after:inset-x-3 after:-bottom-[9px] after:h-0.5 after:rounded-full after:bg-brand-600' : 'text-slate-500'
              }`}
            >
              {s.rotulo}
            </button>
          ))}
        </nav>
      )}
      {children}
    </div>
  )
}

export function Secao({ id, titulo, resumo, children }: { id?: string; titulo: string; resumo?: string; children: ReactNode }) {
  return (
    <section id={id} data-secao className="scroll-mt-16 pt-16">
      <h2 className="font-serif text-[2rem] leading-[2.375rem] text-slate-900">{titulo}</h2>
      {resumo && <p className="mt-2 max-w-[62ch] text-slate-600">{resumo}</p>}
      <div data-conteudo className="mt-7">{children}</div>
    </section>
  )
}

/** Superfície das páginas: cartão de canto 20 px, sem sombra. */
export const CARTAO = 'rounded-[20px] border border-slate-200 bg-white'

/** Bloco de texto para copiar (um pedido pronto para o Handy, um valor de cor…): o botão copia só o conteúdo. */
/**
 * Bloco com botão de copiar. "codigo" (padrão) usa fonte mono, para valores como cores;
 * "pedido" usa a fonte do app, como uma fala para o Handy.
 */
export function BlocoCopiar({ texto, className = '', estilo = 'codigo' }: { texto: string; className?: string; estilo?: 'codigo' | 'pedido' }) {
  const [copiado, setCopiado] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1600)
    } catch {
      // sem permissão de área de transferência: o texto continua selecionável
    }
  }
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border border-slate-200 py-3 pl-4 pr-2.5 ${estilo === 'pedido' ? 'bg-[var(--color-white)]' : 'bg-slate-900/[0.04]'} ${className}`}
    >
      {estilo === 'pedido' ? (
        <p className="min-w-0 flex-1 break-words pt-0.5 text-[15px] leading-6 text-slate-800">“{texto}”</p>
      ) : (
        <code className="min-w-0 flex-1 whitespace-pre-wrap break-words pt-0.5 font-mono text-[13px] leading-6 text-slate-800">{texto}</code>
      )}
      <button
        type="button"
        onClick={copiar}
        aria-label={copiado ? 'Copiado' : 'Copiar'}
        title={copiado ? 'Copiado' : 'Copiar'}
        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/[0.07] hover:text-slate-900"
      >
        {copiado ? <Check aria-hidden className="size-4 text-emerald-600" /> : <Copy aria-hidden className="size-4" />}
      </button>
    </div>
  )
}
