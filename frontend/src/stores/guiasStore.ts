import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Lado } from '../lib/conexoes'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import { semWidgetsDesconhecidos, type TipoWidget } from './tiposDeWidget'

/** Os modelos são descritos em células de uma grade 12x12, mas o layout guardado é livre: frações (0..1) do painel. */
export const COLS = 12
const LINHAS = 12

export type { TipoWidget }
export type ModeloId = 'branco' | 'inicio' | 'planejamento' | 'meuDia' | 'listas' | 'anotacoes' | 'handy' | 'catalogo' | 'texto' | 'imagem' | 'financas' | 'graficos' | 'codigo' | 'contatos'

/**
 * Posição e tamanho como fração do painel, sem encaixe em grade. x e w vão de 0 a 1 (a largura).
 * y e h são medidos em "telas": 1 = a altura visível do painel. Numa guia com mais de uma tela, y passa de 1.
 */
export interface Geometria {
  x: number
  y: number
  w: number
  h: number
}

export interface WidgetPos extends Geometria {
  id: string
  tipo: TipoWidget
  /** Opções iniciais do componente (ex.: grafico: 'rosca'); a pessoa pode trocar depois no próprio widget */
  opcoes?: Record<string, string>
}

/** Uma seta de um widget para outro (modo livre). */
export interface Conexao {
  id: string
  /** id do widget de onde a seta sai */
  de: string
  /** id do widget para onde ela aponta */
  para: string
  /** Lados onde a seta sai e chega; sem eles (setas antigas), vale o caminho mais curto */
  ladoDe?: Lado
  ladoPara?: Lado
}

export interface Guia {
  id: string
  nome: string
  modelo: ModeloId
  /** Guia fixada: não pode ser excluída por engano */
  fixada?: boolean
  /** Favorita: aparece também em "Favoritas", no topo da barra lateral */
  favorita?: boolean
  /** A ordem é a pilha: o último fica por cima. */
  widgets: WidgetPos[]
  /** Setas entre widgets, desenhadas no modo livre */
  conexoes?: Conexao[]
  /** Área livre: uma guia que é sempre uma área estilo Miro (zoom, setas, espaço em todos os lados) */
  livre?: boolean
  /** Guia comum que virou área livre pelo ícone Modo livre: desligar o modo devolve a guia para "Guias" */
  convertida?: boolean
}

/** Quantas telas os widgets da guia ocupam (no mínimo 1). A altura nunca é guardada: vem dos widgets. */
export function telasDe(guia: Pick<Guia, 'widgets'>): number {
  const ocupado = guia.widgets.reduce((m, w) => Math.max(m, w.y + w.h), 0)
  return Math.max(1, Math.ceil(ocupado - 0.02))
}

/**
 * Quantas telas os widgets ocupam na largura (no mínimo 1). Como no Miro, a guia pode crescer para a direita:
 * x e w continuam medidos em telas (1 = a largura visível), e x + w pode passar de 1.
 */
export function colunasDe(guia: Pick<Guia, 'widgets'>): number {
  const ocupado = guia.widgets.reduce((m, w) => Math.max(m, w.x + w.w), 0)
  return Math.max(1, Math.ceil(ocupado - 0.02))
}

interface Celulas {
  tipo: TipoWidget
  x: number
  y: number
  w: number
  h: number
  opcoes?: Record<string, string>
}

export const MODELOS: Record<ModeloId, { rotulo: string; descricao: string; widgets: Celulas[]; oculto?: boolean }> = {
  branco: { rotulo: 'Em branco', descricao: 'Comece do zero e adicione só o que quiser', widgets: [] },
  inicio: {
    rotulo: 'Início',
    descricao: 'Calendário, tarefas do dia, programação e tarefas da semana',
    widgets: [
      { tipo: 'calendario', x: 0, y: 0, w: 4, h: 6 },
      { tipo: 'programacao', x: 4, y: 0, w: 8, h: 6 },
      { tipo: 'tarefasDiarias', x: 0, y: 6, w: 4, h: 6 },
      { tipo: 'tarefasDiarias', x: 4, y: 6, w: 8, h: 6, opcoes: { periodo: 'semana' } },
    ],
  },
  planejamento: {
    rotulo: 'Planejamento',
    descricao: 'Programação da semana, lista de tarefas e calendário',
    widgets: [
      { tipo: 'programacao', x: 0, y: 0, w: 12, h: 6 },
      { tipo: 'tarefas', x: 0, y: 6, w: 7, h: 6 },
      { tipo: 'calendario', x: 7, y: 6, w: 5, h: 6 },
    ],
  },
  meuDia: {
    rotulo: 'Meu Dia',
    descricao: 'Tarefas de hoje ao lado da programação',
    widgets: [
      { tipo: 'tarefasDiarias', x: 0, y: 0, w: 4, h: 12 },
      { tipo: 'programacao', x: 4, y: 0, w: 8, h: 12 },
    ],
  },
  listas: {
    rotulo: 'Listas',
    descricao: 'Tarefas do dia, da semana e a lista completa',
    widgets: [
      { tipo: 'tarefasDiarias', x: 0, y: 0, w: 4, h: 12 },
      { tipo: 'tarefasDiarias', x: 4, y: 0, w: 8, h: 6, opcoes: { periodo: 'semana' } },
      { tipo: 'tarefas', x: 4, y: 6, w: 8, h: 6 },
    ],
  },
  // O Handy tem aba fixa própria: o modelo fica só para guias antigas, fora do "Nova guia"
  handy: {
    rotulo: 'Handy',
    descricao: 'O chat com o assistente de planejamento, sozinho na guia',
    oculto: true,
    widgets: [{ tipo: 'handy', x: 0, y: 0, w: 12, h: 12 }],
  },
  graficos: {
    rotulo: 'Gráficos',
    descricao: 'Todos os tipos de gráfico da sua agenda: colunas, barras, rosca, linha e radar',
    widgets: [
      { tipo: 'atividades', x: 0, y: 0, w: 6, h: 6, opcoes: { grafico: 'barras' } },
      { tipo: 'atividades', x: 6, y: 0, w: 6, h: 6, opcoes: { grafico: 'rosca' } },
      { tipo: 'diasAtivos', x: 0, y: 6, w: 4, h: 6, opcoes: { grafico: 'colunas' } },
      { tipo: 'diasAtivos', x: 4, y: 6, w: 4, h: 6, opcoes: { grafico: 'linha' } },
      { tipo: 'diasAtivos', x: 8, y: 6, w: 4, h: 6, opcoes: { grafico: 'radar' } },
      // abaixo da primeira tela: o painel rola
      { tipo: 'atividades', x: 0, y: 12, w: 6, h: 6, opcoes: { grafico: 'colunas' } },
      { tipo: 'tarefasSituacao', x: 6, y: 12, w: 6, h: 6, opcoes: { grafico: 'rosca' } },
    ],
  },
  // O widget Anotações saiu do catálogo: o modelo fica só para as guias antigas que o citam, fora do "Nova guia"
  anotacoes: { rotulo: 'Anotações', descricao: 'Modelo antigo', widgets: [], oculto: true },
  texto: {
    rotulo: 'Texto',
    descricao: 'Uma página de texto livre, com várias fontes, tamanhos e cores',
    widgets: [{ tipo: 'texto', x: 0, y: 0, w: 12, h: 12 }],
  },
  imagem: {
    rotulo: 'Imagem',
    descricao: 'Uma imagem sua: foto, quadro de metas, mapa, cronograma…',
    widgets: [{ tipo: 'imagem', x: 0, y: 0, w: 12, h: 12 }],
  },
  codigo: {
    rotulo: 'Programação',
    descricao: 'Um Code grande, com um texto e tópicos ao lado para anotar o que está estudando',
    widgets: [
      { tipo: 'codigo', x: 0, y: 0, w: 8, h: 12 },
      { tipo: 'texto', x: 8, y: 0, w: 4, h: 5 },
      { tipo: 'topicos', x: 8, y: 5, w: 4, h: 7 },
    ],
  },
  contatos: {
    rotulo: 'Contatos',
    descricao: 'A lista de contatos, uma pessoa em destaque e os compromissos de hoje',
    widgets: [
      { tipo: 'contato', x: 0, y: 0, w: 5, h: 12, opcoes: { modo: 'lista' } },
      { tipo: 'contato', x: 5, y: 0, w: 3, h: 7 },
      { tipo: 'eventos', x: 8, y: 0, w: 4, h: 12 },
    ],
  },
  financas: {
    rotulo: 'Finanças',
    descricao: 'Resumo do mês, lançamentos, despesas por categoria, fluxo de caixa e o gasto de hoje e da semana',
    widgets: [
      // O resumo é uma faixa baixa e larga; os outros ocupam o resto da primeira tela na mesma largura de 12 colunas
      { tipo: 'finResumo', x: 0, y: 0, w: 12, h: 3 },
      { tipo: 'finLancamentos', x: 0, y: 3, w: 5, h: 9 },
      { tipo: 'finCategorias', x: 5, y: 3, w: 7, h: 5 },
      { tipo: 'finFluxo', x: 5, y: 8, w: 7, h: 4 },
      // abaixo da primeira tela: o painel rola
      { tipo: 'finDia', x: 0, y: 12, w: 5, h: 6 },
      { tipo: 'finDia', x: 5, y: 12, w: 7, h: 6, opcoes: { periodo: 'semana' } },
    ],
  },
  catalogo: {
    rotulo: 'Catálogo',
    descricao: 'Todos os widgets lado a lado, para comparar e padronizar o visual',
    // grade 4x3 (3 colunas de 4 células, 4 linhas de 3 células): os 10 widgets disponíveis
    widgets: (
      ['calendario', 'programacao', 'tarefasDiarias', 'tarefasSituacao', 'atividades', 'diasAtivos', 'handy', 'eventos', 'codigo', 'tarefas'] as TipoWidget[]
    ).map((tipo, i) => ({ tipo, x: (i % 3) * 4, y: Math.floor(i / 3) * 3, w: 4, h: 3 })),
  },
}

/** Widgets antigos de um período só -> o widget unificado e o período que mostravam (migração v8). */
const ANTIGOS: Record<string, { tipo: TipoWidget; periodo: string }> = {
  tarefasSemanais: { tipo: 'tarefasDiarias', periodo: 'semana' },
  finSemana: { tipo: 'finDia', periodo: 'semana' },
  finMes: { tipo: 'finDia', periodo: 'mes' },
}

export function unificarPeriodo(w: WidgetPos): WidgetPos {
  const novo = ANTIGOS[w.tipo]
  return novo ? { ...w, tipo: novo.tipo, opcoes: { ...w.opcoes, periodo: novo.periodo } } : w
}

/** Os modelos oferecidos em "Nova guia" (sem os que ficaram só para guias antigas). */
export const MODELOS_VISIVEIS = (Object.keys(MODELOS) as ModeloId[]).filter((id) => !MODELOS[id].oculto)

export const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

const doModelo = (modelo: ModeloId): WidgetPos[] =>
  MODELOS[modelo].widgets.map((c) => ({
    id: novoId(),
    tipo: c.tipo,
    x: c.x / COLS,
    y: c.y / LINHAS,
    w: c.w / COLS,
    h: c.h / LINHAS,
    ...(c.opcoes ? { opcoes: c.opcoes } : {}),
  }))

const novaGuia = (nome: string, modelo: ModeloId): Guia => ({ id: novoId(), nome, modelo, widgets: doModelo(modelo) })

export const LIMITE = { minW: 0.1, minH: 0.12 }

/**
 * Primeiro espaço vazio da guia (de cima para baixo, da esquerda para a direita) onde cabe um item de w x h
 * células, procurando nas telas que a guia já tem. Devolve a geometria em frações, ou null.
 */
function espacoLivre(widgets: Geometria[], w: number, h: number, telas: number): Geometria | null {
  const ocupa = (x: number, y: number, cw: number, ch: number) =>
    widgets.some((o) => {
      const [ox, oy, ow, oh] = [o.x * COLS, o.y * LINHAS, o.w * COLS, o.h * LINHAS]
      const folga = 0.05 // tolera arredondamentos das frações
      return x < ox + ow - folga && x + cw > ox + folga && y < oy + oh - folga && y + ch > oy + folga
    })
  for (let y = 0; y + h <= LINHAS * telas; y++) {
    for (let x = 0; x + w <= COLS; x++) {
      if (!ocupa(x, y, w, h)) return { x: x / COLS, y: y / LINHAS, w: w / COLS, h: h / LINHAS }
    }
  }
  return null
}

export type Tema = 'claro' | 'escuro'

export interface GuiaNaLixeira extends Guia {
  /** ISO: quando foi excluída */
  excluidaEm: string
}

export const DIAS_NA_LIXEIRA = 30
const recentes = (l: GuiaNaLixeira[]) => l.filter((g) => Date.now() - Date.parse(g.excluidaEm) < DIAS_NA_LIXEIRA * 864e5)

interface Estado {
  guias: Guia[]
  ativa: string
  tema: Tema
  editando: boolean
  definirAtiva: (id: string) => void
  alternarTema: () => void
  definirEdicao: (v: boolean) => void
  /** Aplica a geometria e leva o widget para a frente (fim da pilha). */
  definirGeometria: (guiaId: string, id: string, g: Geometria) => void
  removerWidget: (guiaId: string, id: string) => void
  /** Liga um widget a outro com uma seta (ignora ligar a si mesmo e setas repetidas). */
  conectar: (guiaId: string, de: string, para: string, ladoDe?: Lado, ladoPara?: Lado) => void
  desconectar: (guiaId: string, conexaoId: string) => void
  /** Cria um widget numa posição (em telas, canto superior esquerdo) e devolve o id. w e h em células, como adicionarWidget. */
  adicionarWidgetEm: (guiaId: string, tipo: TipoWidget, w: number, h: number, x: number, y: number) => string | null
  /**
   * Coloca o widget no primeiro espaço livre, no tamanho sugerido. Se a guia estiver cheia, ela ganha mais uma tela
   * abaixo e o widget vai para lá. Devolve o id do widget novo e se foi preciso aumentar a guia.
   */
  adicionarWidget: (guiaId: string, tipo: TipoWidget, w: number, h: number) => { id: string; abaixo: boolean } | null
  restaurarGuia: (guiaId: string) => void
  criarGuia: (nome: string, modelo: ModeloId) => void
  /** Cria uma área livre, já com um widget Texto, e a abre. */
  criarAreaLivre: () => void
  /** Liga ou desliga o modo livre de uma guia comum: ligado, ela vai para "Modo livre"; desligado, volta para "Guias". Não mexe nas áreas livres de nascença. */
  definirModoLivre: (guiaId: string, ligado: boolean) => void
  /** Leva a guia para a seção Guias ou Modo livre, na posição antes de `antesDe` (sem ele, no fim da seção) */
  moverParaSecao: (guiaId: string, livre: boolean, antesDe?: string | null) => void
  renomearGuia: (guiaId: string, nome: string) => void
  excluirGuia: (guiaId: string) => void
  /** Fixa ou solta a guia (fixada não é excluída) */
  alternarFixada: (guiaId: string) => void
  alternarFavorita: (guiaId: string) => void
  /** Guias excluídas, da mais recente para a mais antiga; saem sozinhas depois de DIAS_NA_LIXEIRA */
  lixeira: GuiaNaLixeira[]
  restaurarDaLixeira: (guiaId: string) => void
  apagarDaLixeira: (guiaId: string) => void
  esvaziarLixeira: () => void
  /** Nova ordem das guias (ids na ordem desejada) */
  reordenarGuias: (ids: string[]) => void
  /** Move uma guia uma posição para a esquerda (-1) ou direita (+1) */
  moverGuia: (guiaId: string, delta: -1 | 1) => void
}

const temaDoSistema = (): Tema =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'

// Guias de quem abre o app pela primeira vez. Os outros modelos (Início, Listas, Catálogo…) continuam em "Nova guia".
// O Handy não é guia: ele tem a própria aba fixa na barra lateral (página "Handy").
const guiasIniciais = () => [novaGuia('Planejamento', 'planejamento'), novaGuia('Finanças', 'financas'), novaGuia('Gráficos', 'graficos'), novaGuia('Notas', 'texto')]

/** O Texto inicial de uma área livre é um bloco menor, para sobrar área em volta (o modelo Texto ocupa a tela toda). */
const blocoDaAreaLivre = (widgets: WidgetPos[]): WidgetPos[] => widgets.map((w) => ({ ...w, w: 0.4, h: 0.45 }))

export const useGuiasStore = create<Estado>()(
  persist(
    (set, get) => {
      const guias = guiasIniciais()
      return {
        guias,
        ativa: guias[0].id,
        tema: temaDoSistema(),
        editando: false,
        definirAtiva: (id) => set({ ativa: id }),
        alternarTema: () => set((s) => ({ tema: s.tema === 'claro' ? 'escuro' : 'claro' })),
        definirEdicao: (v) => set({ editando: v }),
        definirGeometria: (guiaId, id, g) =>
          set((s) => ({
            guias: s.guias.map((gu) => {
              if (gu.id !== guiaId) return gu
              const alvo = gu.widgets.find((w) => w.id === id)
              if (!alvo) return gu
              return { ...gu, widgets: [...gu.widgets.filter((w) => w.id !== id), { ...alvo, ...g }] }
            }),
          })),
        removerWidget: (guiaId, id) =>
          set((s) => ({
            guias: s.guias.map((g) =>
              g.id === guiaId ? { ...g, widgets: g.widgets.filter((w) => w.id !== id), conexoes: g.conexoes?.filter((c) => c.de !== id && c.para !== id) } : g,
            ),
          })),
        conectar: (guiaId, de, para, ladoDe, ladoPara) =>
          set((s) => ({
            guias: s.guias.map((g) => {
              if (g.id !== guiaId || de === para) return g
              const existe = (g.conexoes ?? []).some((c) => c.de === de && c.para === para)
              const validos = g.widgets.some((w) => w.id === de) && g.widgets.some((w) => w.id === para)
              return existe || !validos ? g : { ...g, conexoes: [...(g.conexoes ?? []), { id: novoId(), de, para, ladoDe, ladoPara }] }
            }),
          })),
        desconectar: (guiaId, conexaoId) =>
          set((s) => ({ guias: s.guias.map((g) => (g.id === guiaId ? { ...g, conexoes: g.conexoes?.filter((c) => c.id !== conexaoId) } : g)) })),
        adicionarWidgetEm: (guiaId, tipo, w, h, x, y) => {
          if (!get().guias.some((g) => g.id === guiaId)) return null
          const novo: WidgetPos = { id: novoId(), tipo, x: Math.max(0, x), y: Math.max(0, y), w: w / COLS, h: h / LINHAS }
          set((s) => ({ guias: s.guias.map((g) => (g.id === guiaId ? { ...g, widgets: [...g.widgets, novo] } : g)) }))
          return novo.id
        },
        adicionarWidget: (guiaId, tipo, w, h) => {
          const guia = get().guias.find((g) => g.id === guiaId)
          if (!guia) return null
          // Nunca por cima dos outros: sem espaço nas telas que existem, a guia cresce uma tela para baixo
          const telas = telasDe(guia)
          let vaga = espacoLivre(guia.widgets, w, h, telas)
          const abaixo = !vaga
          if (!vaga) vaga = espacoLivre(guia.widgets, w, h, telas + 1) ?? { x: 0, y: telas, w: w / COLS, h: h / LINHAS }
          const novo: WidgetPos = { id: novoId(), tipo, ...vaga }
          set((s) => ({ guias: s.guias.map((g) => (g.id === guiaId ? { ...g, widgets: [...g.widgets, novo] } : g)) }))
          return { id: novo.id, abaixo }
        },
        restaurarGuia: (guiaId) =>
          set((s) => ({ guias: s.guias.map((g) => (g.id === guiaId ? { ...g, widgets: g.livre && !g.convertida ? blocoDaAreaLivre(doModelo(g.modelo)) : doModelo(g.modelo), conexoes: [] } : g)) })),
        criarGuia: (nome, modelo) => {
          const g = novaGuia(nome.trim() || MODELOS[modelo].rotulo, modelo)
          set((s) => ({ guias: [...s.guias, g], ativa: g.id, editando: modelo === 'branco' }))
        },
        criarAreaLivre: () => {
          const n = get().guias.filter((g) => g.livre).length + 1
          const base = novaGuia(`Área livre ${n}`, 'texto')
          const g = { ...base, livre: true, widgets: blocoDaAreaLivre(base.widgets) }
          set((s) => ({ guias: [...s.guias, g], ativa: g.id, editando: false }))
        },
        definirModoLivre: (guiaId, ligado) =>
          set((s) => ({
            guias: s.guias.map((g) => {
              if (g.id !== guiaId || (g.livre && !g.convertida)) return g
              const { convertida: _, ...resto } = g
              return ligado ? { ...resto, livre: true, convertida: true } : { ...resto, livre: undefined }
            }),
          })),
        moverParaSecao: (guiaId, livre, antesDe = null) =>
          set((s) => {
            const g = s.guias.find((x) => x.id === guiaId)
            if (!g || !!g.livre === livre) return s
            const { convertida: _, ...resto } = g
            // Das Guias para o Modo livre a guia vira "convertida" (volta ao normal ao sair); uma área livre que vai para as Guias vira guia comum
            const nova: Guia = livre ? { ...resto, livre: true, convertida: true } : { ...resto, livre: undefined }
            const sem = s.guias.filter((x) => x.id !== guiaId)
            const i = antesDe ? sem.findIndex((x) => x.id === antesDe) : -1
            return { guias: i >= 0 ? [...sem.slice(0, i), nova, ...sem.slice(i)] : [...sem, nova] }
          }),
        renomearGuia: (guiaId, nome) =>
          set((s) => ({ guias: s.guias.map((g) => (g.id === guiaId ? { ...g, nome } : g)) })),
        reordenarGuias: (ids) =>
          set((s) => {
            const porId = new Map(s.guias.map((g) => [g.id, g]))
            const novas = ids.flatMap((id) => porId.get(id) ?? [])
            return novas.length === s.guias.length ? { guias: novas } : s
          }),
        moverGuia: (guiaId, delta) =>
          set((s) => {
            const i = s.guias.findIndex((g) => g.id === guiaId)
            const j = i + delta
            if (i < 0 || j < 0 || j >= s.guias.length) return s
            const guias = [...s.guias]
            ;[guias[i], guias[j]] = [guias[j], guias[i]]
            return { guias }
          }),
        alternarFixada: (guiaId) => set((s) => ({ guias: s.guias.map((g) => (g.id === guiaId ? { ...g, fixada: !g.fixada } : g)) })),
        alternarFavorita: (guiaId) => set((s) => ({ guias: s.guias.map((g) => (g.id === guiaId ? { ...g, favorita: !g.favorita } : g)) })),
        // Excluir manda para a lixeira (com os widgets): dá para restaurar por DIAS_NA_LIXEIRA dias
        excluirGuia: (guiaId) =>
          set((s) => {
            const alvo = s.guias.find((g) => g.id === guiaId)
            if (!alvo || s.guias.length <= 1 || alvo.fixada) return s
            const restantes = s.guias.filter((g) => g.id !== guiaId)
            return {
              guias: restantes,
              ativa: s.ativa === guiaId ? restantes[0].id : s.ativa,
              lixeira: [{ ...alvo, excluidaEm: new Date().toISOString() }, ...recentes(s.lixeira)],
            }
          }),
        lixeira: [],
        restaurarDaLixeira: (guiaId) =>
          set((s) => {
            const alvo = s.lixeira.find((g) => g.id === guiaId)
            if (!alvo) return s
            const { excluidaEm: _, ...guia } = alvo
            return { guias: [...s.guias, guia], ativa: guia.id, lixeira: recentes(s.lixeira.filter((g) => g.id !== guiaId)) }
          }),
        apagarDaLixeira: (guiaId) => set((s) => ({ lixeira: recentes(s.lixeira.filter((g) => g.id !== guiaId)) })),
        esvaziarLixeira: () => set({ lixeira: [] }),
      }
    },
    {
      name: 'handyplan-guias',
      storage: armazenamentoDoUsuario,
      skipHydration: true,
      version: 13,
      partialize: (s) => ({ guias: s.guias, ativa: s.ativa, tema: s.tema, lixeira: recentes(s.lixeira) }),
      // Widgets de um tipo que não existe mais (removido do app) são ignorados: a guia carrega sem eles, em vez de quebrar
      merge: (salvo, atual) => {
        const s = (salvo ?? {}) as Partial<Pick<Estado, 'guias' | 'lixeira'>>
        return {
          ...atual,
          ...s,
          guias: Array.isArray(s.guias) ? semWidgetsDesconhecidos(s.guias) : atual.guias,
          lixeira: Array.isArray(s.lixeira) ? semWidgetsDesconhecidos(s.lixeira) : atual.lixeira,
        }
      },
      // v1 guardava células inteiras da grade 12x12; v2 guarda frações do painel e ganhou a guia Anotações; v3 ganhou a guia Handy; v4 ganhou a guia Catálogo.
      migrate: (persistido, versao) => {
        const p = persistido as { guias: Guia[]; ativa: string; tema: Tema }
        if (versao < 13) {
          // v13: os agentes deixaram de ser um widget por agente; sobra um widget só ("agentes"), com os agentes do usuário dentro
          p.guias = p.guias.map((g) => ({ ...g, widgets: g.widgets.filter((w) => !(w.tipo as string).startsWith('agente-')) }))
        }
        if (versao < 2) {
          p.guias = p.guias.map((g) => ({
            ...g,
            widgets: g.widgets.map((w) => ({ ...w, x: w.x / COLS, y: w.y / LINHAS, w: w.w / COLS, h: w.h / LINHAS })),
          }))
          if (!p.guias.some((g) => g.modelo === 'anotacoes')) p.guias.push(novaGuia('Anotações', 'anotacoes'))
        }
        if (versao < 3 && !p.guias.some((g) => g.modelo === 'handy')) p.guias.push(novaGuia('Handy', 'handy'))
        if (versao < 4 && !p.guias.some((g) => g.modelo === 'catalogo')) p.guias.push(novaGuia('Catálogo', 'catalogo'))
        // v5 ganhou a guia Finanças
        if (versao < 5 && !p.guias.some((g) => g.modelo === 'financas')) p.guias.push(novaGuia('Finanças', 'financas'))
        if (versao < 6) {
          // v6: as guias padrão passam a ser Planejamento, Anotações, Handy (sozinho), Finanças e Gráficos.
          // Saem só as que ainda têm o nome do modelo original (Início, Listas, Catálogo): guias criadas e renomeadas ficam.
          const saem: ModeloId[] = ['inicio', 'listas', 'catalogo']
          p.guias = p.guias.filter((g) => !(saem.includes(g.modelo) && g.nome === MODELOS[g.modelo].rotulo))
          // O Handy fica sozinho; o que era dashboard de atividades vai para a guia Gráficos
          p.guias = p.guias.map((g) => (g.modelo === 'handy' ? { ...g, widgets: doModelo('handy') } : g))
          if (!p.guias.some((g) => g.modelo === 'graficos')) p.guias.push(novaGuia('Gráficos', 'graficos'))
          // Finanças ganha o gasto de hoje e da semana, numa tela abaixo do que já estava lá
          p.guias = p.guias.map((g) => {
            if (g.modelo !== 'financas' || g.widgets.some((w) => w.tipo === 'finDia' || (w.tipo as string) === 'finSemana')) return g
            const y = telasDe(g)
            return { ...g, widgets: [...g.widgets, { id: novoId(), tipo: 'finDia' as const, x: 0, y, w: 5 / COLS, h: 6 / LINHAS }, { id: novoId(), tipo: 'finDia' as const, x: 5 / COLS, y, w: 7 / COLS, h: 6 / LINHAS, opcoes: { periodo: 'semana' } }] }
          })
          if (!p.guias.some((g) => g.id === p.ativa)) p.ativa = p.guias[0]?.id ?? p.ativa
        }
        if (versao < 7) {
          // v7: só Planejamento, Handy, Finanças e Gráficos. Saem também Anotações, Imagem, Texto e "Em branco" que
          // ainda têm o nome do modelo (as anotações em si continuam guardadas, só a guia sai).
          const saem: ModeloId[] = ['anotacoes', 'imagem', 'texto', 'branco', 'inicio', 'listas', 'catalogo']
          p.guias = p.guias.filter((g) => !(saem.includes(g.modelo) && g.nome === MODELOS[g.modelo].rotulo))
          // A guia Gráficos que ainda tem só os dois gráficos antigos ganha todos os tipos
          p.guias = p.guias.map((g) => {
            const tipos = g.widgets.map((w) => w.tipo).sort().join()
            return g.modelo === 'graficos' && tipos === 'atividades,diasAtivos' ? { ...g, widgets: doModelo('graficos') } : g
          })
          if (p.guias.length === 0) p.guias = guiasIniciais()
          if (!p.guias.some((g) => g.id === p.ativa)) p.ativa = p.guias[0].id
        }
        if (versao < 8) {
          // v8: dia, semana e mês viram uma escolha dentro do mesmo widget. Os antigos viram o unificado já no período
          // que mostravam (mesmo id, então a escolha de gráfico de cada um continua valendo).
          p.guias = p.guias.map((g) => ({ ...g, widgets: g.widgets.map(unificarPeriodo) }))
        }
        if (versao < 9) {
          // v9: o widget Anotações sai das guias (as páginas continuam guardadas no store das anotações)
          p.guias = p.guias.map((g) => ({ ...g, widgets: g.widgets.filter((w) => (w.tipo as string) !== 'notas') }))
        }
        if (versao < 10) {
          // v10: a Lista de contatos virou um modo do Contato (mesmo id: as pessoas da lista continuam lá)
          p.guias = p.guias.map((g) => ({
            ...g,
            widgets: g.widgets.map((w) => ((w.tipo as string) === 'contatos' ? { ...w, tipo: 'contato' as const, opcoes: { ...w.opcoes, modo: 'lista' } } : w)),
          }))
        }
        if (versao < 11) {
          // v11: o Handy virou aba fixa (página Handy). Sai a guia que tem só o chat dele; guia com outros widgets fica.
          const soHandy = (g: Guia) => g.widgets.length > 0 && g.widgets.every((w) => w.tipo === 'handy')
          const restantes = p.guias.filter((g) => !soHandy(g))
          p.guias = restantes.length > 0 ? restantes : guiasIniciais()
          if (!p.guias.some((g) => g.id === p.ativa)) p.ativa = p.guias[0].id
        }
        if (versao < 12) {
          // v12: aba Notas, só com o widget Texto (as outras guias ficam como estão)
          if (!p.guias.some((g) => g.modelo === 'texto' && g.nome === 'Notas')) p.guias.push(novaGuia('Notas', 'texto'))
        }
        return p
      },
    },
  ),
)

registrarStoreDoUsuario(useGuiasStore)
