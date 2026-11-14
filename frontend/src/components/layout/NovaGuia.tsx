import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { useT } from '../../lib/i18n'
import { irPara } from '../../lib/rota'
import { MODELOS, MODELOS_VISIVEIS, useGuiasStore, type ModeloId } from '../../stores/guiasStore'
import { CATEGORIAS, type CategoriaWidget } from '../../widgets/registro'

/** Grupo de cada modelo no "Nova guia": os mesmos grupos do "Adicionar widget", mais "Para começar". */
export const GRUPO_DO_MODELO: Record<ModeloId, string> = {
  branco: 'comecar',
  catalogo: 'comecar',
  inicio: 'agenda',
  planejamento: 'agenda',
  meuDia: 'agenda',
  listas: 'tarefas',
  graficos: 'analise',
  texto: 'conteudo',
  imagem: 'conteudo',
  contatos: 'conteudo',
  anotacoes: 'conteudo',
  codigo: 'programacao',
  financas: 'financas',
  handy: 'ia',
}
export const GRUPOS_DE_MODELOS = [{ id: 'comecar', nome: 'Para começar' }, ...(Object.keys(CATEGORIAS) as CategoriaWidget[]).map((id) => ({ id, nome: CATEGORIAS[id] }))]
  .map((g) => ({ ...g, modelos: MODELOS_VISIVEIS.filter((m) => GRUPO_DO_MODELO[m] === g.id) }))
  .filter((g) => g.modelos.length > 0)

/** Os modelos de guia em grupos que abrem e fecham, como no "Adicionar widget"; abre com o grupo do modelo escolhido. */
export function EscolherModelo({ valor, aoEscolher }: { valor: ModeloId; aoEscolher: (m: ModeloId) => void }) {
  const [abertos, setAbertos] = useState<string[]>(() => [GRUPO_DO_MODELO[valor]])
  const alternar = (id: string) => setAbertos((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))
  return (
    <div className="space-y-2">
      {GRUPOS_DE_MODELOS.map((g) => {
        const aberto = abertos.includes(g.id)
        return (
          <section key={g.id} className="overflow-hidden rounded-2xl border border-slate-200">
            <button type="button" aria-expanded={aberto} onClick={() => alternar(g.id)} className="flex h-11 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-slate-900/[0.04]">
              <span className="flex-1 text-[0.9375rem] font-semibold text-slate-900">{g.nome}</span>
              <span className="rounded-full bg-slate-900/[0.06] px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">{g.modelos.length}</span>
              <ChevronDown aria-hidden className={`size-4 text-slate-500 transition-transform duration-200 ${aberto ? '' : '-rotate-90'}`} />
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${aberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <ul className={`min-h-0 space-y-1.5 overflow-hidden px-2 ${aberto ? 'pb-2' : 'invisible'}`}>
                {g.modelos.map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      aria-pressed={valor === id}
                      onClick={() => aoEscolher(id)}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${valor === id ? 'border-brand-500 bg-brand-500/10' : 'border-transparent hover:bg-brand-500/10'}`}
                    >
                      <span className="block text-sm font-semibold text-slate-900">{MODELOS[id].rotulo}</span>
                      <span className="block text-xs text-slate-500">{MODELOS[id].descricao}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function NovaGuia({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const t = useT()
  const [nome, setNome] = useState('')
  const [modelo, setModelo] = useState<ModeloId>('branco')

  function criar() {
    useGuiasStore.getState().criarGuia(nome, modelo)
    setNome('')
    setModelo('branco')
    onFechar()
    irPara('painel')
  }

  return (
    <Modal aberto={aberto} titulo={t('novaGuia')} onFechar={onFechar}>
      <div className="space-y-4">
        <input
          className="input"
          autoFocus
          maxLength={24}
          placeholder="Nome (ex.: Estudos, Trabalho)"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && criar()}
        />
        <div>
          <span className="label">Começar com</span>
          <EscolherModelo valor={modelo} aoEscolher={setModelo} />
        </div>
        <button type="button" className="btn-primary w-full" onClick={criar}>
          Criar guia
        </button>
      </div>
    </Modal>
  )
}
