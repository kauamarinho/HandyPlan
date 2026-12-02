import { Check, ChevronLeft, ChevronRight, Languages, LayoutGrid, Menu, Moon, PanelLeft, PanelTop, Pencil, Plus, RotateCcw, Sun } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FormTarefa } from '../FormTarefa'
import { ConfirmarExclusaoTarefa } from '../ConfirmarExclusaoTarefa'
import { ModalLogin } from '../ModalLogin'
import { Confirmar, Modal } from '../ui/Modal'
import { PaginaComponentes } from '../paginas/Componente'
import { PaginaAparencia } from '../paginas/Fundamentos'
import { PaginaGraficos } from '../paginas/Graficos'
import { AceleraDev } from '../paginas/AceleraDev'
import { Inicio } from '../paginas/Inicio'
import { Novidades, Roadmap } from '../paginas/Paginas'
import { Seguranca } from '../paginas/Seguranca'
import { AbasGuias } from './AbasGuias'
import { AlertasDoDia } from './AlertasDoDia'
import { BarraLateral } from './BarraLateral'
import { BarraTopo } from './BarraTopo'
import { LogoIcone } from '../Logo'
import { Busca, type ItemBusca } from './Busca'
import { EscolherWidget } from './EscolherWidget'
import { MenuUsuario } from './MenuUsuario'
import { useRetornoGoogle } from '../../lib/useRetornoGoogle'
import { ACELERADEV, GRAFICOS, PAGINAS, PAINEL } from './navegacao'
import { Painel } from './Painel'
import { BotaoZoom, useZoomPainel } from './painel/zoom'
import { avancarMao, trocarNavegacao, useAparenciaStore } from '../../lib/aparencia'
import { TIPOS_CATALOGO, useCatalogo, useNomesWidgets } from '../../lib/catalogo'
import { useT } from '../../lib/i18n'
import { irPara, useRota } from '../../lib/rota'
import { useMidia } from '../../lib/useCelular'
import { useGuiasStore, type TipoWidget } from '../../stores/guiasStore'
import { WIDGETS } from '../../widgets/registro'
import { useUiStore } from '../../stores/uiStore'
import { NovaGuia } from './NovaGuia'

// A conversa em tela cheia traz o Handy em WebGL: só carrega quando a aba abre.
const HandyChat = lazy(() => import('../../widgets/HandyChat').then((m) => ({ default: m.HandyChat })))

/** Controles do topo: pílulas com contorno fino */
const controle =
  'flex h-[var(--altura-controle)] shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 px-3 text-sm font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900'
const soIcone = `${controle} w-[var(--altura-controle)] !px-0`


/**
 * Estrutura do app em painéis flutuantes: barra lateral (ou barra no topo) + painel principal.
 * Em telas menores que 1024 px a barra lateral vira uma gaveta, aberta pelo botão de menu.
 */
export function AppLayout() {
  useRetornoGoogle()
  const t = useT()
  const rota = useRota()
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const { guias, ativa, tema, editando } = useGuiasStore()
  const guia = guias.find((g) => g.id === ativa) ?? guias[0]
  const { navegacao, lateralRecolhida, lateralOculta, idioma } = useAparenciaStore()
  const catalogo = useCatalogo()
  const nomes = useNomesWidgets()
  const telaLarga = useMidia('(min-width: 1024px)')
  const lateral = navegacao === 'lateral'
  // Foco: clicar no nome da página amplia o painel para o site todo (sem barra lateral nem barra do topo)
  const [foco, setFoco] = useState(false)
  const emFoco = foco && telaLarga
  const oculta = lateral && telaLarga && (lateralOculta || foco)
  const recolhida = lateral && telaLarga && lateralRecolhida && !oculta

  const [novaGuia, setNovaGuia] = useState(false)
  const [escolherWidget, setEscolherWidget] = useState(false)
  const [busca, setBusca] = useState(false)
  const [restaurar, setRestaurar] = useState(false)
  const [gaveta, setGaveta] = useState(false)

  // tema: classe "dark" no <html> (as variáveis de cor mudam em index.css)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
  }, [tema])

  useEffect(() => {
    document.documentElement.lang = idioma === 'en' ? 'en' : 'pt-BR'
  }, [idioma])

  // Sair do painel encerra a edição da guia; a gaveta fecha ao crescer a tela
  useEffect(() => {
    if (rota.nome !== 'painel') useGuiasStore.getState().definirEdicao(false)
  }, [rota.nome])
  useEffect(() => {
    if (telaLarga) setGaveta(false)
  }, [telaLarga])

  const aparencia = useAparenciaStore.getState()
  const itensBusca: ItemBusca[] = !busca
    ? []
    : [
        ...PAGINAS.map((p) => ({ id: `p-${p.rota}`, grupo: t('geral'), rotulo: p.chave ? t(p.chave) : (p.rotulo ?? ''), icone: <p.Icone />, acao: () => irPara(p.rota) })),
        ...guias.map((g) => ({
          id: `g-${g.id}`,
          grupo: t('guias'),
          rotulo: g.nome,
          icone: <LayoutGrid />,
          acao: () => {
            useGuiasStore.getState().definirAtiva(g.id)
            irPara('painel')
          },
        })),
        ...catalogo.flatMap((c) =>
          c.itens.map((i) => ({
            id: `c-${i.tipo}`,
            grupo: t('componentes'),
            rotulo: i.titulo,
            extra: `${c.nome} ${i.descricao}`,
            icone: i.icone,
            acao: () => irPara('componentes', i.tipo),
          })),
        ),
        { id: 'p-aceleradev', grupo: t('componentes'), rotulo: ACELERADEV.rotulo ?? '', extra: 'programação carreira vaga', icone: <ACELERADEV.Icone />, acao: () => irPara('aceleradev') },
        ...GRAFICOS.map((l) => ({
          id: `gr-${l.param ?? 'geral'}`,
          grupo: t('graficos'),
          rotulo: l.chave ? t(l.chave) : (l.rotulo ?? ''),
          extra: 'gráfico chart',
          icone: <l.Icone />,
          acao: () => irPara(l.rota, l.param),
        })),
      { id: 'a-tarefa', grupo: t('acoes'), rotulo: t('novaTarefa'), icone: <Plus />, acao: abrirNova },
      { id: 'a-guia', grupo: t('acoes'), rotulo: t('novaGuia'), icone: <Plus />, acao: () => setNovaGuia(true) },
      {
        id: 'a-editar',
        grupo: t('acoes'),
        rotulo: t('editarGuia'),
        icone: <Pencil />,
        acao: () => {
          irPara('painel')
          useGuiasStore.getState().definirEdicao(true)
        },
      },
      { id: 'a-tema', grupo: t('acoes'), rotulo: t('alternarTema'), icone: tema === 'escuro' ? <Sun /> : <Moon />, acao: () => useGuiasStore.getState().alternarTema() },
      { id: 'a-idioma', grupo: t('acoes'), rotulo: t('trocarIdioma'), icone: <Languages />, extra: 'english português idioma language', acao: () => aparencia.definirIdioma(idioma === 'pt' ? 'en' : 'pt') },
      {
        id: 'a-estrutura',
        grupo: t('acoes'),
        rotulo: `${t('estrutura')}: ${lateral ? t('layoutTopo') : t('layoutLateral')}`,
        icone: lateral ? <PanelTop /> : <PanelLeft />,
        acao: () => trocarNavegacao(lateral ? 'topo' : 'lateral'),
      },
    ]

  function adicionar(tipo: TipoWidget) {
    const d = WIDGETS[tipo]
    // Com a guia cheia, ela ganha mais uma tela abaixo (o painel rola até o widget novo)
    const r = useGuiasStore.getState().adicionarWidget(guia.id, tipo, d.w, d.h)
    if (r?.abaixo) toast.message(t('guiaCresceu'), { description: t('guiaCresceuTexto') })
    setEscolherWidget(false)
  }

  const noPainel = rota.nome === 'painel'
  // Com a barra lateral à vista as guias já estão nela; sem ela, ficam em abas no topo do painel
  const abasNoTopo = noPainel && !(lateral && telaLarga)
  // Caminho no topo do painel: Início › seção › página
  const daRota = PAGINAS.find((p) => p.rota === rota.nome)
  const secao = rota.nome === 'componentes' && rota.param ? t('componentes') : rota.nome === 'graficos' && rota.param ? t('graficos') : null
  const tituloPagina = noPainel
    ? guia.nome
    : rota.nome === 'aceleradev'
      ? (ACELERADEV.rotulo ?? '')
      : rota.nome === 'componentes'
      ? rota.param && TIPOS_CATALOGO.includes(rota.param as TipoWidget)
        ? nomes(rota.param as TipoWidget).titulo
        : t('componentes')
      : rota.nome === 'graficos'
        ? (GRAFICOS.find((g) => g.param === rota.param)?.rotulo ?? t('graficos'))
        : daRota?.chave
          ? t(daRota.chave)
          : (daRota?.rotulo ?? t('inicio'))

  const alternarFoco = () => telaLarga && setFoco((f) => !f)
  // O nome da página (ao lado de "Início ›") é um botão: clicar amplia o painel; clicar de novo volta
  const textoNome = rota.nome === 'inicio' ? t('inicio') : tituloPagina
  const nomeAmpliavel = telaLarga ? (
    <button
      type="button"
      onClick={alternarFoco}
      aria-pressed={foco}
      title={foco ? 'Clique para reduzir o painel' : 'Clique para ampliar o painel'}
      className={`max-w-full truncate rounded-md hover:underline hover:decoration-1 hover:underline-offset-[5px] ${foco ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
    >
      {textoNome}
    </button>
  ) : (
    textoNome
  )

  return (
    <div className={`flex h-dvh gap-2 overflow-hidden p-2 lg:gap-2.5 lg:p-2.5 ${lateral ? '' : 'lg:flex-col'}`}>
      {/* Barra lateral: painel fixo no computador, gaveta no celular e no tablet */}
      <div
        // Oculta (só no computador): a largura vai a zero e o painel principal ocupa o espaço todo
        inert={oculta}
        className={`group/lateral relative z-50 flex shrink-0 max-lg:fixed max-lg:inset-y-2 max-lg:left-2 max-lg:transition-[translate,visibility] max-lg:duration-300 max-lg:ease-[cubic-bezier(0.32,0.72,0,1)] lg:transition-[width,margin,opacity] lg:duration-300 lg:ease-[cubic-bezier(0.32,0.72,0,1)] ${
          gaveta ? '' : 'max-lg:invisible max-lg:-translate-x-[calc(100%+16px)]'
        } ${lateral ? '' : 'lg:hidden'} ${oculta ? 'lg:pointer-events-none lg:-mr-2.5 lg:w-0 lg:overflow-hidden lg:opacity-0' : ''}`}
      >
        <BarraLateral
          rota={rota}
          recolhida={recolhida}
          aoBuscar={() => {
            setGaveta(false)
            setBusca(true)
          }}
          aoNovaGuia={() => {
            setGaveta(false)
            setNovaGuia(true)
          }}
          aoNovaAreaLivre={() => {
            setGaveta(false)
            useGuiasStore.getState().criarAreaLivre()
            irPara('painel')
          }}
          aoNavegar={() => setGaveta(false)}
          aoExpandir={() => useAparenciaStore.getState().alternarLateral()}
          aoOcultar={avancarMao}
        />
        {/* Aba de recolher: presa na borda da barra, aparece com o mouse sobre ela ou com o foco */}
        <button
          type="button"
          onClick={() => useAparenciaStore.getState().alternarLateral()}
          aria-label={recolhida ? t('expandir') : t('recolher')}
          title={recolhida ? t('expandir') : t('recolher')}
          className="absolute right-0 top-[39px] z-10 flex size-6 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500 opacity-0 transition hover:border-slate-400 hover:text-slate-900 focus-visible:opacity-100 group-hover/lateral:opacity-100 max-lg:hidden"
        >
          {recolhida ? <ChevronRight aria-hidden className="size-3.5" /> : <ChevronLeft aria-hidden className="size-3.5" />}
        </button>
      </div>
      {gaveta && <button type="button" aria-label={t('fecharMenu')} className="fixed inset-0 z-40 cursor-default bg-black/50 lg:hidden" onClick={() => setGaveta(false)} />}

      {!lateral && !emFoco && <BarraTopo rota={rota} aoBuscar={() => setBusca(true)} className="hidden lg:flex" />}

      {/* Painel principal */}
      <div className={`[view-transition-name:painel-principal] relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--shell-canvas)] ${PAINEL}`}>
        {/* Com o menu escondido, a mãozinha fica flutuando sobre o painel, sem fundo: clicar nela traz o menu de volta */}
        {(oculta || emFoco) && (
          <button
            type="button"
            onClick={() => (foco ? setFoco(false) : avancarMao())}
            aria-label={t('mostrarMenu')}
            title={t('mostrarMenu')}
            className="mao-flutuante absolute left-4 top-3 z-30 flex h-[42px] items-center justify-center rounded-xl px-1.5 transition-transform hover:scale-110 active:scale-95"
          >
            <LogoIcone tamanho={38} />
          </button>
        )}
        <header className={`flex min-h-16 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 lg:pr-4 ${oculta || emFoco ? 'lg:pl-[72px]' : 'lg:pl-7'}`}>
          <button type="button" onClick={() => setGaveta(true)} aria-label={t('abrirMenu')} className={`${soIcone} lg:hidden`}>
            <Menu aria-hidden className="size-4" />
          </button>

          {abasNoTopo ? (
            <nav aria-label={t('guias')} className="order-last flex w-full min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] md:order-none md:w-auto md:flex-1">
              <AbasGuias aoAtiva={alternarFoco} />
              {guias.some((g) => g.livre) && <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-slate-300" />}
              <AbasGuias livres aoAtiva={alternarFoco} />
              <button type="button" onClick={() => setNovaGuia(true)} aria-label={t('novaGuia')} title={t('novaGuia')} className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
                <Plus aria-hidden className="size-4" />
              </button>
            </nav>
          ) : (
            <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-2 text-sm">
              {rota.nome === 'inicio' ? (
                <h1 className="font-semibold text-slate-900">{nomeAmpliavel}</h1>
              ) : (
                <>
                  <button type="button" onClick={() => irPara('inicio')} className="shrink-0 text-slate-500 transition-colors hover:text-slate-900 max-sm:hidden">
                    {t('inicio')}
                  </button>
                  <ChevronRight aria-hidden className="size-3.5 shrink-0 text-slate-400 max-sm:hidden" />
                  {secao && (
                    <>
                      <button
                        type="button"
                        onClick={() => irPara(rota.nome === 'componentes' ? 'componentes' : 'graficos')}
                        className="shrink-0 text-slate-500 transition-colors hover:text-slate-900 max-md:hidden"
                      >
                        {secao}
                      </button>
                      <ChevronRight aria-hidden className="size-3.5 shrink-0 text-slate-400 max-md:hidden" />
                    </>
                  )}
                  <h1 className="min-w-0 truncate font-semibold text-slate-900">{nomeAmpliavel}</h1>
                </>
              )}
            </nav>
          )}

          {/* Em telas largas a barra de desenho do Modo livre entra aqui (portal), no espaço vazio da linha: nunca sobrepõe nada */}
          <div id="barra-desenho-slot" className="hidden shrink-0 items-center min-[1500px]:flex empty:hidden" />

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {editando && noPainel ? (
              <>
                {(!guia.livre || guia.convertida) && <BotaoZoom className={`${controle} max-md:hidden`} />}
                <button type="button" className={controle} onClick={() => setRestaurar(true)}>
                  <RotateCcw aria-hidden className="size-4" /> <span className="hidden sm:inline">{t('restaurarPadrao')}</span>
                </button>
                <button type="button" className="btn-primary h-[var(--altura-controle)] rounded-full px-4 py-0" onClick={() => useGuiasStore.getState().definirEdicao(false)}>
                  <Check aria-hidden className="size-4" /> {t('concluir')}
                </button>
              </>
            ) : (
              <>
                {noPainel && (
                  <>
                    <button type="button" className="btn-primary h-[var(--altura-controle)] shrink-0 rounded-full px-4 py-0" onClick={abrirNova}>
                      <Plus aria-hidden className="size-4" />
                      <span className="hidden sm:inline">{t('novaTarefa')}</span>
                    </button>
                    <button type="button" className={`${controle} max-md:hidden`} onClick={() => setEscolherWidget(true)}>
                      <LayoutGrid aria-hidden className="size-4" /> <span className="hidden xl:inline">{t('adicionarWidget')}</span>
                    </button>
                    <button type="button" className={`${controle} max-md:hidden`} onClick={() => useGuiasStore.getState().definirEdicao(true)}>
                      <Pencil aria-hidden className="size-4" /> <span className="hidden xl:inline">{t('editarGuia')}</span>
                    </button>
                    {(!guia.livre || guia.convertida) && <BotaoZoom className={`${controle} max-md:hidden`} />}
                  </>
                )}

                {/* Estrutura: barra lateral ou barra no topo (só faz sentido no computador) */}
                <div role="group" aria-label={t('estrutura')} className="flex h-[var(--altura-controle)] shrink-0 items-center rounded-full border border-slate-200 p-0.5 max-lg:hidden">
                  {(['lateral', 'topo'] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={navegacao === n}
                      aria-label={n === 'lateral' ? t('layoutLateral') : t('layoutTopo')}
                      title={n === 'lateral' ? t('layoutLateral') : t('layoutTopo')}
                      onClick={() => trocarNavegacao(n)}
                      className={`flex h-full w-8 items-center justify-center rounded-full transition-colors ${
                        navegacao === n ? 'bg-slate-900/10 text-slate-900' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {n === 'lateral' ? <PanelLeft aria-hidden className="size-4" /> : <PanelTop aria-hidden className="size-4" />}
                    </button>
                  ))}
                </div>

                <MenuUsuario className="!size-[var(--altura-controle)]" />
              </>
            )}
          </div>
        </header>

        {noPainel ? (
          <main className="flex min-h-0 flex-1 flex-col px-2 pb-2 sm:px-3 sm:pb-3">
            <div className="min-h-0 flex-1">
              <Painel />
            </div>
          </main>
        ) : rota.nome === 'handy' ? (
          // A aba do Handy: só ele, em tela cheia
          <main className="min-h-0 flex-1 px-2 pb-2 sm:px-3 sm:pb-3">
            <div className="pagina mx-auto h-full max-w-[980px]">
              <Suspense fallback={<div className="card h-full animate-pulse" />}>
                <HandyChat className="h-full" amplo />
              </Suspense>
            </div>
          </main>
        ) : (
          <main key={rota.nome === 'graficos' ? 'graficos' : `${rota.nome}/${rota.param ?? ''}`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 md:px-10">
            {rota.nome === 'inicio' && <Inicio />}
            {rota.nome === 'aceleradev' && <AceleraDev />}
            {rota.nome === 'novidades' && <Novidades />}
            {rota.nome === 'roadmap' && <Roadmap />}
            {rota.nome === 'seguranca' && <Seguranca />}
            {rota.nome === 'componentes' && <PaginaComponentes tipo={rota.param} />}
            {rota.nome === 'graficos' && <PaginaGraficos secao={rota.param} />}
            {rota.nome === 'aparencia' && <PaginaAparencia secao={rota.param} />}
          </main>
        )}
      </div>

      <AlertasDoDia />
      <FormTarefa />
      <ModalLogin />
      <ConfirmarExclusaoTarefa />
      <NovaGuia aberto={novaGuia} onFechar={() => setNovaGuia(false)} />

      <Modal aberto={escolherWidget} titulo={t('adicionarWidget')} onFechar={() => setEscolherWidget(false)}>
        <EscolherWidget aoEscolher={adicionar} />
      </Modal>
      {busca && <Busca itens={itensBusca} onFechar={() => setBusca(false)} />}
      <Confirmar
        aberto={restaurar}
        sobre={guia.nome}
        titulo={t('restaurarPadrao')}
        texto={t('confirmarRestaurar')}
        confirmar={t('restaurarPadrao')}
        perigo
        onConfirmar={() => {
          useGuiasStore.getState().restaurarGuia(guia.id)
          // O zoom volta a 100% também no modo livre; a guia continua nele (restaurar não mexe em guia.livre)
          useZoomPainel.getState().definirNivel(guia.id, 1)
          useZoomPainel.getState().voltarAoInicio(guia.id)
        }}
        onFechar={() => setRestaurar(false)}
      />
    </div>
  )
}

