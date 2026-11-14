import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { flushSync } from 'react-dom'
import { useCelular } from '../../lib/useCelular'
import { useT } from '../../lib/i18n'
import { ladoMaisPerto, ladoOposto, pontoDoLado, widgetEm, type Lado, type Ponto } from '../../lib/conexoes'
import { origemDoQuadro, SOBRA_LIVRE } from '../../lib/origem'
import { COLS, colunasDe, LIMITE, telasDe, useGuiasStore, type Geometria, type TipoWidget } from '../../stores/guiasStore'
import { WIDGETS } from '../../widgets/registro'
import { Conexoes, type LigacaoEmCurso } from './painel/Conexoes'
import { ItemWidget, type Iniciar, type Ligar } from './painel/ItemWidget'
import { MenuSugestoes } from './painel/MenuSugestoes'
import { PainelCelular } from './painel/PainelCelular'
import { entre, useZoomPainel, ZOOM_MAX, ZOOM_MIN } from './painel/zoom'

export { BotaoZoom, useZoomPainel } from './painel/zoom'

/** No modo livre o quadro ganha, no mínimo, esta área (em telas, de largura e de altura): espaço para se espalhar, como no Miro. */
const AREA_LIVRE = 6

/** Aplica um zoom mantendo parado o ponto (mx, my) da área visível, em px: o que está sob ele continua sob ele. */
function zoomAncorado(caixa: HTMLElement, guiaId: string, depois: number, mx: number, my: number) {
  const antes = useZoomPainel.getState().niveis[guiaId] ?? 1
  const px = (caixa.scrollLeft + mx) / antes
  const py = (caixa.scrollTop + my) / antes
  flushSync(() => useZoomPainel.getState().definirNivel(guiaId, depois))
  const nivel = useZoomPainel.getState().niveis[guiaId] ?? 1
  caixa.scrollLeft = px * nivel - mx
  caixa.scrollTop = py * nivel - my
}

/** A área padrão é a primeira tela (o que se vê no zoom padrão). Soltar um widget fora dela liga o modo livre; esta é a tolerância, em telas. */
const FOLGA_AREA_PADRAO = 0.001
/** A passagem para o modo livre afasta o zoom até este nível, devagar (DURACAO_TRANSICAO ms), para a pessoa ver a área crescer. */
const ZOOM_DA_TRANSICAO = 0.55
const DURACAO_TRANSICAO = 800

/** Perto da borda do painel (px), arrastar um widget faz o painel rolar. */
const BORDA_ROLAGEM = 56

/**
 * Painel de widgets da guia ativa. O layout é livre (posição e tamanho contínuos, sem grade nem encaixe).
 * O painel rola para baixo e, como no Miro, também para a direita: x, y, w e h são medidos em "telas"
 * (1 = a largura ou a altura visível). Editando, sobra uma tela vazia abaixo e outra à direita para arrastar.
 *
 * Arrasto fluido: durante o movimento nada passa pelo React. O widget se move por transform (ou muda de tamanho
 * direto no estilo), um quadro por vez (requestAnimationFrame), e os outros widgets não são redesenhados.
 * O resultado é gravado no store só ao soltar.
 */
export function Painel() {
  const guia = useGuiasStore((s) => s.guias.find((g) => g.id === s.ativa) ?? s.guias[0])
  const editando = useGuiasStore((s) => s.editando)
  const rolagem = useRef<HTMLDivElement>(null)
  const elementos = useRef(new Map<string, HTMLDivElement>())
  const rotulo = useRef<HTMLSpanElement | null>(null)
  const [arrastandoId, setArrastandoId] = useState<string | null>(null)
  const celular = useCelular()
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [conexaoSel, setConexaoSel] = useState<string | null>(null)
  const [ligacao, setLigacao] = useState<(LigacaoEmCurso & { sobre: string | null }) | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; de: string; tipoDe: TipoWidget; lado: Lado; tela: Ponto } | null>(null)
  // Tamanho de uma "tela" (a área visível) em pixels: as setas são desenhadas nessa medida
  const [tam, setTam] = useState({ w: 1000, h: 600 })
  const panou = useRef(false)
  // Nas áreas livres (guias do conjunto "Modo livre") é sempre assim; nas outras, só com o ícone ligado
  const livreLigado = useZoomPainel((st) => st.livre)
  const livre = !!guia.livre || livreLigado
  // O quadro se estende também para a esquerda e para cima (posições negativas): origem é quanto, em telas
  const origem = useMemo(() => origemDoQuadro(guia.widgets, livre), [guia.widgets, livre])
  // Telas ocupadas pelos widgets, mais uma vazia abaixo (e, editando, uma à direita); no modo livre, no mínimo AREA_LIVRE
  // (no modo livre sobram SOBRA_LIVRE telas além do widget mais afastado: a área cresce com eles)
  const telas = origem.y + Math.max(telasDe(guia) + (livre ? SOBRA_LIVRE : 1), livre ? AREA_LIVRE : 0)
  const colunas = origem.x + Math.max(colunasDe(guia) + (livre ? SOBRA_LIVRE : editando ? 1 : 0), livre ? AREA_LIVRE : 0)
  const guiaDoZoom = guia.id
  const zoom = useZoomPainel((st) => st.niveis[guia.id] ?? 1)
  // Os handlers leem os valores mais novos (ex.: segurar para editar acrescenta a coluna da direita no meio do gesto)
  const t = useT()
  const medidas = useRef({ telas, colunas, origem, zoom, livre, daTela: t('daTela'), dica: t('soltarParaModoLivre') })
  medidas.current = { telas, colunas, origem, zoom, livre, daTela: t('daTela'), dica: t('soltarParaModoLivre') }

  useEffect(() => {
    const caixa = rolagem.current
    if (!caixa || typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(() => setTam({ w: caixa.clientWidth, h: caixa.clientHeight }))
    obs.observe(caixa)
    setTam({ w: caixa.clientWidth, h: caixa.clientHeight })
    return () => obs.disconnect()
  }, [celular])

  // Ligar o modo livre desloca a origem do quadro: a rolagem acompanha, e o que estava à vista continua à vista
  const origemAnterior = useRef(origem)
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a origem muda
  useEffect(() => {
    const caixa = rolagem.current
    const antes = origemAnterior.current
    origemAnterior.current = origem
    if (!caixa) return
    caixa.scrollLeft += (origem.x - antes.x) * caixa.clientWidth * medidas.current.zoom
    caixa.scrollTop += (origem.y - antes.y) * caixa.clientHeight * medidas.current.zoom
  }, [origem.x, origem.y])

  // Sair do modo livre (ou trocar de guia) tira a seleção, o menu e a seta em curso
  // biome-ignore lint/correctness/useExhaustiveDependencies: reage ao modo livre e à guia
  useEffect(() => {
    setSelecionado(null)
    setConexaoSel(null)
    setMenu(null)
    setLigacao(null)
  }, [livre, guia.id])

  // Delete apaga a seta selecionada
  useEffect(() => {
    if (!conexaoSel) return
    const tecla = (e: KeyboardEvent) => {
      const digitando = e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')
      if ((e.key === 'Delete' || e.key === 'Backspace') && !digitando) {
        useGuiasStore.getState().desconectar(guia.id, conexaoSel)
        setConexaoSel(null)
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [conexaoSel, guia.id])

  // Zoom ligado: a roda do mouse afasta e aproxima, mantendo parado o ponto sob o cursor (como num mapa)
  useEffect(() => {
    const caixa = rolagem.current
    if (!caixa || !livre) return
    const aoRolar = (e: WheelEvent) => {
      e.preventDefault()
      const antes = medidas.current.zoom
      const depois = entre(antes * (e.deltaY < 0 ? 1.1 : 1 / 1.1), ZOOM_MIN, ZOOM_MAX)
      if (depois === antes) return
      const r = caixa.getBoundingClientRect()
      zoomAncorado(caixa, guiaDoZoom, depois, e.clientX - r.left, e.clientY - r.top)
    }
    caixa.addEventListener('wheel', aoRolar, { passive: false })
    return () => caixa.removeEventListener('wheel', aoRolar)
  }, [livre, guiaDoZoom])

  // O modo livre é só da guia onde foi ligado: ao trocar de guia (ou sair do painel) volta ao modo padrão.
  // O zoom, esse sim, fica guardado na guia que a pessoa ajustou.
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda só quando a guia muda; a limpeza desliga o modo livre
  useEffect(
    () => () => {
      useZoomPainel.setState({ livre: false })
    },
    [guia.id],
  )

  // Widget novo: o painel rola até ele (pode ter ido para uma tela mais abaixo)
  const quantos = useRef(guia.widgets.length)
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a quantidade de widgets da guia muda
  useEffect(() => {
    const antes = quantos.current
    quantos.current = guia.widgets.length
    if (guia.widgets.length <= antes || !rolagem.current) return
    // No modo livre o widget nasce onde a pessoa soltou a seta, já à vista: não rola
    if (useZoomPainel.getState().livre) return
    const novo = guia.widgets[guia.widgets.length - 1]
    const alturaTela = rolagem.current.clientHeight * medidas.current.zoom
    rolagem.current.scrollTo({ top: Math.max(0, (novo.y + medidas.current.origem.y) * alturaTela - 24), behavior: 'smooth' })
  }, [guia.widgets.length])
  // biome-ignore lint/correctness/useExhaustiveDependencies: ao trocar de guia
  useEffect(() => {
    quantos.current = guia.widgets.length
    // Ao abrir a guia, a vista fica no ponto (0, 0): numa área livre isso é depois da folga à esquerda e acima
    const caixa = rolagem.current
    const { origem: o, zoom: z } = medidas.current
    caixa?.scrollTo({ left: o.x * caixa.clientWidth * z, top: o.y * caixa.clientHeight * z })
  }, [guia.id])

  const guiaId = guia.id
  const emTransicao = useRef(0)
  // Empurrar os widgets além da área liga o modo livre, com o zoom se afastando devagar
  const irParaModoLivre = useRef(() => {})
  irParaModoLivre.current = () => {
    const caixa = rolagem.current
    // Liga o modo livre (o mesmo do ícone): a guia continua em Guias e sai dele ao trocar de guia, como sempre
    useZoomPainel.setState({ livre: true })
    toast.message(t('foiParaModoLivre'), { description: t('foiParaModoLivreTexto') })
    if (!caixa) return
    const de = useZoomPainel.getState().niveis[guiaId] ?? 1
    const para = Math.min(de, ZOOM_DA_TRANSICAO)
    if (para === de) return
    const inicio = performance.now()
    const passo = (agora: number) => {
      const p = Math.min(1, (agora - inicio) / DURACAO_TRANSICAO)
      const suave = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2
      zoomAncorado(caixa, guiaId, de + (para - de) * suave, caixa.clientWidth / 2, caixa.clientHeight / 2)
      emTransicao.current = p < 1 ? requestAnimationFrame(passo) : 0
    }
    emTransicao.current = requestAnimationFrame(passo)
  }
  // Sair do painel no meio da transição não deixa o zoom continuar mudando
  useEffect(() => () => cancelAnimationFrame(emTransicao.current), [])

  // Os widgets na posição do quadro (com a origem somada): é onde as setas são desenhadas
  const deslocados = useMemo(() => guia.widgets.map((w) => ({ ...w, x: w.x + origem.x, y: w.y + origem.y })), [guia.widgets, origem.x, origem.y])
  const iniciar = useCallback<Iniciar>(
    (ponto, w, modo) => {
      const caixa = rolagem.current
      const el = elementos.current.get(w.id)
      if (!caixa || !el) return
      // Uma tela é a área visível do painel, na largura e na altura. Com zoom, uma tela ocupa menos pixels
      // na tela de verdade (escala), mas o transform é aplicado dentro da área ampliada (base)
      const escala = medidas.current.zoom
      const larguraBase = caixa.clientWidth
      const alturaBase = caixa.clientHeight
      const larguraTela = larguraBase * escala
      const alturaTela = alturaBase * escala
      const x0 = ponto.clientX + caixa.scrollLeft
      const y0 = ponto.clientY + caixa.scrollTop
      const orig: Geometria = { x: w.x, y: w.y, w: w.w, h: w.h }
      let atual: Geometria = orig
      let pendente: PointerEvent | null = null
      let quadro = 0
      // Fora do modo livre, soltar o widget fora da primeira tela liga o modo livre (a guia continua em Guias)
      const podeIrParaLivre = !medidas.current.livre
      let foraDaArea = false
      setArrastandoId(w.id)

      const aplicar = () => {
        quadro = 0
        const ev = pendente
        if (!ev) return
        // Perto das bordas, o painel rola junto
        const r = caixa.getBoundingClientRect()
        if (ev.clientY > r.bottom - BORDA_ROLAGEM) caixa.scrollTop += 14
        else if (ev.clientY < r.top + BORDA_ROLAGEM) caixa.scrollTop -= 14
        if (ev.clientX > r.right - BORDA_ROLAGEM) caixa.scrollLeft += 14
        else if (ev.clientX < r.left + BORDA_ROLAGEM) caixa.scrollLeft -= 14

        const { telas: t, colunas: c, origem: o } = medidas.current
        const dx = (ev.clientX + caixa.scrollLeft - x0) / larguraTela
        const dy = (ev.clientY + caixa.scrollTop - y0) / alturaTela
        const n = { ...orig }
        if (modo === 'mover') {
          n.x = entre(orig.x + dx, -o.x, c - o.x - orig.w)
          n.y = entre(orig.y + dy, -o.y, t - o.y - orig.h)
          // Só transform: a placa de vídeo move o widget sem recalcular o layout
          el.style.transform = `translate3d(${(n.x - orig.x) * larguraBase}px, ${(n.y - orig.y) * alturaBase}px, 0)`
        } else {
          if (modo.includes('e')) n.w = entre(orig.w + dx, LIMITE.minW, c - o.x - orig.x)
          if (modo.includes('s')) n.h = entre(orig.h + dy, LIMITE.minH, t - o.y - orig.y)
          if (modo.includes('w')) {
            n.x = entre(orig.x + dx, -o.x, orig.x + orig.w - LIMITE.minW)
            n.w = orig.x + orig.w - n.x
          }
          if (modo.includes('n')) {
            n.y = entre(orig.y + dy, -o.y, orig.y + orig.h - LIMITE.minH)
            n.h = orig.y + orig.h - n.y
          }
          el.style.left = `${((n.x + o.x) / c) * 100}%`
          el.style.top = `${((n.y + o.y) / t) * 100}%`
          el.style.width = `${(n.w / c) * 100}%`
          el.style.height = `${(n.h / t) * 100}%`
        }
        // Moveu ou redimensionou e a nova geometria sai da primeira tela
        foraDaArea = podeIrParaLivre && (n.x !== orig.x || n.y !== orig.y || n.w !== orig.w || n.h !== orig.h) && (n.x < -FOLGA_AREA_PADRAO || n.y < -FOLGA_AREA_PADRAO || n.x + n.w > 1 + FOLGA_AREA_PADRAO || n.y + n.h > 1 + FOLGA_AREA_PADRAO)
        if (rotulo.current) rotulo.current.textContent = foraDaArea ? medidas.current.dica : `${Math.round(n.w * 100)}% × ${Math.round(n.h * 100)}% ${medidas.current.daTela}`
        atual = n
      }
      const mover = (ev: PointerEvent) => {
        pendente = ev
        if (!quadro) quadro = requestAnimationFrame(aplicar)
      }
      const fim = () => {
        window.removeEventListener('pointermove', mover)
        window.removeEventListener('pointerup', fim)
        window.removeEventListener('pointercancel', fim)
        if (quadro) cancelAnimationFrame(quadro)
        // Grava e redesenha na mesma passada, e só então tira o transform: o widget não pisca de volta
        flushSync(() => {
          useGuiasStore.getState().definirGeometria(guiaId, w.id, atual)
          setArrastandoId(null)
        })
        el.style.transform = ''
        if (foraDaArea) irParaModoLivre.current()
      }
      window.addEventListener('pointermove', mover)
      window.addEventListener('pointerup', fim)
      window.addEventListener('pointercancel', fim)
    },
    [guiaId],
  )

  /** Puxar a seta de um losango: soltando sobre outro widget liga os dois; soltando no vazio, oferece criar um novo. */
  const ligar = useCallback<Ligar>(
    (e, w, lado) => {
      e.preventDefault()
      e.stopPropagation()
      const caixa = rolagem.current
      if (!caixa) return
      const W = caixa.clientWidth
      const H = caixa.clientHeight
      const o = medidas.current.origem
      const noQuadro = (g: Geometria): Geometria => ({ ...g, x: g.x + o.x, y: g.y + o.y })
      const inicio = pontoDoLado(noQuadro(w), lado, W, H)
      const paraTela = (ev: { clientX: number; clientY: number }): Ponto => {
        const r = caixa.getBoundingClientRect()
        const z = medidas.current.zoom
        return { x: (ev.clientX - r.left + caixa.scrollLeft) / z / W, y: (ev.clientY - r.top + caixa.scrollTop) / z / H }
      }
      const widgetsAgora = () => useGuiasStore.getState().guias.find((g) => g.id === guiaId)?.widgets ?? []
      const x0 = e.clientX
      const y0 = e.clientY
      let moveu = false
      const mover = (ev: PointerEvent) => {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) moveu = true
        const p = paraTela(ev)
        setLigacao({ inicio, lado, fim: { x: p.x * W, y: p.y * H }, sobre: widgetEm(widgetsAgora(), p.x - o.x, p.y - o.y, w.id)?.id ?? null })
      }
      const fim = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', mover)
        window.removeEventListener('pointerup', fim)
        window.removeEventListener('pointercancel', fim)
        setLigacao(null)
        if (!moveu || ev.type === 'pointercancel') return
        const p = paraTela(ev)
        const alvo = widgetEm(widgetsAgora(), p.x - o.x, p.y - o.y, w.id)
        if (alvo) useGuiasStore.getState().conectar(guiaId, w.id, alvo.id, lado, ladoMaisPerto(noQuadro(alvo), { x: p.x * W, y: p.y * H }, W, H))
        else setMenu({ x: ev.clientX, y: ev.clientY, de: w.id, tipoDe: w.tipo, lado, tela: { x: p.x - o.x, y: p.y - o.y } })
      }
      window.addEventListener('pointermove', mover)
      window.addEventListener('pointerup', fim)
      window.addEventListener('pointercancel', fim)
    },
    [guiaId],
  )

  /** Escolheu uma sugestão: cria o widget onde a seta foi solta e liga o de origem a ele. */
  function criarDoMenu(tipo: TipoWidget) {
    if (!menu) return
    const def = WIDGETS[tipo]
    const x = Math.max(-origem.x, Math.min(menu.tela.x, colunas - origem.x - def.w / COLS))
    const y = Math.max(-origem.y, Math.min(menu.tela.y, telas - origem.y - def.h / COLS))
    const novo = useGuiasStore.getState().adicionarWidgetEm(guiaId, tipo, def.w, def.h, x, y)
    if (novo) {
      useGuiasStore.getState().conectar(guiaId, menu.de, novo, menu.lado, ladoOposto(menu.lado))
      setSelecionado(novo)
    }
    setMenu(null)
  }

  const registrar = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) elementos.current.set(id, el)
    else elementos.current.delete(id)
  }, [])

  // No celular o layout livre não cabe: os widgets viram uma coluna rolável, na ordem de leitura (de cima para baixo).
  if (celular) return <PainelCelular widgets={guia.widgets} />

  // Modo livre, como no Miro: segurar o botão direito (ou o do meio) e arrastar move a área. Clicar no fundo tira a seleção.
  function panoramica(e: React.PointerEvent<HTMLDivElement>) {
    const caixa = rolagem.current
    if (!caixa || !livre) return
    if (e.button === 0 && !(e.target as HTMLElement).closest('[data-widget]')) {
      setSelecionado(null)
      setConexaoSel(null)
    }
    if (e.button !== 2 && e.button !== 1) return
    e.preventDefault()
    panou.current = false
    let x = e.clientX
    let y = e.clientY
    caixa.style.cursor = 'grabbing'
    const mover = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 4) panou.current = true
      caixa.scrollLeft -= ev.clientX - x
      caixa.scrollTop -= ev.clientY - y
      x = ev.clientX
      y = ev.clientY
    }
    const fim = () => {
      caixa.style.cursor = ''
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', fim)
      window.removeEventListener('pointercancel', fim)
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', fim)
    window.addEventListener('pointercancel', fim)
  }

  return (
    <div
      ref={rolagem}
      onPointerDown={panoramica}
      // O botão do meio não pode ativar a rolagem automática do navegador; e o menu do botão direito só some se houve arrasto
      onMouseDown={(e) => livre && e.button === 1 && e.preventDefault()}
      onContextMenu={(e) => {
        if (panou.current) {
          e.preventDefault()
          panou.current = false
        }
      }}
      className="h-full min-h-0 overflow-auto overscroll-contain rounded-[20px]"
    >
      {/* O quadro tem "telas" vezes a altura visível e "colunas" vezes a largura */}
      <div
        className={`relative min-h-0 rounded-[20px] transition-colors duration-300 ${editando ? 'painel-editando' : ''}`}
        // zoom (e não transform: scale) muda o layout de verdade: as barras de rolagem acompanham, e o conteúdo dos widgets
        // diminui (ou cresce) junto com eles, como no Miro
        // (a porcentagem do pai já vem dividida pelo zoom: multiplicar de volta deixa o quadro com colunas × a largura real)
        style={
          {
          height: `${telas * 100 * zoom}%`,
          width: `${colunas * 100 * zoom}%`,
          zoom,
          '--z': zoom,
          } as React.CSSProperties
        }
      >
        {/* Fundo de pontos, como a área do Miro: aparece devagar ao entrar no modo livre */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-0 rounded-[20px] transition-opacity duration-1000 ${livre ? 'opacity-100' : 'opacity-0'}`}
          style={{ backgroundImage: 'radial-gradient(circle, rgb(100 116 139 / 0.3) 1.3px, transparent 1.3px)', backgroundSize: '32px 32px' }}
        />
        {guia.widgets.length === 0 && (
          <div
            className="absolute left-0 top-0 flex items-center justify-center rounded-[20px] border-2 border-dashed border-slate-300 text-sm text-slate-500"
            style={{ left: `${(origem.x / colunas) * 100}%`, top: `${(origem.y / telas) * 100}%`, height: `${100 / telas}%`, width: `${100 / colunas}%` }}
          >
            {t('guiaVazia')}
          </div>
        )}
        {/* Editando, linhas tracejadas marcam onde começa cada tela, abaixo e à direita */}
        {editando &&
          !livre &&
          Array.from({ length: telas - 1 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas de tela são sempre as mesmas, em ordem fixa
            <div key={`tela-${i + 2}`} aria-hidden className="pointer-events-none absolute inset-x-3 border-t border-dashed border-slate-400/60" style={{ top: `${((i + 1) / telas) * 100}%` }}>
              <span className="absolute -top-2.5 left-3 rounded-full bg-[var(--shell-canvas)] px-2 text-[11px] text-slate-500">{t('telaN')} {i + 2}</span>
            </div>
          ))}
        {editando &&
          !livre &&
          Array.from({ length: colunas - 1 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas de coluna são sempre as mesmas, em ordem fixa
            <div key={`coluna-${i + 2}`} aria-hidden className="pointer-events-none absolute inset-y-3 border-l border-dashed border-slate-400/60" style={{ left: `${((i + 1) / colunas) * 100}%` }}>
              <span className="absolute left-2 top-2 whitespace-nowrap rounded-full bg-[var(--shell-canvas)] px-2 text-[11px] text-slate-500">{t('arrasteParaCa')}</span>
            </div>
          ))}
        {guia.widgets.map((w) => (
          <ItemWidget
            key={w.id}
            w={w}
            guiaId={guiaId}
            telas={telas}
            colunas={colunas}
            origemX={origem.x}
            origemY={origem.y}
            editando={editando}
            arrastando={arrastandoId === w.id}
            livre={livre}
            selecionado={selecionado === w.id}
            alvo={ligacao?.sobre === w.id}
            selecionar={setSelecionado}
            ligar={ligar}
            iniciar={iniciar}
            registrar={registrar}
            rotulo={arrastandoId === w.id ? rotulo : undefined}
          />
        ))}
        <Conexoes
          widgets={deslocados}
          conexoes={guia.conexoes ?? []}
          larguraTela={tam.w}
          alturaTela={tam.h}
          ocultarDe={arrastandoId}
          selecionada={conexaoSel}
          aoSelecionar={setConexaoSel}
          aoApagar={(id) => {
            useGuiasStore.getState().desconectar(guiaId, id)
            setConexaoSel(null)
          }}
          rotuloApagar={t('apagarSeta')}
          emCurso={ligacao}
          zoom={zoom}
        />
      </div>
      {menu && <MenuSugestoes x={menu.x} y={menu.y} origem={menu.tipoDe} aoEscolher={criarDoMenu} aoFechar={() => setMenu(null)} />}
    </div>
  )
}

