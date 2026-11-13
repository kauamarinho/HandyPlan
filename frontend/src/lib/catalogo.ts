import { toast } from 'sonner'
import { useGuiasStore, type TipoWidget } from '../stores/guiasStore'
import { CATEGORIAS, WIDGETS, type CategoriaWidget } from '../widgets/registro'
import { CATEGORIAS_EN, WIDGETS_EN, useIdioma } from './i18n'
import { irPara } from './rota'

/** Nome e descrição de um componente no idioma escolhido. */
export function useNomesWidgets(): (tipo: TipoWidget) => { titulo: string; descricao: string } {
  const idioma = useIdioma()
  return (tipo) => (idioma === 'en' ? WIDGETS_EN[tipo] : { titulo: WIDGETS[tipo].titulo, descricao: WIDGETS[tipo].descricao })
}

/**
 * Os componentes que podem ir para uma guia. O Handy fica de fora: ele mora na própria guia e na página Handy,
 * e não aparece como componente avulso no catálogo, no "Adicionar widget" nem no Início.
 */
export const TIPOS_CATALOGO: TipoWidget[] = (Object.keys(WIDGETS) as TipoWidget[]).filter((t) => t !== 'handy')

/** Componentes pré-definidos, agrupados por categoria (barra lateral, menu do topo, busca e Início). */
export function useCatalogo() {
  const idioma = useIdioma()
  const nomes = useNomesWidgets()
  return (Object.keys(CATEGORIAS) as CategoriaWidget[])
    .map((id) => ({
      id,
      nome: idioma === 'en' ? CATEGORIAS_EN[id] : CATEGORIAS[id],
      itens: TIPOS_CATALOGO.filter((t) => WIDGETS[t].categoria === id).map((tipo) => ({ tipo, icone: WIDGETS[tipo].icone, ...nomes(tipo) })),
    }))
    .filter((g) => g.itens.length > 0)
}

/**
 * Coloca o componente na guia aberta, no primeiro espaço livre, e mostra o painel.
 * Um componente nunca cai por cima dos outros: com a guia cheia, ela ganha mais uma tela abaixo e o painel rola até ele.
 */
export function adicionarComponente(tipo: TipoWidget, titulo: string, idioma: 'pt' | 'en' = 'pt') {
  const { guias, ativa, adicionarWidget } = useGuiasStore.getState()
  const guia = guias.find((g) => g.id === ativa) ?? guias[0]
  const d = WIDGETS[tipo]
  const r = adicionarWidget(guia.id, tipo, d.w, d.h)
  if (!r) return
  irPara('painel')
  toast.success(idioma === 'en' ? `${titulo} added to tab “${guia.nome}”` : `${titulo} adicionado à guia “${guia.nome}”`, {
    description: r.abaixo ? (idioma === 'en' ? 'The tab was full, so it grew downwards. Scroll to see it.' : 'A guia estava cheia e ganhou mais espaço abaixo. Role para ver.') : undefined,
  })
}
