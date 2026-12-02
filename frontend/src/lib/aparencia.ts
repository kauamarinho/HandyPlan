import { flushSync } from 'react-dom'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/*
 * Aparência do site e do Handy. É uma preferência do aparelho (como o tema claro/escuro do sistema),
 * então vale também na tela de login, antes de saber quem é o usuário.
 */

// ---------- Paletas do site ----------

type Escala = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900, string>

export interface Paleta {
  nome: string
  descricao: string
  escala: Escala
}

export const PALETAS = {
  azul: {
    nome: 'Azul Handy',
    descricao: 'O azul original',
    escala: { 50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8', 800: '#1e40af', 900: '#1e3a8a' },
  },
  indigo: {
    nome: 'Índigo',
    descricao: 'Azul profundo, quase roxo',
    escala: { 50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc', 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 800: '#3730a3', 900: '#312e81' },
  },
  violeta: {
    nome: 'Violeta',
    descricao: 'Criativo e calmo',
    escala: { 50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd', 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#4c1d95' },
  },
  rosa: {
    nome: 'Rosa',
    descricao: 'Vibrante e alegre',
    escala: { 50: '#fdf2f8', 100: '#fce7f3', 200: '#fbcfe8', 300: '#f9a8d4', 400: '#f472b6', 500: '#ec4899', 600: '#db2777', 700: '#be185d', 800: '#9d174d', 900: '#831843' },
  },
  coral: {
    nome: 'Coral',
    descricao: 'Quente, cor de pôr do sol',
    escala: { 50: '#fff1f2', 100: '#ffe4e6', 200: '#fecdd3', 300: '#fda4af', 400: '#fb7185', 500: '#f43f5e', 600: '#e11d48', 700: '#be123c', 800: '#9f1239', 900: '#881337' },
  },
  laranja: {
    nome: 'Laranja',
    descricao: 'Energia para a semana',
    escala: { 50: '#fff7ed', 100: '#ffedd5', 200: '#fed7aa', 300: '#fdba74', 400: '#fb923c', 500: '#f97316', 600: '#ea580c', 700: '#c2410c', 800: '#9a3412', 900: '#7c2d12' },
  },
  esmeralda: {
    nome: 'Esmeralda',
    descricao: 'Verde fresco e focado',
    escala: { 50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7', 400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b' },
  },
  oceano: {
    nome: 'Oceano',
    descricao: 'Azul-esverdeado sereno',
    escala: { 50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4', 400: '#2dd4bf', 500: '#14b8a6', 600: '#0d9488', 700: '#0f766e', 800: '#115e59', 900: '#134e4a' },
  },
  grafite: {
    nome: 'Grafite',
    descricao: 'Neutro e minimalista',
    escala: { 50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a' },
  },
  ceu: {
    nome: 'Céu',
    descricao: 'Azul claro e leve',
    escala: { 50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8', 500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1', 800: '#075985', 900: '#0c4a6e' },
  },
  ciano: {
    nome: 'Ciano',
    descricao: 'Frio e nítido',
    escala: { 50: '#ecfeff', 100: '#cffafe', 200: '#a5f3fc', 300: '#67e8f9', 400: '#22d3ee', 500: '#06b6d4', 600: '#0891b2', 700: '#0e7490', 800: '#155e75', 900: '#164e63' },
  },
  lima: {
    nome: 'Lima',
    descricao: 'Verde vivo e cítrico',
    escala: { 50: '#f7fee7', 100: '#ecfccb', 200: '#d9f99d', 300: '#bef264', 400: '#a3e635', 500: '#84cc16', 600: '#65a30d', 700: '#4d7c0f', 800: '#3f6212', 900: '#365314' },
  },
  ambar: {
    nome: 'Âmbar',
    descricao: 'Dourado quente',
    escala: { 50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d', 400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 700: '#b45309', 800: '#92400e', 900: '#78350f' },
  },
  vermelho: {
    nome: 'Vermelho',
    descricao: 'Forte e direto',
    escala: { 50: '#fef2f2', 100: '#fee2e2', 200: '#fecaca', 300: '#fca5a5', 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c', 800: '#991b1b', 900: '#7f1d1d' },
  },
  fucsia: {
    nome: 'Fúcsia',
    descricao: 'Magenta intenso',
    escala: { 50: '#fdf4ff', 100: '#fae8ff', 200: '#f5d0fe', 300: '#f0abfc', 400: '#e879f9', 500: '#d946ef', 600: '#c026d3', 700: '#a21caf', 800: '#86198f', 900: '#701a75' },
  },
  roxo: {
    nome: 'Roxo',
    descricao: 'Profundo e elegante',
    escala: { 50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc', 500: '#a855f7', 600: '#9333ea', 700: '#7e22ce', 800: '#6b21a8', 900: '#581c87' },
  },
  terra: {
    nome: 'Terra',
    descricao: 'Marrom acinzentado',
    escala: { 50: '#fafaf9', 100: '#f5f5f4', 200: '#e7e5e4', 300: '#d6d3d1', 400: '#a8a29e', 500: '#78716c', 600: '#57534e', 700: '#44403c', 800: '#292524', 900: '#1c1917' },
  },
} satisfies Record<string, Paleta>

export type PaletaId = keyof typeof PALETAS

// ---------- Fundo do site e dos widgets ----------

/** Superfícies: o fundo da página, dos widgets e os tons neutros. Os valores ficam no index.css ([data-superficie]). */
export const SUPERFICIES = {
  branco: { nome: 'Branco', modo: 'claro', pagina: '#ffffff', card: '#ffffff', borda: '#e2e8f0' },
  papel: { nome: 'Papel', modo: 'claro', pagina: '#f4efe6', card: '#fffcf6', borda: '#e7e5e4' },
  suave: { nome: 'Suave', modo: 'claro', pagina: 'var(--paleta-50)', card: '#ffffff', borda: 'var(--paleta-100)' },
  nevoa: { nome: 'Névoa', modo: 'claro', pagina: '#e9edf3', card: '#f8fafc', borda: '#d5dce6' },
  preto: { nome: 'Preto', modo: 'escuro', pagina: '#0d0d0d', card: '#161616', borda: '#2c2c2c' },
  meiaNoite: { nome: 'Meia-noite', modo: 'escuro', pagina: '#020617', card: '#0f172a', borda: '#1e2a47' },
  floresta: { nome: 'Floresta', modo: 'escuro', pagina: '#07110b', card: '#0f1a14', borda: '#1f3227' },
  vinho: { nome: 'Vinho', modo: 'escuro', pagina: '#12090c', card: '#1c1014', borda: '#362128' },
  cafe: { nome: 'Café', modo: 'escuro', pagina: '#0f0c0a', card: '#1a1512', borda: '#332a24' },
  tingido: { nome: 'Tingido', modo: 'escuro', pagina: 'color-mix(in oklab, var(--paleta-600) 10%, #070707)', card: 'color-mix(in oklab, var(--paleta-600) 14%, #111111)', borda: 'color-mix(in oklab, var(--paleta-600) 30%, #1a1a1a)' },
} as const
export type SuperficieId = keyof typeof SUPERFICIES
export type Modo = 'claro' | 'escuro'

// ---------- Botões ----------

export const ESTILOS_BOTAO = {
  solido: 'Sólido',
  degrade: 'Degradê',
  suave: 'Suave',
  contorno: 'Contorno',
  pilula: 'Pílula',
} as const
export type EstiloBotao = keyof typeof ESTILOS_BOTAO

// ---------- Cores dentro dos widgets (tarefas, eventos, gráficos) ----------

/**
 * Conjuntos de cores para as tarefas, eventos e gráficos. A tarefa guarda a cor "base" (lib/cores.ts, CORES);
 * cada conjunto troca a cor da mesma posição, então mudar o conjunto recolore tudo sem perder as escolhas.
 * O conjunto "destaque" é calculado a partir da paleta (tons de uma cor só).
 */
export const CONJUNTOS_CORES = {
  vibrante: { nome: 'Vibrante', cores: ['#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6', '#22c55e', '#84cc16', '#eab308', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#94a3b8'] },
  pastel: { nome: 'Pastel', cores: ['#93c5fd', '#7dd3fc', '#67e8f9', '#5eead4', '#86efac', '#bef264', '#fde047', '#fdba74', '#fca5a5', '#f9a8d4', '#d8b4fe', '#a5b4fc', '#cbd5e1'] },
  terroso: { nome: 'Terroso', cores: ['#4f6d8a', '#5b8fa8', '#4e8c8a', '#5f8f7b', '#6b8e4e', '#8d9a4b', '#c9a227', '#c9733a', '#b5523b', '#b5677d', '#8a6a9c', '#5f5f9e', '#8c8279'] },
  neon: { nome: 'Neon', cores: ['#2979ff', '#00b0ff', '#00e5ff', '#1de9b6', '#00e676', '#76ff03', '#ffd600', '#ff9100', '#ff1744', '#f50057', '#d500f9', '#651fff', '#b0bec5'] },
  profundo: { nome: 'Profundo', cores: ['#1e40af', '#0369a1', '#0e7490', '#0f766e', '#047857', '#4d7c0f', '#a16207', '#c2410c', '#b91c1c', '#be185d', '#7e22ce', '#4338ca', '#475569'] },
  destaque: { nome: 'Tons do destaque', cores: [] as string[] },
} as const
export type ConjuntoCoresId = keyof typeof CONJUNTOS_CORES

/** Quantas cores diferentes o conjunto "destaque" oferece (as outras posições repetem estas, só para os gráficos). */
export const TONS_DESTAQUE_DISTINTOS = 7

function hexParaHsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}

function hslParaHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l)
  const canal = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }
  return `#${canal(0)}${canal(8)}${canal(4)}`
}

/**
 * Sete cores bem diferentes entre si a partir da cor de destaque: três luminosidades no próprio matiz e duas
 * luminosidades em cada matiz vizinho (±45°). Destaque quase cinza não tem matiz para variar, então
 * ali as sete diferem só na luminosidade. Antes eram tons repetidos da escala, e várias bolinhas saíam iguais.
 */
export function tonsDoDestaque(paleta: PaletaId): string[] {
  const [h, s, l] = hexParaHsl(PALETAS[paleta].escala[600])
  if (s < 0.12) return [0.25, 0.34, 0.43, 0.52, 0.61, 0.7, 0.79].map((luz) => hslParaHex(h, s, luz))
  const sat = Math.max(s, 0.5)
  const matiz = (graus: number) => (h + graus + 360) % 360
  return [
    hslParaHex(h, sat, Math.min(l, 0.4)),
    hslParaHex(h, sat, 0.52),
    hslParaHex(h, sat, 0.68),
    hslParaHex(matiz(-45), sat, 0.4),
    hslParaHex(matiz(-45), sat, 0.62),
    hslParaHex(matiz(45), sat, 0.4),
    hslParaHex(matiz(45), sat, 0.62),
  ]
}

export function coresDoConjunto(id: ConjuntoCoresId, paleta: PaletaId): readonly string[] {
  if (id === 'destaque') {
    const tons = tonsDoDestaque(paleta)
    return CONJUNTOS_CORES.vibrante.cores.map((_, i) => tons[i % tons.length])
  }
  return CONJUNTOS_CORES[id].cores
}

// ---------- Aplicação no <html> ----------

/**
 * Aplica paleta, superfície e botões no <html>. As cores brand-* e blue-* seguem --paleta-*; os botões seguem --botao-*.
 * Superfícies que não são as padrão (branco/preto) gravam --sup-* e o atributo data-sup, que o index.css
 * transforma em fundo da página, cor dos widgets, bordas e tons neutros.
 */
export function aplicarAparencia(a: { paleta: PaletaId; superficie: SuperficieId; botaoPaleta: PaletaId | 'destaque'; botaoEstilo: EstiloBotao }) {
  const raiz = document.documentElement
  const destaque = PALETAS[a.paleta].escala
  for (const [t, hex] of Object.entries(destaque)) raiz.style.setProperty(`--paleta-${t}`, hex)
  const botao = PALETAS[a.botaoPaleta === 'destaque' ? a.paleta : a.botaoPaleta].escala
  for (const tom of [50, 100, 200, 300, 400, 500, 600, 700, 800] as const) raiz.style.setProperty(`--botao-${tom}`, botao[tom])
  raiz.dataset.botoes = a.botaoEstilo

  const sup = SUPERFICIES[a.superficie]
  if (a.superficie === 'branco' || a.superficie === 'preto') {
    delete raiz.dataset.sup
    for (const v of ['pagina', 'card', 'borda']) raiz.style.removeProperty(`--sup-${v}`)
  } else {
    raiz.dataset.sup = a.superficie
    raiz.style.setProperty('--sup-pagina', sup.pagina)
    raiz.style.setProperty('--sup-card', sup.card)
    raiz.style.setProperty('--sup-borda', sup.borda)
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', destaque[600])
}

// ---------- Personalização do Handy ----------

/** tipo: 0 sólido, 1 degradê (a em cima, b embaixo), 2 céu estrelado, 3 bolinhas */
export interface Fundo {
  nome: string
  tipo: 0 | 1 | 2 | 3
  a: string
  b: string
}

export const FUNDOS = {
  tema: { nome: 'Cor do tema', tipo: 0, a: '', b: '' },
  porDoSol: { nome: 'Pôr do sol', tipo: 1, a: '#ff8a4c', b: '#d6337a' },
  aurora: { nome: 'Aurora', tipo: 1, a: '#34d399', b: '#4f46e5' },
  algodao: { nome: 'Algodão-doce', tipo: 1, a: '#f9a8d4', b: '#93c5fd' },
  noite: { nome: 'Noite estrelada', tipo: 2, a: '#1e1b4b', b: '#020617' },
  menta: { nome: 'Menta', tipo: 3, a: '#34d399', b: '#059669' },
  limao: { nome: 'Limonada', tipo: 3, a: '#fde047', b: '#f59e0b' },
  grafite: { nome: 'Estúdio', tipo: 1, a: '#475569', b: '#0f172a' },
} satisfies Record<string, Fundo>
export type FundoId = keyof typeof FUNDOS

export const PELES = {
  branca: { nome: 'Luva branca', hex: '#eff0f5' },
  amarela: { nome: 'Amarela', hex: '#fde68a' },
  rosa: { nome: 'Rosa', hex: '#fbcfe8' },
  menta: { nome: 'Menta', hex: '#bbf7d0' },
  celeste: { nome: 'Celeste', hex: '#bae6fd' },
  lavanda: { nome: 'Lavanda', hex: '#ddd6fe' },
} as const
export type PeleId = keyof typeof PELES

export const ACESSORIOS = {
  gravata: 'Gravata-borboleta',
  oculos: 'Óculos',
  cachecol: 'Cachecol',
  cartola: 'Cartola',
} as const
export type AcessorioId = keyof typeof ACESSORIOS

/** Humor do Handy: muda olhos, boca e sobrancelhas (e, chorando, as lágrimas). valor = índice no shader. */
export const EXPRESSOES = {
  contente: { nome: 'Contente', valor: 0 },
  feliz: { nome: 'Feliz', valor: 1 },
  triste: { nome: 'Triste', valor: 2 },
  raiva: { nome: 'Com raiva', valor: 3 },
  chorando: { nome: 'Chorando', valor: 4 },
  surpreso: { nome: 'Surpreso', valor: 5 },
  apaixonado: { nome: 'Apaixonado', valor: 6 },
  sonolento: { nome: 'Sonolento', valor: 7 },
} as const
export type ExpressaoId = keyof typeof EXPRESSOES

export const SAPATOS = {
  descalco: { nome: 'Descalço', valor: 0, temCor: false },
  tenis: { nome: 'Tênis', valor: 1, temCor: true },
  botas: { nome: 'Botas', valor: 2, temCor: true },
  social: { nome: 'Sapato social', valor: 3, temCor: false },
  chinelo: { nome: 'Chinelo', valor: 4, temCor: true },
} as const
export type SapatoId = keyof typeof SAPATOS

export const CORES_ACESSORIO = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#1f2937'] as const

export interface VisualHandy {
  fundo: FundoId
  pele: PeleId
  acessorios: Record<AcessorioId, boolean>
  corAcessorio: string
  expressao: ExpressaoId
  sapato: SapatoId
  corSapato: string
}

export const VISUAL_PADRAO: VisualHandy = {
  fundo: 'tema',
  pele: 'branca',
  acessorios: { gravata: false, oculos: false, cachecol: false, cartola: false },
  corAcessorio: '#ef4444',
  expressao: 'contente',
  sapato: 'descalco',
  corSapato: '#3b82f6',
}

/** Cor de fundo (sólida, ou o topo do degradê) do Handy: usada também fora do canvas, para emendar sem costura. */
export function corDoFundo(visual: VisualHandy, paleta: PaletaId): string {
  const f = FUNDOS[visual.fundo]
  return f.tipo === 0 ? PALETAS[paleta].escala[600] : f.a
}

/** Cor escura o bastante para pedir letras brancas por cima (luminância percebida abaixo de ~60%). */
export function ehCorEscura(hex: string): boolean {
  const h = hex.replace('#', '')
  if (h.length !== 6) return false
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16))
  return (r * 299 + g * 587 + b * 114) / 1000 < 150
}

/** CSS equivalente ao fundo do render, para áreas ao redor do canvas. */
export function cssDoFundo(visual: VisualHandy, paleta: PaletaId): string {
  const f = FUNDOS[visual.fundo]
  return f.tipo === 0 ? `var(--paleta-600, ${PALETAS[paleta].escala[600]})` : `linear-gradient(${f.a}, ${f.b})`
}

/** Estrutura do app: barra lateral (padrão) ou barra de navegação no topo. */
export type Navegacao = 'topo' | 'lateral'
export type Idioma = 'pt' | 'en'

interface Estado {
  navegacao: Navegacao
  definirNavegacao: (n: Navegacao) => void
  /** Barra lateral recolhida (só ícones) */
  lateralRecolhida: boolean
  alternarLateral: () => void
  /** Barra lateral escondida por inteiro: só a mãozinha flutua sobre o painel, e clicar nela traz o menu de volta */
  lateralOculta: boolean
  alternarLateralOculta: () => void
  /** Com o menu escondido, para onde a mãozinha leva no próximo clique (ver avancarMao) */
  depoisDaMao: Navegacao
  idioma: Idioma
  definirIdioma: (i: Idioma) => void
  /** Alertas das tarefas de hoje no topo do painel */
  alertas: boolean
  definirAlertas: (v: boolean) => void
  paleta: PaletaId
  /** Uma superfície para cada modo: o botão de sol/lua alterna entre elas sem perder a escolha */
  superficieClara: SuperficieId
  superficieEscura: SuperficieId
  botaoPaleta: PaletaId | 'destaque'
  botaoEstilo: EstiloBotao
  coresWidgets: ConjuntoCoresId
  handy: VisualHandy
  definirSuperficie: (s: SuperficieId) => void
  definirBotao: (m: Partial<Pick<Estado, 'botaoPaleta' | 'botaoEstilo'>>) => void
  definirCoresWidgets: (c: ConjuntoCoresId) => void
  definirPaleta: (p: PaletaId) => void
  definirHandy: (mudanca: Partial<VisualHandy>) => void
  alternarAcessorio: (a: AcessorioId) => void
  restaurarHandy: () => void
}

export const useAparenciaStore = create<Estado>()(
  persist(
    (set) => ({
      navegacao: 'lateral',
      definirNavegacao: (navegacao) => set({ navegacao }),
      lateralRecolhida: false,
      alternarLateral: () => set((s) => ({ lateralRecolhida: !s.lateralRecolhida })),
      lateralOculta: false,
      alternarLateralOculta: () => set((s) => ({ lateralOculta: !s.lateralOculta })),
      depoisDaMao: 'topo',
      idioma: 'pt',
      definirIdioma: (idioma) => set({ idioma }),
      alertas: true,
      definirAlertas: (alertas) => set({ alertas }),
      paleta: 'azul',
      superficieClara: 'branco',
      superficieEscura: 'preto',
      botaoPaleta: 'destaque',
      botaoEstilo: 'solido',
      coresWidgets: 'vibrante',
      handy: VISUAL_PADRAO,
      definirSuperficie: (id) =>
        set(SUPERFICIES[id].modo === 'claro' ? { superficieClara: id } : { superficieEscura: id }),
      definirBotao: (m) => set(m),
      definirCoresWidgets: (coresWidgets) => set({ coresWidgets }),
      definirPaleta: (paleta) => set({ paleta }),
      definirHandy: (mudanca) => set((s) => ({ handy: { ...s.handy, ...mudanca } })),
      alternarAcessorio: (a) =>
        set((s) => ({ handy: { ...s.handy, acessorios: { ...s.handy.acessorios, [a]: !s.handy.acessorios[a] } } })),
      restaurarHandy: () => set({ handy: VISUAL_PADRAO }),
    }),
    {
      name: 'handyplan-aparencia',
      version: 1,
      // Ids que deixaram de existir voltam ao padrão, em vez de quebrar o render.
      // Só os campos listados são lidos: o que foi salvo e não existe mais (como a antiga tonalidade) é descartado.
      merge: (salvo, atual) => {
        const s = (salvo ?? {}) as Partial<Estado>
        const handy = { ...VISUAL_PADRAO, ...s.handy, acessorios: { ...VISUAL_PADRAO.acessorios, ...s.handy?.acessorios } }
        if (!(handy.fundo in FUNDOS)) handy.fundo = VISUAL_PADRAO.fundo
        if (!(handy.pele in PELES)) handy.pele = VISUAL_PADRAO.pele
        if (!(handy.expressao in EXPRESSOES)) handy.expressao = VISUAL_PADRAO.expressao
        if (!(handy.sapato in SAPATOS)) handy.sapato = VISUAL_PADRAO.sapato
        const valido = <T extends string>(v: unknown, opcoes: object, padrao: T): T =>
          typeof v === 'string' && v in opcoes ? (v as T) : padrao
        return {
          ...atual,
          navegacao: s.navegacao === 'topo' ? 'topo' : 'lateral',
          lateralRecolhida: s.lateralRecolhida === true,
          lateralOculta: s.lateralOculta === true,
          depoisDaMao: s.depoisDaMao === 'lateral' ? 'lateral' : 'topo',
          idioma: s.idioma === 'en' ? 'en' : 'pt',
          alertas: s.alertas !== false,
          paleta: valido(s.paleta, PALETAS, atual.paleta),
          superficieClara: valido(s.superficieClara, SUPERFICIES, atual.superficieClara),
          superficieEscura: valido(s.superficieEscura, SUPERFICIES, atual.superficieEscura),
          botaoPaleta: s.botaoPaleta === 'destaque' ? 'destaque' : valido(s.botaoPaleta, PALETAS, atual.botaoPaleta),
          botaoEstilo: valido(s.botaoEstilo, ESTILOS_BOTAO, atual.botaoEstilo),
          coresWidgets: valido(s.coresWidgets, CONJUNTOS_CORES, atual.coresWidgets),
          handy,
        }
      },
    },
  ),
)

// ---------- Conversões para o shader ----------

/** Hex sRGB para RGB linear (o shader trabalha em linear e aplica gama 2.2 na saída). */
export function linear(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 2.2) as [number, number, number]
}

/**
 * Troca entre barra lateral e barra no topo com animação: a barra "se transforma" na outra e o painel
 * principal acompanha, com a mesma curva e duração do recolher da barra lateral (View Transitions).
 * Navegadores sem suporte, ou com movimento reduzido, trocam na hora.
 */
export function trocarNavegacao(n: Navegacao) {
  const { navegacao } = useAparenciaStore.getState()
  if (n === navegacao) return
  transicionar({ navegacao: n, lateralOculta: false })
}

/** Aplica a mudança de estrutura dentro de uma View Transition (ou na hora, sem suporte ou com movimento reduzido). */
function transicionar(mudanca: Partial<Pick<Estado, 'navegacao' | 'lateralOculta' | 'depoisDaMao'>>) {
  const mudar = () => flushSync(() => useAparenciaStore.setState(mudanca))
  const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduzido || !document.startViewTransition) return mudar()
  document.startViewTransition(mudar)
}

/**
 * O clique na mãozinha anda num ciclo de três estados, e volta pelo mesmo caminho:
 * barra lateral → sem barra → barra no topo → sem barra → barra lateral → …
 * "Sem barra" lembra de onde veio (depoisDaMao) para seguir em frente.
 */
export function avancarMao() {
  const { navegacao, lateralOculta, depoisDaMao } = useAparenciaStore.getState()
  if (navegacao === 'topo') return transicionar({ navegacao: 'lateral', lateralOculta: true, depoisDaMao: 'lateral' })
  if (!lateralOculta) return useAparenciaStore.setState({ lateralOculta: true, depoisDaMao: 'topo' })
  if (depoisDaMao === 'topo') return transicionar({ navegacao: 'topo', lateralOculta: false })
  useAparenciaStore.setState({ lateralOculta: false })
}
