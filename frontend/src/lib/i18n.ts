import { useAparenciaStore, type Idioma } from './aparencia'
import type { TipoWidget } from '../stores/guiasStore'
import type { CategoriaWidget } from '../widgets/registro'

/**
 * Textos da estrutura do app (barra lateral, topo, busca e páginas) em português e inglês.
 * O conteúdo dos widgets continua em português.
 */
const TEXTOS = {
  inicio: { pt: 'Início', en: 'Home' },
  primeirosPassos: { pt: 'Primeiros passos', en: 'Getting started' },
  novidades: { pt: 'Novidades', en: "What's new" },
  roadmap: { pt: 'Roadmap', en: 'Roadmap' },
  guias: { pt: 'Guias', en: 'Tabs' },
  componentes: { pt: 'Componentes', en: 'Components' },
  fundamentos: { pt: 'Fundamentos', en: 'Foundations' },
  cores: { pt: 'Cores', en: 'Colors' },
  aparencia: { pt: 'Aparência', en: 'Appearance' },
  graficos: { pt: 'Gráficos', en: 'Charts' },
  visaoGeral: { pt: 'Visão geral', en: 'Overview' },
  conversar: { pt: 'Conversar com o Handy', en: 'Chat with Handy' },
  guiaCresceu: { pt: 'A guia ganhou mais espaço abaixo', en: 'The tab grew downwards' },
  guiaCresceuTexto: { pt: 'Ela estava cheia, então o widget foi para a parte de baixo. Role para ver.', en: 'It was full, so the widget went further down. Scroll to see it.' },
  novaGuia: { pt: 'Nova guia', en: 'New tab' },
  buscar: { pt: 'Buscar no Handy', en: 'Search Handy' },
  buscarCampo: { pt: 'Buscar páginas, guias, componentes e ações…', en: 'Search pages, tabs, components and actions…' },
  nadaEncontrado: { pt: 'Nada encontrado para', en: 'Nothing found for' },
  navegar: { pt: 'navegar', en: 'navigate' },
  abrir: { pt: 'abrir', en: 'open' },
  fechar: { pt: 'fechar', en: 'close' },
  geral: { pt: 'Geral', en: 'General' },
  acoes: { pt: 'Ações', en: 'Actions' },
  adicionarComponente: { pt: 'Adicionar à guia', en: 'Add to tab' },
  novaTarefa: { pt: 'Nova tarefa', en: 'New task' },
  editarGuia: { pt: 'Editar guia', en: 'Edit tab' },
  adicionarWidget: { pt: 'Adicionar widget', en: 'Add widget' },
  restaurarPadrao: { pt: 'Restaurar padrão', en: 'Reset layout' },
  confirmarRestaurar: { pt: 'A guia volta aos componentes e às posições do modelo original. O que você arrumou nela se perde.', en: 'The tab goes back to the components and positions of its original template. Your arrangement is lost.' },
  concluir: { pt: 'Concluir', en: 'Done' },
  temaClaro: { pt: 'Usar tema claro', en: 'Use light theme' },
  temaEscuro: { pt: 'Usar tema escuro', en: 'Use dark theme' },
  alternarTema: { pt: 'Alternar tema claro/escuro', en: 'Toggle light/dark theme' },
  layoutLateral: { pt: 'Barra lateral', en: 'Sidebar' },
  layoutTopo: { pt: 'Barra no topo', en: 'Top bar' },
  estrutura: { pt: 'Estrutura', en: 'Layout' },
  idioma: { pt: 'Idioma', en: 'Language' },
  trocarIdioma: { pt: 'Mudar para inglês', en: 'Switch to Portuguese' },
  recolher: { pt: 'Recolher a barra lateral', en: 'Collapse sidebar' },
  ocultarMenu: { pt: 'Esconder o menu (mais espaço para os widgets)', en: 'Hide the menu (more room for widgets)' },
  mostrarMenu: { pt: 'Mostrar o menu', en: 'Show the menu' },
  expandir: { pt: 'Expandir a barra lateral', en: 'Expand sidebar' },
  abrirMenu: { pt: 'Abrir o menu', en: 'Open menu' },
  fecharMenu: { pt: 'Fechar o menu', en: 'Close menu' },
} as const

export type ChaveTexto = keyof typeof TEXTOS

export const CATEGORIAS_EN: Record<CategoriaWidget, string> = {
  agenda: 'Schedule',
  tarefas: 'Tasks',
  analise: 'Insights',
  conteudo: 'Content',
  financas: 'Finance',
  ia: 'Handy',
}

export const WIDGETS_EN: Record<TipoWidget, { titulo: string; descricao: string }> = {
  calendario: { titulo: 'Calendar', descricao: 'Month, week or day, with appointments written out' },
  programacao: { titulo: 'Weekly schedule', descricao: 'Time blocks for the week' },
  tarefasDiarias: { titulo: 'Daily tasks', descricao: "Checklist of today's tasks" },
  tarefasSemanais: { titulo: 'Weekly tasks', descricao: 'Tasks of the week, by day' },
  atividades: { titulo: 'Top activities', descricao: 'Ranking of your scheduled activities' },
  diasAtivos: { titulo: 'Busiest days', descricao: 'Activities per weekday' },
  handy: { titulo: 'Handy', descricao: 'Chat with the planning agent, in 3D' },
  eventos: { titulo: 'Events', descricao: "Today's appointments and what's next" },
  notas: { titulo: 'Notes', descricao: 'Block-based note pages, Notion style' },
  texto: { titulo: 'Text', descricao: 'Free text with fonts, sizes and colors' },
  imagem: { titulo: 'Image', descricao: 'An image of yours, saved in the browser' },
  tarefasSituacao: { titulo: 'Done and pending', descricao: 'How much of this week is already done' },
  tarefas: { titulo: 'All tasks', descricao: 'Full list with status filter' },
  arquivos: { titulo: 'Files', descricao: 'Upload and keep files, with download' },
  topicos: { titulo: 'Outline', descricao: 'A subject organized in levels that open and close' },
  lista: { titulo: 'List', descricao: 'Free items to check off, with scrolling' },
  formulario: { titulo: 'Form', descricao: 'Build a form, fill it in and get a PDF or send it by e-mail' },
  finResumo: { titulo: 'Financial summary', descricao: 'Balance, income and expenses of the month' },
  finLancamentos: { titulo: 'Transactions', descricao: 'Record income and expenses' },
  finCategorias: { titulo: 'Expenses by category', descricao: 'Where the month’s money went' },
  finDia: { titulo: 'Today’s expenses', descricao: 'How much was spent today, and on what' },
  finSemana: { titulo: 'This week’s expenses', descricao: 'What was spent on each day of the week' },
  finMes: { titulo: 'Spending this month', descricao: 'How much was spent so far, day by day, and the projection' },
  despesasFixas: { titulo: 'Fixed expenses', descricao: 'Monthly bills and days until each is due' },
  timer: { titulo: 'Timer', descricao: 'Countdown to your next task, with a filling bar' },
  contato: { titulo: 'Contact', descricao: 'Photo, name, nickname and phone of one person' },
  finFluxo: { titulo: 'Cash flow', descricao: 'Income and expenses over the last 6 months' },
}

export function useIdioma(): Idioma {
  return useAparenciaStore((s) => s.idioma)
}

/** t('novaGuia') devolve o texto no idioma escolhido. */
export function useT(): (chave: ChaveTexto) => string {
  const idioma = useIdioma()
  return (chave) => TEXTOS[chave][idioma]
}
