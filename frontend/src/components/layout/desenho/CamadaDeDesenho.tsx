import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { toast } from 'sonner'
import { CURSOR_BORRACHA } from '../../../lib/cursorBorracha'
import {
  aceitaTextoDentro,
  areaDoTexto,
  quebrarTexto,
  ALCAS,
  type Alca,
  type Caixa,
  caixaDosPontos,
  centroDe,
  comPontos,
  dentroDaCaixa,
  type Elemento,
  ESTILO_PADRAO,
  esticar,
  FONTES,
  girar,
  idsDoGrupo,
  medirTexto,
  mover,
  novoId,
  type Ponto,
  redimensionarCaixa,
  redimensionarUm,
  uniao,
} from '../../../lib/desenho'
import { comprimirImagem } from '../../../stores/imagensStore'
import { type Ferramenta, useDesenhoStore, useDesenhoUi } from '../../../stores/desenhoStore'
import { COR_AUTO, Forma } from './Forma'

const VAZIO: Elemento[] = []
const FERRAMENTAS_DE_FORMA: Ferramenta[] = ['retangulo', 'losango', 'elipse', 'seta', 'linha', 'lapis']

/** Ações que a barra de ferramentas pede à camada (ela guarda o que é preciso para executá-las). */
export const acoesDoDesenho = {
  adicionarImagem: async (_arquivo: File) => {},
  exportarPng: async () => {},
}

interface Props {
  guiaId: string
  /** Onde, em px do quadro, fica o ponto (0, 0) do desenho: o desenho acompanha os widgets quando a origem muda */
  origem: { x: number; y: number }
  zoom: number
  rolagem: RefObject<HTMLDivElement | null>
}

/**
 * A camada de desenho do Modo livre: um SVG por cima do quadro, em px do quadro (o zoom do painel escala tudo junto).
 * Sem a ferramenta de seleção, ela pega o mouse inteiro (para desenhar); com ela, só os próprios elementos pegam,
 * e os widgets por baixo continuam clicáveis. Durante um gesto nada é gravado: o resultado vai para o store ao soltar.
 */
export function CamadaDeDesenho({ guiaId, origem, zoom, rolagem }: Props) {
  const guardados = useDesenhoStore((s) => s.porGuia[guiaId]) ?? VAZIO
  const [rascunho, setRascunho] = useState<Elemento[] | null>(null)
  const [marquee, setMarquee] = useState<Caixa | null>(null)
  const [apagando, setApagando] = useState<ReadonlySet<string>>(new Set())
  const { ferramenta, selecao, editandoTexto } = useDesenhoUi()
  const elementos = rascunho ?? guardados
  const svg = useRef<SVGSVGElement>(null)
  const caixaDeTexto = useRef<HTMLTextAreaElement>(null)
  const ultimoToque = useRef<{ id: string; t: number } | null>(null)
  const cancelouTexto = useRef(false)
  const agora = useRef({ guardados, elementos, zoom, origem, guiaId, rascunho })
  agora.current = { guardados, elementos, zoom, origem, guiaId, rascunho }

  // Trocar de guia (ou sair do Modo livre) volta para a seleção, sem nada selecionado
  // biome-ignore lint/correctness/useExhaustiveDependencies: reage à guia
  useEffect(() => {
    useDesenhoUi.getState().definir({ ferramenta: 'selecao', selecao: [], editandoTexto: null })
    setRascunho(null)
  }, [guiaId])

  const confirmar = useCallback((els: Elemento[]) => useDesenhoStore.getState().confirmar(agora.current.guiaId, els), [])
  const ui = () => useDesenhoUi.getState()
  /** Depois de criar algo: seleciona e, sem a trava, volta para a seleção */
  const concluir = (ids: string[]) => {
    // O botão da barra que escolheu a ferramenta fica com o foco; soltá-lo deixa Enter e a digitação irem para a forma
    if (document.activeElement instanceof HTMLButtonElement && document.activeElement.closest('[role="toolbar"]')) document.activeElement.blur()
    ui().definir({ selecao: ids, ...(ui().travada ? {} : { ferramenta: 'selecao' as Ferramenta }) })
  }

  /** Posição do mouse na área do desenho (já sem o zoom e sem a origem). */
  function paraMundo(clientX: number, clientY: number): Ponto {
    const r = svg.current?.getBoundingClientRect()
    const { zoom: z, origem: o } = agora.current
    return [((clientX - (r?.left ?? 0)) / z) - o.x, ((clientY - (r?.top ?? 0)) / z) - o.y]
  }

  /** Acompanha o mouse até soltar. */
  function arrastar(aoMover: (p: Ponto, ev: PointerEvent) => void, aoSoltar: (ev: PointerEvent) => void) {
    const mover_ = (ev: PointerEvent) => aoMover(paraMundo(ev.clientX, ev.clientY), ev)
    const fim = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', mover_)
      window.removeEventListener('pointerup', fim)
      window.removeEventListener('pointercancel', fim)
      aoSoltar(ev)
    }
    window.addEventListener('pointermove', mover_)
    window.addEventListener('pointerup', fim)
    window.addEventListener('pointercancel', fim)
  }

  function novoElemento(tipo: Elemento['tipo'], extra: Partial<Elemento> = {}): Elemento {
    const e = ui().estilo
    return { ...ESTILO_PADRAO, ...e, id: novoId(), tipo, x: 0, y: 0, w: 0, h: 0, angulo: 0, ...extra }
  }

  function aoPressionar(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return
    // Um clique durante a escrita só termina o texto (o pointerdown vem antes do blur: sem isto o texto novo apagaria o digitado)
    if (editandoTexto) {
      terminarTexto()
      return
    }
    const f = ui().ferramenta
    const alvo = e.target as Element
    const p = paraMundo(e.clientX, e.clientY)
    const base = agora.current.guardados

    if (f === 'mao') {
      const caixa = rolagem.current
      if (!caixa) return
      let x = e.clientX
      let y = e.clientY
      e.stopPropagation()
      e.preventDefault()
      arrastar(
        (_p, ev) => {
          caixa.scrollLeft -= ev.clientX - x
          caixa.scrollTop -= ev.clientY - y
          x = ev.clientX
          y = ev.clientY
        },
        () => {},
      )
      return
    }

    if (f === 'borracha') {
      e.stopPropagation()
      e.preventDefault()
      const marcados = new Set<string>()
      const apagar = (ev: { clientX: number; clientY: number }) => {
        const id = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-el]')?.getAttribute('data-el')
        if (!id) return
        for (const i of idsDoGrupo(base, id)) marcados.add(i)
        setApagando(new Set(marcados))
      }
      apagar(e)
      arrastar(
        (_p, ev) => apagar(ev),
        () => {
          if (marcados.size > 0) confirmar(base.filter((x) => !marcados.has(x.id)))
          setApagando(new Set())
          ui().definir({ selecao: [] })
        },
      )
      return
    }

    if (f === 'selecao') return aoPressionarNaSelecao(e, alvo, p)

    e.stopPropagation()
    e.preventDefault()

    if (f === 'texto') {
      const t = novoElemento('texto', { x: p[0], y: p[1], texto: '', ...medirTexto('', ui().estilo.tamanhoFonte) })
      setRascunho([...base, t])
      ui().definir({ editandoTexto: t.id, selecao: [] })
      return
    }

    if (f === 'imagem') return

    // formas, linhas e lápis
    const inicio = p
    const criado = novoElemento(f as Elemento['tipo'])
    const linear = f === 'seta' || f === 'linha' || f === 'lapis'
    let atual: Elemento = linear ? comPontos(criado, [inicio, inicio]) : { ...criado, x: inicio[0], y: inicio[1] }
    if (f === 'lapis') atual = comPontos(criado, [inicio])
    setRascunho([...base, atual])
    arrastar(
      (q) => {
        if (f === 'lapis') atual = comPontos(atual, [...(atual.pontos ?? []), q])
        else if (linear) atual = comPontos(atual, [inicio, q])
        else atual = { ...atual, x: Math.min(inicio[0], q[0]), y: Math.min(inicio[1], q[1]), w: Math.abs(q[0] - inicio[0]), h: Math.abs(q[1] - inicio[1]) }
        setRascunho([...base, atual])
      },
      () => {
        setRascunho(null)
        const caixa = linear ? caixaDosPontos(atual.pontos ?? []) : atual
        const grande = f === 'lapis' ? (atual.pontos?.length ?? 0) > 1 : Math.max(caixa.w, caixa.h) >= 4
        if (!grande) return
        confirmar([...base, atual])
        concluir([atual.id])
      },
    )
  }

  function aoPressionarNaSelecao(e: React.PointerEvent<SVGSVGElement>, alvo: Element, p: Ponto) {
    const base = agora.current.guardados
    const alca = alvo.closest('[data-alca]')?.getAttribute('data-alca')
    const gira = alvo.closest('[data-girar]')
    const idDoAlvo = alvo.closest('[data-el]')?.getAttribute('data-el')
    const ids = new Set(ui().selecao)
    const alvos = base.filter((x) => ids.has(x.id))

    if (alca !== null && alca !== undefined && alvos.length > 0) {
      e.stopPropagation()
      e.preventDefault()
      const a = ALCAS[Number(alca)] as Alca
      const caixaBase = uniao(alvos)
      let final: Elemento[] | null = null
      arrastar(
        (q) => {
          if (alvos.length === 1) final = base.map((x) => (x.id === alvos[0].id ? redimensionarUm(alvos[0], a, q) : x))
          else {
            const nova = redimensionarCaixa(caixaBase, a, q)
            final = base.map((x) => (ids.has(x.id) ? esticar(x, caixaBase, nova) : x))
          }
          setRascunho(final)
        },
        () => {
          setRascunho(null)
          if (final) confirmar(final)
        },
      )
      return
    }

    if (gira && alvos.length > 0) {
      e.stopPropagation()
      e.preventDefault()
      const c = alvos.length === 1 ? centroDe(alvos[0]) : centroDe(uniao(alvos))
      const ang0 = Math.atan2(p[1] - c[1], p[0] - c[0])
      let final: Elemento[] | null = null
      arrastar(
        (q) => {
          const delta = Math.atan2(q[1] - c[1], q[0] - c[0]) - ang0
          final = base.map((x) => (ids.has(x.id) ? girar(x, c, delta) : x))
          setRascunho(final)
        },
        () => {
          setRascunho(null)
          if (final) confirmar(final)
        },
      )
      return
    }

    if (idDoAlvo) {
      e.stopPropagation()
      e.preventDefault()
      // Toque: dois toques seguidos na mesma forma abrem a edição (o navegador nem sempre manda o duplo clique)
      if (e.pointerType !== 'mouse') {
        const antes = ultimoToque.current
        ultimoToque.current = { id: idDoAlvo, t: e.timeStamp }
        if (antes && antes.id === idDoAlvo && e.timeStamp - antes.t < 350) {
          ultimoToque.current = null
          editarTexto(idDoAlvo)
          return
        }
      }
      const grupo = new Set(idsDoGrupo(base, idDoAlvo))
      const emUso = ids.has(idDoAlvo) ? ids : grupo
      if (!ids.has(idDoAlvo)) ui().definir({ selecao: [...grupo] })
      let final: Elemento[] | null = null
      arrastar(
        (q) => {
          const dx = q[0] - p[0]
          const dy = q[1] - p[1]
          if (!final && Math.hypot(dx, dy) * agora.current.zoom < 3) return
          final = base.map((x) => (emUso.has(x.id) ? mover(x, dx, dy) : x))
          setRascunho(final)
        },
        () => {
          setRascunho(null)
          if (final) confirmar(final)
        },
      )
    }
  }

  /** Começa a editar o texto de um elemento: o texto solto ou o que fica dentro de uma forma. */
  function editarTexto(id: string | null | undefined, inicial?: string) {
    const el = agora.current.guardados.find((x) => x.id === id)
    if (ui().ferramenta !== 'selecao' || !el || (el.tipo !== 'texto' && !aceitaTextoDentro(el))) return
    // Digitar com a forma selecionada abre o editor já com a letra digitada (como no tldraw e no Miro)
    setRascunho(inicial && aceitaTextoDentro(el) ? agora.current.guardados.map((x) => (x.id === el.id ? { ...x, texto: `${x.texto ?? ''}${inicial}` } : x)) : agora.current.guardados)
    ui().definir({ editandoTexto: el.id, selecao: [] })
  }

  function aoDuploClique(e: React.MouseEvent<SVGSVGElement>) {
    editarTexto((e.target as Element).closest('[data-el]')?.getAttribute('data-el'))
  }

  // Enter com uma forma ou texto selecionado também abre a edição (fora de campos de texto e de janelas abertas)
  useEffect(() => {
    const abrir = (e: KeyboardEvent) => {
      const letra = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey
      if (e.key !== 'Enter' && !letra) return
      const { selecao: sel } = useDesenhoUi.getState()
      if (sel.length !== 1) return
      const alvo = e.target as Element | null
      // Botões e campos mantêm as teclas deles (acessibilidade); a barra perde o foco ao terminar uma forma, por isso aqui não atrapalha
      if (alvo?.closest('input, textarea, select, button, [contenteditable="true"]') || document.querySelector('[role="dialog"]')) return
      if (letra && !aceitaTextoDentro(agora.current.guardados.find((x) => x.id === sel[0]) ?? { tipo: 'imagem' })) return
      e.preventDefault()
      ;(document.activeElement as HTMLElement | null)?.blur()
      editarTexto(sel[0], letra ? e.key : undefined)
    }
    window.addEventListener('keydown', abrir)
    return () => window.removeEventListener('keydown', abrir)
    // biome-ignore lint/correctness/useExhaustiveDependencies: editarTexto lê o valor mais novo por agora.current
  }, [])

  // Selecionar com um retângulo, arrastando no fundo da área (onde não há widget nem desenho)
  useEffect(() => {
    const caixa = rolagem.current
    if (!caixa) return
    const aoPressionarNoFundo = (e: PointerEvent) => {
      if (e.button !== 0 || ui().ferramenta !== 'selecao') return
      if ((e.target as Element).closest('[data-widget],[data-desenho],button,input,textarea,select,a,[role="dialog"]')) return
      const inicio = paraMundo(e.clientX, e.clientY)
      ui().definir({ selecao: [] })
      let arrastou = false
      arrastar(
        (q) => {
          if (!arrastou && Math.hypot(q[0] - inicio[0], q[1] - inicio[1]) * agora.current.zoom < 4) return
          arrastou = true
          const cx = { x: Math.min(inicio[0], q[0]), y: Math.min(inicio[1], q[1]), w: Math.abs(q[0] - inicio[0]), h: Math.abs(q[1] - inicio[1]) }
          setMarquee(cx)
          ui().definir({ selecao: dentroDaCaixa(agora.current.guardados, cx).map((x) => x.id) })
        },
        () => setMarquee(null),
      )
    }
    caixa.addEventListener('pointerdown', aoPressionarNoFundo)
    return () => caixa.removeEventListener('pointerdown', aoPressionarNoFundo)
    // biome-ignore lint/correctness/useExhaustiveDependencies: os handlers leem o valor mais novo por agora.current
  }, [rolagem])

  // Backspace ou Delete apaga o que está selecionado (fora de campos de texto e de janelas abertas)
  useEffect(() => {
    const apagar = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      const { ferramenta: f, selecao: sel } = useDesenhoUi.getState()
      if (f !== 'selecao' || sel.length === 0) return
      if ((e.target as Element | null)?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('[role="dialog"]')) return
      e.preventDefault()
      const ids = new Set(sel)
      confirmar(agora.current.guardados.filter((x) => !ids.has(x.id)))
      useDesenhoUi.getState().definir({ selecao: [] })
    }
    window.addEventListener('keydown', apagar)
    return () => window.removeEventListener('keydown', apagar)
  }, [confirmar])

  // Imagens colam na área (a colagem de imagem é um evento do navegador, não um atalho nosso)
  useEffect(() => {
    const colar = (e: ClipboardEvent) => {
      if ((e.target as Element | null)?.closest('input, textarea, [contenteditable="true"]')) return
      const arquivo = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      if (!arquivo) return
      e.preventDefault()
      void acoesDoDesenho.adicionarImagem(arquivo)
    }
    window.addEventListener('paste', colar)
    return () => window.removeEventListener('paste', colar)
  }, [])

  // As ações que a barra de ferramentas pede
  useEffect(() => {
    acoesDoDesenho.adicionarImagem = async (arquivo) => {
      if (!arquivo.type.startsWith('image/')) {
        toast.error('Escolha um arquivo de imagem.')
        return
      }
      try {
        const src = await comprimirImagem(arquivo, 1200)
        const img = await new Promise<HTMLImageElement>((ok, erro) => {
          const i = new Image()
          i.onload = () => ok(i)
          i.onerror = erro
          i.src = src
        })
        const escala = Math.min(1, 360 / img.naturalWidth)
        const w = img.naturalWidth * escala
        const h = img.naturalHeight * escala
        const caixa = rolagem.current
        const { zoom: z, origem: o, guardados: lista } = agora.current
        const cx = caixa ? (caixa.scrollLeft + caixa.clientWidth / 2) / z - o.x : 0
        const cy = caixa ? (caixa.scrollTop + caixa.clientHeight / 2) / z - o.y : 0
        const el: Elemento = { ...ESTILO_PADRAO, id: novoId(), tipo: 'imagem', x: cx - w / 2, y: cy - h / 2, w, h, angulo: 0, src }
        confirmar([...lista, el])
        ui().definir({ selecao: [el.id], ferramenta: 'selecao' })
      } catch {
        toast.error('Não consegui abrir essa imagem.')
      }
    }
    acoesDoDesenho.exportarPng = async () => {
      const lista = agora.current.guardados
      if (lista.length === 0) {
        toast.message('Não há nada desenhado para exportar.')
        return
      }
      const caixa = uniao(lista)
      const margem = 24
      const css = getComputedStyle(document.documentElement)
      const tinta = css.getPropertyValue('--color-slate-900').trim() || '#0f172a'
      const fundo = (rolagem.current && getComputedStyle(rolagem.current).backgroundColor) || ''
      const fundoOpaco = fundo && fundo !== 'rgba(0, 0, 0, 0)' ? fundo : css.getPropertyValue('--shell-canvas').trim() || '#ffffff'
      const w = Math.ceil(caixa.w + margem * 2)
      const h = Math.ceil(caixa.h + margem * 2)
      const xml = renderToStaticMarkup(
        <svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Desenho exportado" width={w} height={h} viewBox={`${caixa.x - margem} ${caixa.y - margem} ${w} ${h}`}>
          <rect x={caixa.x - margem} y={caixa.y - margem} width={w} height={h} fill={fundoOpaco} />
          {lista.map((el) => (
            <Forma key={el.id} el={el} resolver={(c) => (c === 'auto' ? tinta : c)} />
          ))}
        </svg>,
      )
      try {
        const img = await new Promise<HTMLImageElement>((ok, erro) => {
          const i = new Image()
          i.onload = () => ok(i)
          i.onerror = erro
          i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`
        })
        const tela = document.createElement('canvas')
        tela.width = w * 2
        tela.height = h * 2
        const c2d = tela.getContext('2d')
        if (!c2d) throw new Error('sem canvas')
        c2d.scale(2, 2)
        c2d.drawImage(img, 0, 0, w, h)
        const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/png'))
        if (!blob) throw new Error('sem imagem')
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'desenho-handy.png'
        a.click()
        URL.revokeObjectURL(url)
      } catch {
        toast.error('Não consegui exportar a imagem.')
      }
    }
  }, [confirmar, rolagem])

  // Texto sendo escrito
  const emEdicao = editandoTexto ? elementos.find((x) => x.id === editandoTexto) : undefined
  function mudarTexto(valor: string) {
    if (!emEdicao) return
    // Texto dentro de forma não muda o tamanho da forma; o texto solto cresce com o que se escreve
    const m = aceitaTextoDentro(emEdicao) ? {} : medirTexto(valor, emEdicao.tamanhoFonte)
    setRascunho(elementos.map((x) => (x.id === emEdicao.id ? { ...x, texto: valor, ...m } : x)))
  }
  function terminarTexto() {
    const edit = agora.current.rascunho?.find((x) => x.id === editandoTexto)
    const antes = agora.current.guardados
    const cancelou = cancelouTexto.current
    cancelouTexto.current = false
    setRascunho(null)
    if (!edit) {
      ui().definir({ editandoTexto: null })
      return
    }
    if (aceitaTextoDentro(edit)) {
      // Forma: nunca é apagada por texto vazio; Esc descarta o que foi digitado
      const texto = cancelou ? undefined : (edit.texto ?? '').trim() ? edit.texto : ''
      const existia = antes.find((x) => x.id === edit.id)
      if (!cancelou && existia && (existia.texto ?? '') !== (texto ?? '')) confirmar(antes.map((x) => (x.id === edit.id ? { ...x, texto } : x)))
      ui().definir({ editandoTexto: null })
      concluir([edit.id])
      return
    }
    const vazio = !(edit.texto ?? '').trim()
    const existia = antes.find((x) => x.id === edit.id)
    if (vazio) {
      if (existia) confirmar(antes.filter((x) => x.id !== edit.id))
      ui().definir({ editandoTexto: null, selecao: [] })
    } else {
      if (!existia || existia.texto !== edit.texto) confirmar(existia ? antes.map((x) => (x.id === edit.id ? edit : x)) : [...antes, edit])
      ui().definir({ editandoTexto: null })
      concluir([edit.id])
    }
  }

  // O clique que cria o texto ainda mexe no foco: foca a caixa logo depois, com o cursor no fim
  useEffect(() => {
    if (!editandoTexto) return
    const t = setTimeout(() => {
      const c = caixaDeTexto.current
      c?.focus()
      c?.setSelectionRange(c.value.length, c.value.length)
    }, 30)
    return () => clearTimeout(t)
  }, [editandoTexto])

  const desenhando = ferramenta !== 'selecao'
  const cursor = ferramenta === 'mao' ? 'grab' : ferramenta === 'texto' ? 'text' : ferramenta === 'borracha' ? CURSOR_BORRACHA : FERRAMENTAS_DE_FORMA.includes(ferramenta) ? 'crosshair' : 'default'
  const alvos = elementos.filter((x) => selecao.includes(x.id))
  const hs = 9 / zoom

  return (
    <svg
      ref={svg}
      data-desenho
      role="img"
      aria-label="Desenho da área livre"
      className="absolute inset-0 z-20 size-full overflow-visible"
      style={{ pointerEvents: desenhando && ferramenta !== 'imagem' ? 'auto' : 'none', cursor, touchAction: desenhando ? 'none' : undefined }}
      onPointerDown={aoPressionar}
      onDoubleClick={aoDuploClique}
    >
      <g transform={`translate(${origem.x} ${origem.y})`}>
        {elementos.map((el) =>
          el.id === editandoTexto ? (
            // Forma em edição: continua desenhada, só sem o texto (a caixa de edição o mostra); o texto solto some até terminar
            aceitaTextoDentro(el) ? <Forma key={el.id} el={{ ...el, texto: '' }} zoom={zoom} /> : null
          ) : (
            <Forma key={el.id} el={el} ativo={ferramenta === 'selecao' || ferramenta === 'borracha'} apagando={apagando.has(el.id)} zoom={zoom} />
          ),
        )}

        {marquee && <rect x={marquee.x} y={marquee.y} width={marquee.w} height={marquee.h} fill="rgb(59 130 246 / 0.08)" stroke="#3b82f6" strokeWidth={1 / zoom} strokeDasharray={`${4 / zoom} ${3 / zoom}`} pointerEvents="none" />}

        {ferramenta === 'selecao' && !emEdicao && alvos.length > 0 && <Selecao alvos={alvos} hs={hs} zoom={zoom} />}

        {emEdicao && aceitaTextoDentro(emEdicao) && <EdicaoNaForma el={emEdicao} caixa={caixaDeTexto} aoMudar={mudarTexto} aoTerminar={terminarTexto} aoCancelar={() => { cancelouTexto.current = true }} />}

        {emEdicao && !aceitaTextoDentro(emEdicao) && (
          <foreignObject x={emEdicao.x} y={emEdicao.y} width={Math.max(emEdicao.w + 60, 180)} height={Math.max(emEdicao.h + 12, emEdicao.tamanhoFonte * 1.6)} style={{ overflow: 'visible', pointerEvents: 'auto' }}>
            <textarea
              ref={caixaDeTexto}
              aria-label="Texto do desenho"
              value={emEdicao.texto ?? ''}
              onChange={(e) => mudarTexto(e.target.value)}
              onBlur={terminarTexto}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.key === 'Escape' && (e.currentTarget as HTMLTextAreaElement).blur()}
              rows={1}
              spellCheck={false}
              style={{
                width: '100%',
                height: '100%',
                resize: 'none',
                overflow: 'hidden',
                background: 'transparent',
                border: 'none',
                outline: `1px dashed ${COR_AUTO}`,
                padding: 0,
                margin: 0,
                whiteSpace: 'pre',
                lineHeight: 1.3,
                color: COR_AUTO,
                fontSize: emEdicao.tamanhoFonte,
                fontFamily: FONTES[emEdicao.fonte],
                textAlign: emEdicao.alinhamento,
              }}
            />
          </foreignObject>
        )}
      </g>
    </svg>
  )
}

/**
 * Campo de edição do texto dentro da forma: cobre a forma (girando junto com ela), o texto fica centralizado e quebra
 * na mesma largura em que será desenhado. Enter confirma, Shift+Enter quebra a linha, Esc descarta, clicar fora confirma.
 */
function EdicaoNaForma({ el, caixa, aoMudar, aoTerminar, aoCancelar }: { el: Elemento; caixa: RefObject<HTMLTextAreaElement | null>; aoMudar: (v: string) => void; aoTerminar: () => void; aoCancelar: () => void }) {
  const area = areaDoTexto(el)
  const largura = Math.max(40, area.w)
  const linhas = Math.max(1, quebrarTexto(el.texto ?? '', largura, el.tamanhoFonte).length)
  const [cx, cy] = centroDe(el)
  // Foca assim que o campo aparece: quem abriu digitando já está escrevendo e não pode perder as primeiras letras
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao montar
  useEffect(() => {
    const c = caixa.current
    c?.focus()
    c?.setSelectionRange(c.value.length, c.value.length)
  }, [])
  return (
    <g transform={el.angulo ? `rotate(${(el.angulo * 180) / Math.PI} ${cx} ${cy})` : undefined}>
      <foreignObject x={el.x} y={el.y} width={el.w} height={el.h} style={{ overflow: 'visible', pointerEvents: 'auto' }}>
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <textarea
            ref={caixa}
            aria-label="Texto dentro da forma"
            value={el.texto ?? ''}
            rows={linhas}
            spellCheck={false}
            onChange={(e) => aoMudar(e.target.value)}
            onBlur={aoTerminar}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                aoCancelar()
                e.currentTarget.blur()
              } else if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
            style={{
              width: largura,
              height: linhas * el.tamanhoFonte * 1.3,
              resize: 'none',
              overflow: 'hidden',
              background: 'transparent',
              border: 'none',
              outline: `1px dashed ${COR_AUTO}`,
              padding: 0,
              margin: 0,
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
              lineHeight: 1.3,
              color: COR_AUTO,
              fontSize: el.tamanhoFonte,
              fontFamily: FONTES[el.fonte],
              textAlign: 'center',
            }}
          />
        </div>
      </foreignObject>
    </g>
  )
}

/** Moldura da seleção, com as 8 alças de tamanho e a de giro. Um elemento só (não linear) mantém o giro dele. */
function Selecao({ alvos, hs, zoom }: { alvos: Elemento[]; hs: number; zoom: number }) {
  const unico = alvos.length === 1 && !alvos[0].pontos ? alvos[0] : null
  const caixa: Caixa = unico ?? uniao(alvos)
  const angulo = unico?.angulo ?? 0
  const [cx, cy] = centroDe(caixa)
  const pos = (a: Alca): Ponto => [caixa.x + ((a[0] + 1) / 2) * caixa.w, caixa.y + ((a[1] + 1) / 2) * caixa.h]
  const folga = 4 / zoom
  return (
    <g transform={angulo ? `rotate(${(angulo * 180) / Math.PI} ${cx} ${cy})` : undefined} data-desenho>
      <rect x={caixa.x - folga} y={caixa.y - folga} width={caixa.w + folga * 2} height={caixa.h + folga * 2} fill="none" stroke="#3b82f6" strokeWidth={1.5 / zoom} pointerEvents="none" />
      <line x1={cx} y1={caixa.y - folga} x2={cx} y2={caixa.y - folga - 22 / zoom} stroke="#3b82f6" strokeWidth={1.5 / zoom} pointerEvents="none" />
      <circle data-girar cx={cx} cy={caixa.y - folga - 22 / zoom} r={hs * 0.65} fill="#fff" stroke="#3b82f6" strokeWidth={1.5 / zoom} style={{ cursor: 'grab', pointerEvents: 'auto' }} />
      {ALCAS.map((a, i) => {
        const [px, py] = pos(a)
        return <rect key={`${a[0]},${a[1]}`} data-alca={i} x={px - hs / 2 + a[0] * folga} y={py - hs / 2 + a[1] * folga} width={hs} height={hs} rx={hs * 0.25} fill="#fff" stroke="#3b82f6" strokeWidth={1.5 / zoom} style={{ cursor: cursorDaAlca(a, angulo), pointerEvents: 'auto' }} />
      })}
    </g>
  )
}

function cursorDaAlca(a: Alca, angulo: number): string {
  const base = Math.atan2(a[1], a[0]) + angulo
  const oitavo = ((Math.round((base / Math.PI) * 4) % 8) + 8) % 8
  return ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][oitavo % 4]
}
