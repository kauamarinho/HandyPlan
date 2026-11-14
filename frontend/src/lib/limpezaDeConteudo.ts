import { useGuiasStore, type Guia } from '../stores/guiasStore'
import { haUsuarioAtivo, removerConteudoDosWidgets } from './armazenamentoUsuario'

const idsDeWidgets = (guias: Guia[]) => guias.flatMap((g) => g.widgets.map((w) => w.id))

/**
 * Quando um widget some de todas as guias (removido, ou a guia apagada de vez da lixeira, ou restaurada ao padrão),
 * o que ele guardava some junto. Guias na lixeira ainda contam: dá para restaurá-las com o conteúdo.
 * Devolve a função que desliga a observação.
 */
export function iniciarLimpezaDeConteudo(): () => void {
  const ids = (s: { guias: Guia[]; lixeira: Guia[] }) => new Set([...idsDeWidgets(s.guias), ...idsDeWidgets(s.lixeira)])
  let antes = ids(useGuiasStore.getState())
  return useGuiasStore.subscribe((s) => {
    const depois = ids(s)
    const sumiram = new Set([...antes].filter((id) => !depois.has(id)))
    antes = depois
    if (sumiram.size > 0 && haUsuarioAtivo()) removerConteudoDosWidgets(sumiram)
  })
}
