import * as Popover from '@radix-ui/react-popover'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BringToFront,
  Circle,
  Copy,
  Diamond,
  Download,
  Eraser,
  EllipsisVertical,
  Group,
  Hand,
  Image as ImagemIcone,
  Lock,
  LockOpen,
  Minus,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Redo2,
  SendToBack,
  Square,
  Trash2,
  Type,
  Ungroup,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Confirmar } from '../../ui/Modal'
import { agrupar, type Alinhamento, desagrupar, duplicar, type Elemento, type EstiloTraco, type Bordas, type Estilo, type Fonte, medirTexto, paraFrente, paraTras } from '../../../lib/desenho'
import { type Ferramenta, podeDesfazer, podeRefazer, useDesenhoStore, useDesenhoUi } from '../../../stores/desenhoStore'
import { acoesDoDesenho } from './CamadaDeDesenho'

const FERRAMENTAS: { id: Ferramenta | 'imagem'; rotulo: string; Icone: LucideIcon }[] = [
  { id: 'mao', rotulo: 'Mover a tela', Icone: Hand },
  { id: 'selecao', rotulo: 'Seleção', Icone: MousePointer2 },
  { id: 'retangulo', rotulo: 'Retângulo', Icone: Square },
  { id: 'losango', rotulo: 'Losango', Icone: Diamond },
  { id: 'elipse', rotulo: 'Elipse', Icone: Circle },
  { id: 'seta', rotulo: 'Seta', Icone: MoveUpRight },
  { id: 'linha', rotulo: 'Linha', Icone: Minus },
  { id: 'lapis', rotulo: 'Desenho livre', Icone: Pencil },
  { id: 'texto', rotulo: 'Texto', Icone: Type },
  { id: 'imagem', rotulo: 'Imagem', Icone: ImagemIcone },
  { id: 'borracha', rotulo: 'Borracha', Icone: Eraser },
]

const CORES_FUNDO = ['transparent', '#ffc9c9', '#b2f2bb', '#a5d8ff', '#ffec99', '#eebefa']
const LARGURAS = [1, 2, 4]
const TAMANHOS: [string, number][] = [['P', 16], ['M', 20], ['G', 28], ['XG', 40]]

// Cápsulas com a mesma altura dos controles do topo (--altura-controle); os botões preenchem o miolo e ficam quadrados
const capsula = 'h-[var(--altura-controle)] p-0.5'
const botao = 'flex aspect-square h-full shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-900/[0.07] hover:text-slate-900 disabled:pointer-events-none disabled:opacity-35'
const cartao = 'rounded-2xl border border-slate-200 bg-[var(--color-white)] shadow-[var(--shell-sombra)]'

/**
 * Barra de ferramentas do desenho no Modo livre: cápsula flutuante no topo, painel de propriedades à esquerda e
 * desfazer/refazer embaixo. Tudo por clique e arraste (não há atalhos de teclado).
 */
export function BarraDeDesenho({ guiaId }: { guiaId: string }) {
  const { ferramenta, travada, selecao, estilo, definir } = useDesenhoUi()
  const lista = useDesenhoStore((s) => s.porGuia[guiaId]) ?? []
  const arquivo = useRef<HTMLInputElement>(null)
  const [limpando, setLimpando] = useState(false)
  const [maisAberto, setMaisAberto] = useState(false)
  // Em telas largas a barra vai para o espaço vazio do cabeçalho (mesma linha dos botões), em vez de flutuar sobre o painel
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const mq = matchMedia('(min-width: 1500px)')
    const atualizar = () => setSlot(mq.matches ? document.getElementById('barra-desenho-slot') : null)
    atualizar()
    mq.addEventListener('change', atualizar)
    return () => mq.removeEventListener('change', atualizar)
  }, [])
  const alvos = lista.filter((e) => selecao.includes(e.id))
  const ids = new Set(selecao)
  const store = useDesenhoStore.getState()

  const escolher = (id: Ferramenta | 'imagem') => {
    if (id === 'imagem') {
      arquivo.current?.click()
      return
    }
    // Clicar de novo na ferramenta que já está ativa a desmarca (volta para a seleção) e o painel some
    if (id === ferramenta && id !== 'selecao') {
      definir({ ferramenta: 'selecao', selecao: [] })
      return
    }
    definir({ ferramenta: id, ...(id === 'selecao' ? {} : { selecao: [] }) })
  }

  const ferramentaDeFormaAtiva = ['retangulo', 'losango', 'elipse', 'seta', 'linha', 'lapis', 'texto'].includes(ferramenta)
  const painelAberto = alvos.length > 0 || ferramentaDeFormaAtiva
  const base: Estilo = alvos[0] ?? estilo
  const tipos = new Set(alvos.map((e) => e.tipo))
  if (alvos.length === 0 && ferramentaDeFormaAtiva) tipos.add(ferramenta as Elemento['tipo'])
  const so = (...t: Elemento['tipo'][]) => [...tipos].some((x) => t.includes(x))

  /** Aplica o estilo ao que está selecionado e ao que for desenhado em seguida. */
  function aplicar(m: Partial<Estilo>) {
    definir({ estilo: { ...estilo, ...m } })
    if (alvos.length === 0) return
    store.confirmar(
      guiaId,
      lista.map((e) => {
        if (!ids.has(e.id)) return e
        const novo = { ...e, ...m }
        return e.tipo === 'texto' ? { ...novo, ...medirTexto(novo.texto ?? '', novo.tamanhoFonte) } : novo
      }),
    )
  }

  const acao = (fn: (l: Elemento[]) => Elemento[], depois?: () => void) => () => {
    store.confirmar(guiaId, fn(lista))
    depois?.()
  }

  const pilhaDesfazer = podeDesfazer(guiaId)
  const pilhaRefazer = podeRefazer(guiaId)
  const agrupado = alvos.some((e) => e.grupo)

  const barra = (
      <div role="toolbar" aria-label="Ferramentas de desenho" className={`${cartao} pointer-events-auto z-30 flex items-center gap-0.5 overflow-x-auto ${capsula} [scrollbar-width:none] ${slot ? 'max-w-full' : 'absolute left-1/2 top-3 max-w-[calc(100%-1.5rem)] -translate-x-1/2'}`}>
        <button type="button" aria-pressed={travada} aria-label={travada ? 'Ferramenta travada: clique para destravar' : 'Travar a ferramenta'} title={travada ? 'Ferramenta travada' : 'Travar a ferramenta'} onClick={() => definir({ travada: !travada })} className={`${botao} ${travada ? 'bg-brand-500/15 text-brand-600' : ''}`}>
          {travada ? <Lock aria-hidden className="size-[18px]" strokeWidth={1.5} /> : <LockOpen aria-hidden className="size-[18px]" strokeWidth={1.5} />}
        </button>
        <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-slate-200" />
        {FERRAMENTAS.map(({ id, rotulo, Icone }) => (
          <button key={id} type="button" aria-pressed={id === 'imagem' ? undefined : ferramenta === id} aria-label={rotulo} title={rotulo} onClick={() => escolher(id)} className={`${botao} ${ferramenta === id ? 'bg-brand-500/15 text-brand-600' : ''}`}>
            <Icone aria-hidden className="size-[18px]" strokeWidth={1.5} />
          </button>
        ))}
        <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-slate-200" />
        <Popover.Root open={maisAberto} onOpenChange={setMaisAberto}>
          <Popover.Trigger asChild>
            <button type="button" aria-label="Mais opções" title="Mais opções" className={botao}>
              <EllipsisVertical aria-hidden className="size-[18px]" strokeWidth={1.5} />
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="end" sideOffset={8} className={`${cartao} surgir z-50 w-56 p-1.5`}>
              <button
                type="button"
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 hover:bg-slate-900/[0.06]"
                onClick={() => {
                  setMaisAberto(false)
                  void acoesDoDesenho.exportarPng()
                }}
              >
                <Download aria-hidden className="size-4" strokeWidth={1.5} /> Exportar como imagem
              </button>
              <button
                type="button"
                disabled={lista.length === 0}
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-red-600 hover:bg-red-500/10 disabled:opacity-40"
                onClick={() => {
                  setMaisAberto(false)
                  setLimpando(true)
                }}
              >
                <Trash2 aria-hidden className="size-4" strokeWidth={1.5} /> Limpar a área de desenho
              </button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <input
          ref={arquivo}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void acoesDoDesenho.adicionarImagem(f)
            e.target.value = ''
          }}
        />
      </div>
  )

  return (
    <>
      {/* Barra de ferramentas */}
      {slot ? createPortal(barra, slot) : barra}

      {/* Propriedades do que está selecionado (ou do que vai ser desenhado) */}
      {painelAberto && (
        <div role="group" aria-label="Propriedades" className={`${cartao} pointer-events-auto absolute left-3 top-1/2 z-30 max-h-[calc(100%-8rem)] -translate-y-1/2 w-56 space-y-3.5 overflow-y-auto p-3`}>
          {so('retangulo', 'losango', 'elipse') && (
            <Secao titulo="Preenchimento">
              <Cores valor={base.preenchimento} cores={CORES_FUNDO} aoEscolher={(preenchimento) => aplicar({ preenchimento })} rotulo="Cor do preenchimento" />
            </Secao>
          )}
          {so('retangulo', 'losango', 'elipse', 'seta', 'linha', 'lapis') && (
            <>
              <Secao titulo="Espessura do traço">
                <Opcoes valor={base.largura} aoEscolher={(largura) => aplicar({ largura })} opcoes={LARGURAS.map((l) => ({ valor: l, rotulo: `${l} px`, conteudo: <span className="block w-5 rounded-full bg-current" style={{ height: l + 1 }} /> }))} />
              </Secao>
              <Secao titulo="Estilo do traço">
                <Opcoes
                  valor={base.estiloTraco}
                  aoEscolher={(estiloTraco: EstiloTraco) => aplicar({ estiloTraco })}
                  opcoes={[
                    { valor: 'solido', rotulo: 'Contínuo', conteudo: <span className="block w-5 border-t-2 border-current" /> },
                    { valor: 'tracejado', rotulo: 'Tracejado', conteudo: <span className="block w-5 border-t-2 border-dashed border-current" /> },
                    { valor: 'pontilhado', rotulo: 'Pontilhado', conteudo: <span className="block w-5 border-t-2 border-dotted border-current" /> },
                  ]}
                />
              </Secao>
            </>
          )}
          {so('retangulo') && (
            <Secao titulo="Bordas">
              <Opcoes
                valor={base.bordas}
                aoEscolher={(bordas: Bordas) => aplicar({ bordas })}
                opcoes={[
                  { valor: 'agudas', rotulo: 'Bordas retas', conteudo: <span className="block size-4 border-2 border-current" /> },
                  { valor: 'arredondadas', rotulo: 'Bordas arredondadas', conteudo: <span className="block size-4 rounded-md border-2 border-current" /> },
                ]}
              />
            </Secao>
          )}
          {so('texto') && (
            <>
              <Secao titulo="Fonte">
                <Opcoes
                  valor={base.fonte}
                  aoEscolher={(fonte: Fonte) => aplicar({ fonte })}
                  opcoes={[
                    { valor: 'normal', rotulo: 'Normal', conteudo: <span className="text-sm font-medium">Aa</span> },
                    { valor: 'codigo', rotulo: 'Código', conteudo: <span className="font-mono text-sm">{'</>'}</span> },
                    { valor: 'manuscrita', rotulo: 'Manuscrita', conteudo: <span className="text-sm italic" style={{ fontFamily: '"Segoe Print","Bradley Hand",cursive' }}>Aa</span> },
                  ]}
                />
              </Secao>
              <Secao titulo="Tamanho do texto">
                <Opcoes valor={base.tamanhoFonte} aoEscolher={(tamanhoFonte) => aplicar({ tamanhoFonte })} opcoes={TAMANHOS.map(([r, v]) => ({ valor: v, rotulo: `Tamanho ${r}`, conteudo: <span className="text-xs font-semibold">{r}</span> }))} />
              </Secao>
              <Secao titulo="Alinhamento">
                <Opcoes
                  valor={base.alinhamento}
                  aoEscolher={(alinhamento: Alinhamento) => aplicar({ alinhamento })}
                  opcoes={[
                    { valor: 'left', rotulo: 'À esquerda', conteudo: <AlignLeft aria-hidden className="size-4" strokeWidth={1.5} /> },
                    { valor: 'center', rotulo: 'Centralizado', conteudo: <AlignCenter aria-hidden className="size-4" strokeWidth={1.5} /> },
                    { valor: 'right', rotulo: 'À direita', conteudo: <AlignRight aria-hidden className="size-4" strokeWidth={1.5} /> },
                  ]}
                />
              </Secao>
            </>
          )}
          <Secao titulo={`Opacidade: ${base.opacidade}%`}>
            <input type="range" min={10} max={100} step={10} value={base.opacidade} aria-label="Opacidade" onChange={(e) => aplicar({ opacidade: Number(e.target.value) })} className="w-full accent-[var(--color-brand-500)]" />
          </Secao>

          {alvos.length > 0 && (
            <Secao titulo="Ações">
              <div className="flex flex-wrap gap-1">
                <Acao rotulo="Duplicar" Icone={Copy} aoClicar={() => {
                  const { todos, novos } = duplicar(lista, ids)
                  store.confirmar(guiaId, todos)
                  definir({ selecao: novos.map((n) => n.id) })
                }} />
                <Acao rotulo="Excluir" Icone={Trash2} aoClicar={acao((l) => l.filter((e) => !ids.has(e.id)), () => definir({ selecao: [] }))} />
                {alvos.length > 1 && !agrupado && <Acao rotulo="Agrupar" Icone={Group} aoClicar={acao((l) => agrupar(l, ids))} />}
                {agrupado && <Acao rotulo="Desagrupar" Icone={Ungroup} aoClicar={acao((l) => desagrupar(l, ids))} />}
                <Acao rotulo="Trazer para a frente" Icone={BringToFront} aoClicar={acao((l) => paraFrente(l, ids))} />
                <Acao rotulo="Enviar para trás" Icone={SendToBack} aoClicar={acao((l) => paraTras(l, ids))} />
              </div>
            </Secao>
          )}
        </div>
      )}

      {/* Desfazer e refazer */}
      <div className={`${cartao} pointer-events-auto absolute bottom-3 left-3 z-30 flex items-center ${capsula}`}>
        <button type="button" aria-label="Desfazer" title="Desfazer" disabled={!pilhaDesfazer} onClick={() => { store.desfazer(guiaId); definir({ selecao: [] }) }} className={botao}>
          <Undo2 aria-hidden className="size-[18px]" strokeWidth={1.5} />
        </button>
        <button type="button" aria-label="Refazer" title="Refazer" disabled={!pilhaRefazer} onClick={() => { store.refazer(guiaId); definir({ selecao: [] }) }} className={botao}>
          <Redo2 aria-hidden className="size-[18px]" strokeWidth={1.5} />
        </button>
      </div>

      <Confirmar
        aberto={limpando}
        sobre="Modo livre"
        titulo="Limpar a área de desenho?"
        texto="Apaga todas as formas, setas, textos e imagens desenhados nesta área. Os widgets não são afetados. Dá para desfazer logo depois."
        confirmar="Limpar"
        perigo
        onConfirmar={() => {
          store.limpar(guiaId)
          definir({ selecao: [] })
        }}
        onFechar={() => setLimpando(false)}
      />
    </>
  )
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-slate-500">{titulo}</p>
      {children}
    </div>
  )
}

function Cores({ valor, cores, aoEscolher, rotulo }: { valor: string; cores: string[]; aoEscolher: (c: string) => void; rotulo: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="flex flex-wrap gap-1.5">
      {cores.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={valor === c}
          aria-label={c === 'transparent' ? 'Sem preenchimento' : c}
          title={c === 'transparent' ? 'Sem preenchimento' : c}
          onClick={() => aoEscolher(c)}
          className={`size-7 rounded-lg border border-slate-300 ${valor === c ? 'ring-2 ring-brand-500 ring-offset-1' : ''}`}
          style={c === 'transparent' ? { background: 'repeating-conic-gradient(#cbd5e1 0 25%, transparent 0 50%) 0 0 / 8px 8px' } : { backgroundColor: c }}
        />
      ))}
    </div>
  )
}

function Opcoes<T extends string | number>({ valor, opcoes, aoEscolher }: { valor: T; opcoes: { valor: T; rotulo: string; conteudo: React.ReactNode }[]; aoEscolher: (v: T) => void }) {
  return (
    <div role="radiogroup" className="flex gap-1">
      {opcoes.map((o) => (
        <button
          key={String(o.valor)}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          aria-label={o.rotulo}
          title={o.rotulo}
          onClick={() => aoEscolher(o.valor)}
          className={`flex h-8 min-w-8 flex-1 items-center justify-center rounded-lg border px-1.5 text-slate-700 transition-colors ${valor === o.valor ? 'border-brand-500/50 bg-brand-500/15 text-brand-600' : 'border-slate-200 hover:bg-slate-900/[0.05]'}`}
        >
          {o.conteudo}
        </button>
      ))}
    </div>
  )
}

function Acao({ rotulo, Icone, aoClicar }: { rotulo: string; Icone: LucideIcon; aoClicar: () => void }) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} onClick={aoClicar} className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-900/[0.06]">
      <Icone aria-hidden className="size-4" strokeWidth={1.5} />
    </button>
  )
}
