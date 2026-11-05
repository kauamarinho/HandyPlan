import { Check, LayoutGrid, Moon, Pencil, Plus, RotateCcw, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Logo } from '../Logo'
import { FormTarefa } from '../FormTarefa'
import { ConfirmarExclusaoTarefa } from '../ConfirmarExclusaoTarefa'
import { Modal } from '../ui/Modal'
import { Painel } from './Painel'
import { MenuUsuario } from './MenuUsuario'
import { SeletorPaleta } from './SeletorPaleta'
import { useUiStore } from '../../stores/uiStore'
import { MODELOS, useGuiasStore, type ModeloId, type TipoWidget } from '../../stores/guiasStore'
import { WIDGETS } from '../../widgets/registro'

const botao =
  'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900'

export function AppLayout() {
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const { guias, ativa, tema, editando } = useGuiasStore()
  const [novaGuia, setNovaGuia] = useState(false)
  const [escolherWidget, setEscolherWidget] = useState(false)
  const [excluindo, setExcluindo] = useState<{ id: string; nome: string } | null>(null)
  const guia = guias.find((g) => g.id === ativa) ?? guias[0]

  // tema: classe "dark" no <html> (as variáveis de cor mudam em index.css)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
  }, [tema])

  function adicionar(tipo: TipoWidget) {
    const d = WIDGETS[tipo]
    useGuiasStore.getState().adicionarWidget(guia.id, tipo, d.w, d.h)
    setEscolherWidget(false)
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-slate-200 bg-white px-3 py-1.5 md:h-12 md:flex-nowrap md:py-0">
        <Logo tamanho={24} className="shrink-0 [&>span:last-child]:hidden max-md:[&>span:last-child]:inline lg:[&>span:last-child]:inline" />

        <nav aria-label="Guias" className="order-last flex w-full min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] md:order-none md:w-auto md:flex-1">
          {guias.map((g) => {
            const ativo = g.id === guia.id
            return (
              <div
                key={g.id}
                className={`group relative flex shrink-0 items-center rounded-lg text-sm font-medium transition ${
                  ativo
                    ? 'bg-slate-100 text-slate-900 ring-1 ring-slate-200'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {editando && ativo ? (
                  <input
                    aria-label="Nome da guia"
                    value={g.nome}
                    maxLength={24}
                    onChange={(e) => useGuiasStore.getState().renomearGuia(g.id, e.target.value)}
                    onBlur={(e) => !e.target.value.trim() && useGuiasStore.getState().renomearGuia(g.id, MODELOS[g.modelo].rotulo)}
                    size={Math.max(g.nome.length, 4)}
                    className="rounded-lg bg-transparent px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <button type="button" className="px-3 py-1.5" onClick={() => useGuiasStore.getState().definirAtiva(g.id)}>
                    {g.nome}
                  </button>
                )}
                {guias.length > 1 && (
                  <button type="button"
                    aria-label={`Excluir guia ${g.nome}`}
                    title="Excluir guia"
                    onClick={() => setExcluindo({ id: g.id, nome: g.nome })}
                    className="mr-1 hidden size-5 items-center justify-center rounded text-xs text-slate-500 hover:bg-slate-200 hover:text-red-600 focus-visible:flex group-hover:flex"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                )}
              </div>
            )
          })}
          <button type="button" onClick={() => setNovaGuia(true)} aria-label="Nova guia" title="Nova guia" className={botao}>
            <Plus aria-hidden className="size-4" />
          </button>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {editando ? (
            <>
              <button type="button" className={botao} onClick={() => setEscolherWidget(true)}>
                <LayoutGrid aria-hidden className="size-4" /> <span className="hidden sm:inline">Adicionar widget</span>
              </button>
              <button type="button"
                className={botao}
                onClick={() => window.confirm('Restaurar o layout padrão desta guia?') && useGuiasStore.getState().restaurarGuia(guia.id)}
              >
                <RotateCcw aria-hidden className="size-4" /> <span className="hidden sm:inline">Restaurar padrão</span>
              </button>
              <button type="button" className="btn-primary px-3 py-1.5" onClick={() => useGuiasStore.getState().definirEdicao(false)}>
                <Check aria-hidden className="size-4" /> Concluir
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn-primary shrink-0 px-3 py-1.5" onClick={abrirNova}>
                <Plus aria-hidden className="size-4" />
                <span className="hidden sm:inline">Nova tarefa</span>
              </button>
              <SeletorPaleta className={botao} />
              <button type="button"
                className={botao}
                onClick={() => useGuiasStore.getState().alternarTema()}
                aria-label={tema === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro'}
                title={tema === 'escuro' ? 'Tema claro' : 'Tema escuro'}
              >
                {tema === 'escuro' ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
              </button>
              <button type="button" className={`${botao} max-md:hidden`} onClick={() => useGuiasStore.getState().definirEdicao(true)}>
                <Pencil aria-hidden className="size-4" /> <span className="hidden sm:inline">Editar guia</span>
              </button>
              <MenuUsuario />
            </>
          )}
        </div>
      </header>

      <main className="min-h-0 flex-1 p-2 sm:p-3">
        <Painel />
      </main>

      <FormTarefa />
      <ConfirmarExclusaoTarefa />
      <Modal aberto={excluindo !== null} titulo="Excluir guia" onFechar={() => setExcluindo(null)}>
        <div className="space-y-4">
          <p className="text-sm">
            Tem certeza que deseja excluir a guia <strong>“{excluindo?.nome}”</strong>? O layout dos widgets dessa guia será
            perdido. Suas tarefas e anotações não são apagadas.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setExcluindo(null)}>
              Cancelar
            </button>
            <button type="button"
              className="btn-danger"
              onClick={() => {
                if (!excluindo) return
                useGuiasStore.getState().excluirGuia(excluindo.id)
                setExcluindo(null)
              }}
            >
              Excluir guia
            </button>
          </div>
        </div>
      </Modal>
      <NovaGuia aberto={novaGuia} onFechar={() => setNovaGuia(false)} />

      <Modal aberto={escolherWidget} titulo="Adicionar widget" onFechar={() => setEscolherWidget(false)}>
        <ul className="space-y-2">
          {(Object.keys(WIDGETS) as TipoWidget[]).map((tipo) => (
            <li key={tipo}>
              <button type="button"
                onClick={() => adicionar(tipo)}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-left transition hover:border-blue-500 hover:bg-blue-50"
              >
                <span aria-hidden className="flex text-slate-500 [&>svg]:size-5">{WIDGETS[tipo].icone}</span>
                <span>
                  <span className="block text-sm font-semibold">{WIDGETS[tipo].titulo}</span>
                  <span className="block text-xs text-slate-500">{WIDGETS[tipo].descricao}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  )
}

function NovaGuia({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const [nome, setNome] = useState('')
  const [modelo, setModelo] = useState<ModeloId>('branco')

  function criar() {
    useGuiasStore.getState().criarGuia(nome, modelo)
    setNome('')
    setModelo('branco')
    onFechar()
  }

  return (
    <Modal aberto={aberto} titulo="Nova guia" onFechar={onFechar}>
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
          <ul className="space-y-2">
            {(Object.keys(MODELOS) as ModeloId[]).map((id) => (
              <li key={id}>
                <button type="button"
                  onClick={() => setModelo(id)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                    modelo === id ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="block text-sm font-semibold">{MODELOS[id].rotulo}</span>
                  <span className="block text-xs text-slate-500">{MODELOS[id].descricao}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" className="btn-primary w-full" onClick={criar}>
          Criar guia
        </button>
      </div>
    </Modal>
  )
}
