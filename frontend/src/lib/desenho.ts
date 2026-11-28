/**
 * Geometria e modelo do desenho do Modo livre (formas, setas, lápis, texto e imagens).
 * Tudo aqui é puro (sem React): o que dá para testar fica aqui, a tela só chama estas funções.
 */

export type Ponto = [number, number]

export type TipoElemento = 'retangulo' | 'losango' | 'elipse' | 'seta' | 'linha' | 'lapis' | 'texto' | 'imagem'
export type EstiloTraco = 'solido' | 'tracejado' | 'pontilhado'
export type Bordas = 'agudas' | 'arredondadas'
export type Fonte = 'normal' | 'codigo' | 'manuscrita'
export type Alinhamento = 'left' | 'center' | 'right'

export interface Estilo {
  /** 'auto' segue o tema (escuro no claro, claro no escuro) */
  traco: string
  preenchimento: string
  largura: number
  estiloTraco: EstiloTraco
  bordas: Bordas
  /** 0 a 100 */
  opacidade: number
  fonte: Fonte
  tamanhoFonte: number
  alinhamento: Alinhamento
}

export interface Elemento extends Estilo {
  id: string
  tipo: TipoElemento
  /** Posição e tamanho, em px da área livre. Nas linhas e no lápis, a caixa que envolve os pontos. */
  x: number
  y: number
  w: number
  h: number
  /** Giro em radianos, em volta do centro (nas linhas, o giro é aplicado direto nos pontos) */
  angulo: number
  /** Linhas, setas e lápis: pontos absolutos */
  pontos?: Ponto[]
  texto?: string
  /** Imagem: data URL */
  src?: string
  /** Elementos do mesmo grupo se selecionam e se movem juntos */
  grupo?: string
}

export const ESTILO_PADRAO: Estilo = {
  traco: 'auto',
  preenchimento: 'transparent',
  largura: 2,
  estiloTraco: 'solido',
  bordas: 'arredondadas',
  opacidade: 100,
  fonte: 'normal',
  tamanhoFonte: 20,
  alinhamento: 'left',
}

export const FONTES: Record<Fonte, string> = {
  normal: 'Inter, system-ui, sans-serif',
  codigo: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  manuscrita: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive',
}

export const LINEAR: ReadonlySet<TipoElemento> = new Set(['seta', 'linha', 'lapis'])
export const ehLinear = (e: Pick<Elemento, 'tipo'>) => LINEAR.has(e.tipo)

let contador = 0
export const novoId = () => `d${Date.now().toString(36)}${(contador++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

export interface Caixa {
  x: number
  y: number
  w: number
  h: number
}

export const centroDe = (c: Caixa): Ponto => [c.x + c.w / 2, c.y + c.h / 2]

/** Gira um ponto em volta de um centro. */
export function girarPonto(p: Ponto, c: Ponto, ang: number): Ponto {
  const cos = Math.cos(ang)
  const sin = Math.sin(ang)
  const dx = p[0] - c[0]
  const dy = p[1] - c[1]
  return [c[0] + dx * cos - dy * sin, c[1] + dx * sin + dy * cos]
}

/** Caixa que envolve os pontos. */
export function caixaDosPontos(pontos: Ponto[]): Caixa {
  if (pontos.length === 0) return { x: 0, y: 0, w: 0, h: 0 }
  let [x0, y0] = pontos[0]
  let x1 = x0
  let y1 = y0
  for (const [px, py] of pontos) {
    x0 = Math.min(x0, px)
    y0 = Math.min(y0, py)
    x1 = Math.max(x1, px)
    y1 = Math.max(y1, py)
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/** Cria uma linha, seta ou lápis a partir dos pontos (a caixa acompanha). */
export function comPontos(e: Elemento, pontos: Ponto[]): Elemento {
  return { ...e, pontos, ...caixaDosPontos(pontos), angulo: 0 }
}

/** Os 4 cantos de um elemento, já girados. */
export function cantos(e: Caixa & { angulo: number }): Ponto[] {
  const c = centroDe(e)
  const bruto: Ponto[] = [
    [e.x, e.y],
    [e.x + e.w, e.y],
    [e.x + e.w, e.y + e.h],
    [e.x, e.y + e.h],
  ]
  return e.angulo ? bruto.map((p) => girarPonto(p, c, e.angulo)) : bruto
}

/** Caixa alinhada aos eixos que envolve o elemento (considera o giro). */
export const caixaVisivel = (e: Elemento): Caixa => caixaDosPontos(cantos(e))

/** Caixa que envolve vários elementos. */
export function uniao(els: Elemento[]): Caixa {
  return caixaDosPontos(els.flatMap((e) => cantos({ ...caixaVisivel(e), angulo: 0 })))
}

export function caixasSeCruzam(a: Caixa, b: Caixa): boolean {
  return a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h
}

/** Elementos do retângulo de seleção (basta tocar). */
export const dentroDaCaixa = (els: Elemento[], caixa: Caixa) => els.filter((e) => caixasSeCruzam(caixaVisivel(e), caixa))

/** Move um elemento. */
export function mover(e: Elemento, dx: number, dy: number): Elemento {
  const base = { ...e, x: e.x + dx, y: e.y + dy }
  return e.pontos ? { ...base, pontos: e.pontos.map(([px, py]) => [px + dx, py + dy] as Ponto) } : base
}

/** Leva um elemento da caixa `de` para a caixa `para` (estica proporcionalmente, como num redimensionar em grupo). */
export function esticar(e: Elemento, de: Caixa, para: Caixa): Elemento {
  const sx = de.w === 0 ? 1 : para.w / de.w
  const sy = de.h === 0 ? 1 : para.h / de.h
  const mapX = (v: number) => para.x + (v - de.x) * sx
  const mapY = (v: number) => para.y + (v - de.y) * sy
  if (e.pontos) return comPontos(e, e.pontos.map(([px, py]) => [mapX(px), mapY(py)] as Ponto))
  // elemento girado dentro de um grupo: estica o centro e o tamanho (o giro continua o mesmo)
  const [cx, cy] = centroDe(e)
  const w = Math.max(1, e.w * sx)
  const h = Math.max(1, e.h * sy)
  return { ...e, w, h, x: mapX(cx) - w / 2, y: mapY(cy) - h / 2 }
}

/** Gira um elemento em volta de um centro (o dele mesmo ou o do grupo). */
export function girar(e: Elemento, centro: Ponto, delta: number): Elemento {
  if (e.pontos) return comPontos(e, e.pontos.map((p) => girarPonto(p, centro, delta)))
  const [cx, cy] = girarPonto(centroDe(e), centro, delta)
  return { ...e, x: cx - e.w / 2, y: cy - e.h / 2, angulo: e.angulo + delta }
}

/** Qual lado foi pegado: cada alça é um par (-1, 0 ou 1) nos dois eixos. */
export type Alca = [-1 | 0 | 1, -1 | 0 | 1]
export const ALCAS: Alca[] = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
]

/**
 * Nova caixa depois de arrastar uma alça até `ponto`, no sistema local da caixa (já desgirado):
 * o lado oposto fica parado. Tamanho mínimo de 4 px.
 */
export function redimensionarCaixa(caixa: Caixa, alca: Alca, ponto: Ponto): Caixa {
  let { x, y, w, h } = caixa
  const [ax, ay] = alca
  if (ax === 1) w = Math.max(4, ponto[0] - x)
  if (ax === -1) {
    const novo = Math.min(ponto[0], x + w - 4)
    w = x + w - novo
    x = novo
  }
  if (ay === 1) h = Math.max(4, ponto[1] - y)
  if (ay === -1) {
    const novo = Math.min(ponto[1], y + h - 4)
    h = y + h - novo
    y = novo
  }
  return { x, y, w, h }
}

/** Redimensiona um elemento só (girado ou não) arrastando uma alça até `ponto` (coordenadas da área). */
export function redimensionarUm(e: Elemento, alca: Alca, ponto: Ponto): Elemento {
  if (e.pontos) {
    return esticar(e, caixaDosPontos(e.pontos), redimensionarCaixa(caixaDosPontos(e.pontos), alca, ponto))
  }
  const c = centroDe(e)
  const local = girarPonto(ponto, c, -e.angulo)
  const nova = redimensionarCaixa(e, alca, local)
  // o centro novo, no sistema local, volta para a área girando pelo mesmo ângulo
  const [cx, cy] = girarPonto(centroDe(nova), c, e.angulo)
  return { ...e, w: nova.w, h: nova.h, x: cx - nova.w / 2, y: cy - nova.h / 2 }
}

/** Distância de um ponto a um segmento (para apagar e selecionar linhas). */
export function distanciaAoSegmento(p: Ponto, a: Ponto, b: Ponto): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const t = dx === 0 && dy === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

/** Tamanho aproximado de um texto (sem medir na tela): serve para a caixa de seleção. */
export function medirTexto(texto: string, tamanho: number): { w: number; h: number } {
  const linhas = texto.split('\n')
  const maior = Math.max(1, ...linhas.map((l) => l.length))
  return { w: Math.max(tamanho, maior * tamanho * 0.58), h: linhas.length * tamanho * 1.3 }
}

/** Formas que aceitam texto dentro (o texto fica no próprio elemento e acompanha mover, esticar e girar). */
export const aceitaTextoDentro = (e: Pick<Elemento, 'tipo'>) => e.tipo === 'retangulo' || e.tipo === 'losango' || e.tipo === 'elipse'

/** Área útil para o texto dentro da forma: o retângulo inscrito, com folga (no losango e na elipse sobra menos espaço). */
export function areaDoTexto(e: Pick<Elemento, 'tipo' | 'w' | 'h'>): { w: number; h: number } {
  const f = e.tipo === 'losango' ? 0.5 : e.tipo === 'elipse' ? 0.7 : 1
  const folga = e.tipo === 'retangulo' ? 16 : 0
  return { w: Math.max(0, e.w * f - folga), h: Math.max(0, e.h * f - folga) }
}

/** Quebra o texto em linhas que cabem na largura (por palavra; palavra maior que a linha é partida). Mesma medida de medirTexto. */
export function quebrarTexto(texto: string, largura: number, tamanho: number): string[] {
  const porLinha = Math.max(1, Math.floor(largura / (tamanho * 0.58)))
  const saida: string[] = []
  for (const paragrafo of texto.split('\n')) {
    let atual = ''
    for (let palavra of paragrafo.split(' ')) {
      while (palavra.length > porLinha) {
        if (atual) {
          saida.push(atual)
          atual = ''
        }
        saida.push(palavra.slice(0, porLinha))
        palavra = palavra.slice(porLinha)
      }
      const junto = atual ? `${atual} ${palavra}` : palavra
      if (junto.length <= porLinha) atual = junto
      else {
        saida.push(atual)
        atual = palavra
      }
    }
    saida.push(atual)
  }
  return saida
}

/** Pontas da seta: dois traços atrás da ponta final. */
export function pontasDaSeta(pontos: Ponto[], largura: number): Ponto[][] {
  if (pontos.length < 2) return []
  const fim = pontos[pontos.length - 1]
  // usa um ponto um pouco antes do fim para a direção, senão um tremido no final entorta a ponta
  let ant = pontos[pontos.length - 2]
  for (let i = pontos.length - 2; i >= 0; i--) {
    ant = pontos[i]
    if (Math.hypot(fim[0] - ant[0], fim[1] - ant[1]) > 8) break
  }
  const ang = Math.atan2(fim[1] - ant[1], fim[0] - ant[0])
  const tam = 10 + largura * 3
  return [-1, 1].map((lado) => [fim, [fim[0] - tam * Math.cos(ang + (lado * Math.PI) / 7), fim[1] - tam * Math.sin(ang + (lado * Math.PI) / 7)] as Ponto])
}

/** Caminho SVG suave por onde o lápis passou. */
export function caminhoDoLapis(pontos: Ponto[]): string {
  if (pontos.length === 0) return ''
  if (pontos.length === 1) return `M ${pontos[0][0]} ${pontos[0][1]} l 0.01 0`
  let d = `M ${pontos[0][0]} ${pontos[0][1]}`
  for (let i = 1; i < pontos.length - 1; i++) {
    const mx = (pontos[i][0] + pontos[i + 1][0]) / 2
    const my = (pontos[i][1] + pontos[i + 1][1]) / 2
    d += ` Q ${pontos[i][0]} ${pontos[i][1]} ${mx} ${my}`
  }
  const u = pontos[pontos.length - 1]
  return `${d} L ${u[0]} ${u[1]}`
}

/** Grupo: junta os elementos num grupo novo, ou desfaz o grupo. */
export function agrupar(els: Elemento[], ids: ReadonlySet<string>): Elemento[] {
  const g = novoId()
  return els.map((e) => (ids.has(e.id) ? { ...e, grupo: g } : e))
}
export function desagrupar(els: Elemento[], ids: ReadonlySet<string>): Elemento[] {
  return els.map((e) => (ids.has(e.id) && e.grupo ? { ...e, grupo: undefined } : e))
}

/** Os ids a selecionar ao tocar um elemento: o grupo inteiro dele. */
export function idsDoGrupo(els: Elemento[], id: string): string[] {
  const g = els.find((e) => e.id === id)?.grupo
  return g ? els.filter((e) => e.grupo === g).map((e) => e.id) : [id]
}

/** Ordem de empilhamento: o fim da lista fica por cima. */
export function paraFrente(els: Elemento[], ids: ReadonlySet<string>): Elemento[] {
  return [...els.filter((e) => !ids.has(e.id)), ...els.filter((e) => ids.has(e.id))]
}
export function paraTras(els: Elemento[], ids: ReadonlySet<string>): Elemento[] {
  return [...els.filter((e) => ids.has(e.id)), ...els.filter((e) => !ids.has(e.id))]
}

/** Copia os elementos com ids novos, um pouco deslocados (grupos copiados continuam grupos, mas novos). */
export function duplicar(els: Elemento[], ids: ReadonlySet<string>, desloc = 24): { todos: Elemento[]; novos: Elemento[] } {
  const grupos = new Map<string, string>()
  const novos = els
    .filter((e) => ids.has(e.id))
    .map((e) => {
      const copia = mover({ ...e, id: novoId() }, desloc, desloc)
      if (e.grupo) {
        if (!grupos.has(e.grupo)) grupos.set(e.grupo, novoId())
        copia.grupo = grupos.get(e.grupo)
      }
      return copia
    })
  return { todos: [...els, ...novos], novos }
}
