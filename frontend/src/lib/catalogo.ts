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

/** Todos os componentes que podem ir para uma guia. */
export const TIPOS_CATALOGO: TipoWidget[] = Object.keys(WIDGETS) as TipoWidget[]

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
 * Guia cheia: nada é adicionado (um componente nunca cai por cima dos outros) e um aviso explica o que fazer.
 */
export function adicionarComponente(tipo: TipoWidget, titulo: string, idioma: 'pt' | 'en' = 'pt'): boolean {
  const { guias, ativa, adicionarWidget } = useGuiasStore.getState()
  const guia = guias.find((g) => g.id === ativa) ?? guias[0]
  const d = WIDGETS[tipo]
  const coube = adicionarWidget(guia.id, tipo, d.w, d.h)
  if (!coube) {
    toast.error(idioma === 'en' ? `Tab “${guia.nome}” is full` : `A guia “${guia.nome}” está cheia`, {
      description:
        idioma === 'en'
          ? 'Remove or shrink a component in “Edit tab”, or create a new tab.'
          : 'Remova ou diminua um componente em “Editar guia”, ou crie uma guia nova.',
    })
    return false
  }
  irPara('painel')
  toast.success(idioma === 'en' ? `${titulo} added to tab “${guia.nome}”` : `${titulo} adicionado à guia “${guia.nome}”`)
  return true
}
