import { Check, LayoutGrid, Moon, PanelLeft, PanelTop, Pencil, Plus, RotateCcw, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Logo } from '../Logo'
import { FormTarefa } from '../FormTarefa'
import { ConfirmarExclusaoTarefa } from '../ConfirmarExclusaoTarefa'
import { Modal } from '../ui/Modal'
import { Painel } from './Painel'
import { MenuUsuario } from './MenuUsuario'
import { AbasGuias } from './AbasGuias'
import { SeletorPaleta } from './SeletorPaleta'
import { useUiStore } from '../../stores/uiStore'
import { MODELOS, useGuiasStore, type ModeloId, type TipoWidget } from '../../stores/guiasStore'
import { WIDGETS } from '../../widgets/registro'
import { ModalLogin } from '../ModalLogin'
import { useAparenciaStore } from '../../lib/aparencia'
import { useCelular } from '../../lib/useCelular'

const botao =
  'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900'

export function AppLayout() {
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const { guias, ativa, tema, editando } = useGuiasStore()
  const [novaGuia, setNovaGuia] = useState(false)
  const [escolherWidget, setEscolherWidget] = useState(false)
  const guia = guias.find((g) => g.id === ativa) ?? guias[0]
  const navegacao = useAparenciaStore((s) => s.navegacao)
  const celular = useCelular()
  // No celular as abas ficam sempre em cima (a barra lateral não caberia)
  const lateral = navegacao === 'lateral' && !celular

  // tema: classe "dark" no <html> (as variáveis de cor mudam em index.css)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
  }, [tema])

  function adicionar(tipo: TipoWidget) {
    const d = WIDGETS[tipo]
    useGuiasStore.getState().adicionarWidget(guia.id, tipo, d.w, d.h)
    setEscolherWidget(false)
  }

  const alternarEstrutura = (
    <button
      type="button"
      className={`${botao} max-md:hidden`}
      onClick={() => useAparenciaStore.getState().definirNavegacao(lateral ? 'topo' : 'lateral')}
      aria-label={lateral ? 'Mostrar as guias no topo' : 'Mostrar as guias numa barra lateral'}
      title={lateral ? 'Guias no topo' : 'Guias na lateral'}
    >
      {lateral ? <PanelTop aria-hidden className="size-4" /> : <PanelLeft aria-hidden className="size-4" />}
    </button>
  )

  return (
    <div className="flex h-dvh overflow-hidden">
      {lateral && (
        <aside className="flex w-56 shrink-0 flex-col border-r border-slate-200 bg-white">
          <div className="flex h-12 shrink-0 items-center px-3">
            <Logo tamanho={24} />
          </div>
          <nav aria-label="Guias" className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">Guias</p>
            <AbasGuias vertical />
            <button
              type="button"
              onClick={() => setNovaGuia(true)}
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Plus aria-hidden className="size-4" /> Nova guia
            </button>
          </nav>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-slate-200 bg-white px-3 py-1.5 md:h-12 md:flex-nowrap md:py-0">
        {lateral ? (
          <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{guia.nome}</h1>
        ) : (
          <>
            <Logo tamanho={24} className="shrink-0 [&>span:last-child]:hidden max-md:[&>span:last-child]:inline lg:[&>span:last-child]:inline" />
            <nav aria-label="Guias" className="order-last flex w-full min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] md:order-none md:w-auto md:flex-1">
              <AbasGuias />
              <button type="button" onClick={() => setNovaGuia(true)} aria-label="Nova guia" title="Nova guia" className={botao}>
                <Plus aria-hidden className="size-4" />
              </button>
            </nav>
          </>
        )}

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
              {alternarEstrutura}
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
      </div>

      <FormTarefa />
      <ModalLogin />
      <ConfirmarExclusaoTarefa />
      <NovaGuia aberto={novaGuia} onFechar={() => setNovaGuia(false)} />

      <Modal aberto={escolherWidget} titulo="Adicionar widget" onFechar={() => setEscolherWidget(false)}>
        <ul className="space-y-2">
          {(Object.keys(WIDGETS) as TipoWidget[]).filter((tipo) => tipo !== 'texto' && tipo !== 'imagem').map((tipo) => (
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
