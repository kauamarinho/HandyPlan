import { Bot, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { BotaoIcone, Widget } from '../components/Widget'
import { Confirmar, Modal } from '../components/ui/Modal'
import { type AgenteDoUsuario, MAX_AGENTES, useAgentesStore } from '../stores/agentesStore'
import { ICONES_DE_AGENTE } from './agentes.config'

const SEM_AGENTES: AgenteDoUsuario[] = []

/** Círculo do avatar, o mesmo do Contato. Sem ícone (ou com o arquivo ausente) fica o avatar padrão de perfil, recortado em círculo. */
function Avatar({ icone, tamanho }: { icone: string; tamanho: string }) {
  const [falhou, setFalhou] = useState('')
  const imagem = icone && falhou !== icone ? icone : ''
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900/[0.07] text-slate-400 ${tamanho}`}>
      {imagem ? <img src={imagem} alt="" className="size-full object-cover" draggable={false} onError={() => setFalhou(icone)} /> : <UserRound className="size-1/2" strokeWidth={1.5} />}
    </span>
  )
}

/**
 * Agentes: cartões de agentes que o próprio usuário cria. O visual segue o Kanban (mesmo botão de adicionar, mesmo
 * cartão e espaçamento, criação na hora) e cada cartão tem a cara do Contato (avatar redondo, nome e descrição).
 * Clicar no cartão abre a descrição completa; o lápis edita ícone, nome e descrição num lugar só.
 */
export function Agentes({ className = '', widgetId = 'agentes' }: { className?: string; widgetId?: string }) {
  const agentes = useAgentesStore((s) => s.porWidget[widgetId]) ?? SEM_AGENTES
  const [lendo, setLendo] = useState<string | null>(null)
  // Edição: o agente aberto e se ele acabou de ser criado (cancelar um recém-criado o descarta)
  const [editando, setEditando] = useState<{ id: string; novo: boolean } | null>(null)
  const [excluindo, setExcluindo] = useState<string | null>(null)
  const lerAgente = agentes.find((a) => a.id === lendo)
  const editarAgente = agentes.find((a) => a.id === editando?.id)
  const excluirAgente = agentes.find((a) => a.id === excluindo)

  function adicionar() {
    // Nasce vazio e já abre a edição para preencher
    setEditando({ id: useAgentesStore.getState().adicionar(widgetId), novo: true })
  }

  return (
    <Widget
      icone={<Bot />}
      titulo="Agentes"
      subtitulo={agentes.length ? `${agentes.length} ${agentes.length === 1 ? 'agente' : 'agentes'}` : undefined}
      className={className}
      acao={
        <BotaoIcone rotulo="Adicionar agente" onClick={adicionar}>
          <Plus aria-hidden className="size-4" />
        </BotaoIcone>
      }
    >
      {agentes.length === 0 ? (
        <div className="flex min-h-full flex-col items-center justify-center gap-2 py-4 text-center">
          <Bot aria-hidden className="size-9 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">Nenhum agente ainda</p>
          <button type="button" onClick={adicionar} className="btn-secondary h-9 bg-transparent text-sm">
            <Plus aria-hidden className="size-4" /> Adicionar agente
          </button>
        </div>
      ) : (
        <>
          <ul className="grid gap-1.5 @md:grid-cols-2 @3xl:grid-cols-3">
            {agentes.map((a) => (
              <li key={a.id} className="group relative rounded-xl border border-slate-200 bg-[var(--color-white)] shadow-sm">
                <button
                  type="button"
                  onClick={() => setLendo(a.id)}
                  title="Ver a descrição completa"
                  className="flex w-full flex-col items-center gap-2 rounded-xl px-2.5 py-3 text-center transition-colors hover:bg-slate-900/[0.03] focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  <Avatar icone={a.icone} tamanho="size-20" />
                  <span className="flex min-w-0 max-w-full flex-col items-center">
                    <span className="max-w-full truncate font-serif text-lg leading-6 text-slate-900">{a.nome || 'Sem nome'}</span>
                    {a.descricao && <span className="mt-0.5 line-clamp-3 max-w-full text-sm text-slate-500">{a.descricao}</span>}
                  </span>
                </button>
                <div className="absolute right-1 top-1 flex gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                  <BotaoIcone rotulo={`Editar ${a.nome || 'o agente'}`} onClick={() => setEditando({ id: a.id, novo: false })}>
                    <Pencil aria-hidden className="size-3.5" />
                  </BotaoIcone>
                  <BotaoIcone rotulo={`Excluir ${a.nome || 'o agente'}`} onClick={() => setExcluindo(a.id)}>
                    <Trash2 aria-hidden className="size-3.5" />
                  </BotaoIcone>
                </div>
              </li>
            ))}
          </ul>
          {agentes.length < MAX_AGENTES && (
            <button type="button" onClick={adicionar} className="mt-1.5 flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs text-slate-500 hover:bg-slate-900/5 hover:text-slate-900">
              <Plus aria-hidden className="size-3.5" /> Agente
            </button>
          )}
        </>
      )}

      {/* Descrição completa: fecha com o X, com Esc ou clicando fora */}
      <Modal aberto={!!lerAgente} titulo={lerAgente?.nome || 'Sem nome'} sobre="Agente" onFechar={() => setLendo(null)}>
        {lerAgente && (
          <div className="flex gap-4">
            <Avatar icone={lerAgente.icone} tamanho="size-16" />
            <div className="min-w-0 flex-1 space-y-3 text-sm leading-relaxed text-slate-700">
              {lerAgente.descricao.trim() ? lerAgente.descricao.split(/\n\s*\n/).map((p) => <p key={p}>{p}</p>) : <p className="text-slate-400">Sem descrição ainda.</p>}
            </div>
          </div>
        )}
      </Modal>

      {editarAgente && editando && (
        <EditarAgente
          agente={editarAgente}
          novo={editando.novo}
          aoSalvar={(m) => {
            useAgentesStore.getState().editar(widgetId, editarAgente.id, m)
            setEditando(null)
          }}
          aoCancelar={() => {
            if (editando.novo) useAgentesStore.getState().remover(widgetId, editarAgente.id)
            setEditando(null)
          }}
        />
      )}

      <Confirmar
        aberto={!!excluirAgente}
        sobre="Agentes"
        titulo={`Excluir ${excluirAgente?.nome || 'este agente'}?`}
        texto="O agente some do widget. Isso não pode ser desfeito."
        confirmar="Excluir"
        perigo
        onConfirmar={() => excluirAgente && useAgentesStore.getState().remover(widgetId, excluirAgente.id)}
        onFechar={() => setExcluindo(null)}
      />
    </Widget>
  )
}

/** A única janela de edição: ícone (grade de opções), nome e descrição, tudo livre. */
function EditarAgente({ agente, novo, aoSalvar, aoCancelar }: { agente: AgenteDoUsuario; novo: boolean; aoSalvar: (m: Omit<AgenteDoUsuario, 'id'>) => void; aoCancelar: () => void }) {
  const [icone, setIcone] = useState(agente.icone)
  const [nome, setNome] = useState(agente.nome)
  const [descricao, setDescricao] = useState(agente.descricao)

  return (
    <Modal aberto titulo={novo ? 'Novo agente' : 'Editar agente'} sobre="Agentes" onFechar={aoCancelar}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          aoSalvar({ icone, nome: nome.trim(), descricao: descricao.trim() })
        }}
      >
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Ícone</legend>
          <div role="radiogroup" aria-label="Ícone do agente" className="grid grid-cols-5 gap-2">
            <OpcaoDeIcone selecionado={icone === ''} rotulo="Padrão" aoEscolher={() => setIcone('')}>
              <Avatar icone="" tamanho="size-full" />
            </OpcaoDeIcone>
            {ICONES_DE_AGENTE.map((i) => (
              <OpcaoDeIcone key={i.id} selecionado={icone === i.caminho} rotulo={i.rotulo} aoEscolher={() => setIcone(i.caminho)}>
                <Avatar icone={i.caminho} tamanho="size-full" />
              </OpcaoDeIcone>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm font-medium text-slate-700">
          Nome
          <input className="input mt-1.5" value={nome} maxLength={60} placeholder="Nome do agente" onChange={(e) => setNome(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Descrição
          <textarea className="input mt-1.5 min-h-28 resize-y py-2" value={descricao} maxLength={2000} placeholder="O que esse agente faz" onChange={(e) => setDescricao(e.target.value)} />
        </label>
        <div className="flex justify-end gap-2.5">
          <button type="button" className="btn-secondary bg-transparent" onClick={aoCancelar}>
            Cancelar
          </button>
          <button type="submit" className="btn-primary">
            Salvar
          </button>
        </div>
      </form>
    </Modal>
  )
}

function OpcaoDeIcone({ selecionado, rotulo, aoEscolher, children }: { selecionado: boolean; rotulo: string; aoEscolher: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selecionado}
      aria-label={rotulo}
      title={rotulo}
      onClick={aoEscolher}
      className={`aspect-square rounded-full p-0.5 transition ${selecionado ? 'ring-2 ring-brand-500 ring-offset-2' : 'opacity-80 hover:opacity-100'}`}
    >
      {children}
    </button>
  )
}
