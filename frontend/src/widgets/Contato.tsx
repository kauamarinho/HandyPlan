import { Camera, Check, ChevronDown, Contact, List, Pencil, Phone, Plus, Trash2, UserRound } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import { toast } from 'sonner'
import { BotaoIcone, Widget } from '../components/Widget'
import { CONTATO_VAZIO, type Contato as DadosContato, type ModoContato, useContatosStore } from '../stores/contatosStore'
import { comprimirImagem } from '../stores/imagensStore'

// ---------- peças comuns ----------

/** Foto redonda que, clicada, troca a imagem (reduzida antes de guardar). */
function Foto({ foto, tamanho, aoTrocar }: { foto: string; tamanho: string; aoTrocar: (dataUrl: string) => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  async function trocar(arquivo?: File) {
    if (!arquivo) return
    if (!arquivo.type.startsWith('image/')) {
      toast.error('Escolha um arquivo de imagem.')
      return
    }
    try {
      aoTrocar(await comprimirImagem(arquivo, 320))
    } catch {
      toast.error('Não consegui abrir essa imagem.')
    }
  }
  return (
    <>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          trocar(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        aria-label="Escolher a foto"
        title="Escolher a foto"
        className={`group/foto relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900/[0.07] text-slate-400 transition hover:bg-slate-900/10 ${tamanho}`}
      >
        {foto ? <img src={foto} alt="" className="size-full object-cover" draggable={false} /> : <UserRound aria-hidden className="size-1/2" strokeWidth={1.5} />}
        <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition group-hover/foto:opacity-100">
          <Camera className="size-1/3 max-h-5 max-w-5" />
        </span>
      </button>
    </>
  )
}

function Campos({ c, mudar }: { c: DadosContato; mudar: (m: Partial<DadosContato>) => void }) {
  return (
    <div className="w-full space-y-2">
      <input aria-label="Nome" className="input" placeholder="Nome" maxLength={60} value={c.nome} onChange={(e) => mudar({ nome: e.target.value })} />
      <input aria-label="Apelido" className="input" placeholder="Apelido" maxLength={30} value={c.apelido} onChange={(e) => mudar({ apelido: e.target.value })} />
      <input
        aria-label="Telefone"
        className="input"
        type="tel"
        inputMode="tel"
        placeholder="Telefone"
        maxLength={24}
        value={c.telefone}
        onChange={(e) => mudar({ telefone: e.target.value.replace(/[^\d+()\s-]/g, '') })}
      />
    </div>
  )
}

function Telefone({ numero }: { numero: string }) {
  return (
    <a
      href={`tel:${numero.replace(/[^\d+]/g, '')}`}
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-sm font-medium tabular-nums text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
    >
      <Phone aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">{numero}</span>
    </a>
  )
}

/** Seta minimalista que abre e fecha os detalhes. */
export function Seta({ aberto, nome, aoAlternar, detalhe = 'apelido e telefone' }: { aberto: boolean; nome: string; aoAlternar: () => void; detalhe?: string }) {
  return (
    <button
      type="button"
      onClick={aoAlternar}
      aria-expanded={aberto}
      aria-label={aberto ? `Recolher ${nome}` : `Ver ${detalhe} de ${nome}`}
      title={aberto ? 'Recolher' : `Ver ${detalhe}`}
      className="flex size-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-900/[0.06] hover:text-slate-900"
    >
      <ChevronDown aria-hidden className={`size-4 transition-transform duration-200 ${aberto ? 'rotate-180' : ''}`} />
    </button>
  )
}

// ---------- Contato: uma pessoa ou uma lista ----------

type PropsWidget = { className?: string; widgetId?: string; opcoes?: Record<string, string> }

/**
 * O widget de contato: mostra uma pessoa (cartão em pé) ou uma lista de pessoas. O ícone no topo troca entre os
 * dois, e a escolha fica salva no próprio widget (as pessoas de cada forma ficam guardadas separadas).
 */
export function Contato({ className = '', widgetId = 'contato', opcoes }: PropsWidget) {
  const salvo = useContatosStore((s) => s.modos[widgetId])
  const modo: ModoContato = salvo ?? (opcoes?.modo === 'lista' ? 'lista' : 'um')
  const trocar = (
    <BotaoIcone
      rotulo={modo === 'um' ? 'Mostrar como lista de contatos' : 'Mostrar um contato só'}
      onClick={() => useContatosStore.getState().definirModo(widgetId, modo === 'um' ? 'lista' : 'um')}
    >
      {modo === 'um' ? <List aria-hidden className="size-4" /> : <UserRound aria-hidden className="size-4" />}
    </BotaoIcone>
  )
  return modo === 'lista' ? <ListaContatos className={className} widgetId={widgetId} trocar={trocar} /> : <ContatoUnico className={className} widgetId={widgetId} trocar={trocar} />
}

/**
 * Cartão de contato, em pé: foto, nome, apelido e telefone. Recolhido, fica só a foto e o nome;
 * a seta abre o resto.
 */
function ContatoUnico({ className = '', widgetId, trocar }: { className?: string; widgetId: string; trocar: ReactNode }) {
  const contato = useContatosStore((s) => s.porWidget[widgetId]) ?? CONTATO_VAZIO
  const vazio = !contato.nome && !contato.telefone && !contato.apelido && !contato.foto
  const [editando, setEditando] = useState(false)
  const mudar = (parte: Partial<DadosContato>) => useContatosStore.getState().definir(widgetId, { ...contato, ...parte })
  const emEdicao = editando || vazio
  const recolhido = !!contato.recolhido && !emEdicao

  return (
    <Widget
      icone={<UserRound />}
      titulo="Contato"
      className={className}
      acao={
        <div className="flex items-center gap-1">
          {trocar}
          {!vazio && (
            <BotaoIcone rotulo={editando ? 'Concluir' : 'Editar contato'} onClick={() => setEditando((e) => !e)}>
              {editando ? <Check aria-hidden className="size-4" /> : <Pencil aria-hidden className="size-4" />}
            </BotaoIcone>
          )}
        </div>
      }
    >
      <div className={`flex min-h-full flex-col items-center justify-center text-center ${recolhido ? 'gap-2' : 'gap-3'} py-1`}>
        <Foto foto={contato.foto} tamanho={recolhido ? 'size-14' : 'size-24'} aoTrocar={(foto) => mudar({ foto })} />
        {emEdicao ? (
          <Campos c={contato} mudar={mudar} />
        ) : (
          <div className="flex min-w-0 max-w-full flex-col items-center">
            <p className="max-w-full truncate font-serif text-xl leading-7 text-slate-900">{contato.nome || 'Sem nome'}</p>
            {!recolhido && (
              <div className="surgir flex min-w-0 max-w-full flex-col items-center gap-2">
                {contato.apelido && <p className="max-w-full truncate text-sm text-slate-500">“{contato.apelido}”</p>}
                {contato.telefone && <Telefone numero={contato.telefone} />}
              </div>
            )}
            {(contato.apelido || contato.telefone) && <Seta aberto={!recolhido} nome={contato.nome || 'o contato'} aoAlternar={() => mudar({ recolhido: !recolhido })} />}
          </div>
        )}
      </div>
    </Widget>
  )
}

// ---------- Lista de contatos ----------

/**
 * Várias pessoas, uma por linha: foto e nome, e no fim de cada linha uma seta que abre o apelido e o telefone.
 * Cada linha se edita e se remove sozinha.
 */
function ListaContatos({ className = '', widgetId, trocar }: { className?: string; widgetId: string; trocar: ReactNode }) {
  const lista = useContatosStore((s) => s.listas[widgetId]) ?? []
  const [aberto, setAberto] = useState<string | null>(null)
  const [editando, setEditando] = useState<string | null>(null)

  function adicionar() {
    const id = useContatosStore.getState().adicionarNaLista(widgetId)
    setAberto(id)
    setEditando(id)
  }

  return (
    <Widget
      icone={<Contact />}
      titulo="Contatos"
      subtitulo={lista.length ? `${lista.length} ${lista.length === 1 ? 'pessoa' : 'pessoas'}` : undefined}
      className={className}
      acao={
        <div className="flex items-center gap-1">
          {trocar}
          <BotaoIcone rotulo="Adicionar contato" onClick={adicionar}>
            <Plus aria-hidden className="size-4" />
          </BotaoIcone>
        </div>
      }
    >
      {lista.length === 0 ? (
        <div className="flex min-h-full flex-col items-center justify-center gap-2 py-4 text-center">
          <Contact aria-hidden className="size-9 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">Nenhum contato ainda</p>
          <button type="button" onClick={adicionar} className="btn-secondary h-9 bg-transparent text-sm">
            <Plus aria-hidden className="size-4" /> Adicionar contato
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {lista.map((c) => {
            const estaAberto = aberto === c.id
            const estaEditando = editando === c.id
            const mudar = (m: Partial<DadosContato>) => useContatosStore.getState().atualizarNaLista(widgetId, c.id, m)
            const nome = c.nome || 'Sem nome'
            return (
              <li key={c.id} className="py-2">
                <div className="flex items-center gap-3">
                  <Foto foto={c.foto} tamanho="size-9" aoTrocar={(foto) => mudar({ foto })} />
                  <button type="button" onClick={() => setAberto(estaAberto ? null : c.id)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-medium text-slate-900">{nome}</span>
                  </button>
                  <Seta aberto={estaAberto} nome={nome} aoAlternar={() => setAberto(estaAberto ? null : c.id)} />
                </div>
                {estaAberto && (
                  <div className="surgir mt-2 space-y-2 pl-12">
                    {estaEditando ? (
                      <Campos c={c} mudar={mudar} />
                    ) : (
                      <>
                        {c.apelido ? <p className="truncate text-sm text-slate-500">“{c.apelido}”</p> : <p className="text-sm text-slate-400">Sem apelido</p>}
                        {c.telefone ? <Telefone numero={c.telefone} /> : <p className="text-sm text-slate-400">Sem telefone</p>}
                      </>
                    )}
                    <div className="flex gap-1">
                      <BotaoIcone rotulo={estaEditando ? 'Concluir' : `Editar ${nome}`} onClick={() => setEditando(estaEditando ? null : c.id)}>
                        {estaEditando ? <Check aria-hidden className="size-4" /> : <Pencil aria-hidden className="size-4" />}
                      </BotaoIcone>
                      <BotaoIcone
                        rotulo={`Remover ${nome}`}
                        onClick={() => {
                          useContatosStore.getState().removerDaLista(widgetId, c.id)
                          toast.success(`${nome} removido da lista`)
                        }}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </BotaoIcone>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Widget>
  )
}
