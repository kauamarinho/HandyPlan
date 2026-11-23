import { AGENTES } from '../widgets/agentes.config'
import { useAparenciaStore, type Idioma } from './aparencia'
import type { TipoWidget } from '../stores/guiasStore'
import type { CategoriaWidget } from '../widgets/registro'

/**
 * Textos da estrutura do app (barra lateral, topo, busca e páginas) em português e inglês.
 * O conteúdo dos widgets continua em português.
 */
const TEXTOS = {
  inicio: { pt: 'Início', en: 'Home' },
  novidades: { pt: 'Novidades', en: "What's new" },
  roadmap: { pt: 'Roadmap', en: 'Roadmap' },
  plugins: { pt: 'Plugins', en: 'Plugins' },
  guias: { pt: 'Guias', en: 'Tabs' },
  componentes: { pt: 'Componentes', en: 'Components' },
  fundamentos: { pt: 'Fundamentos', en: 'Foundations' },
  cores: { pt: 'Cores', en: 'Colors' },
  aparencia: { pt: 'Geral', en: 'General' },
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
  modoLivre: { pt: 'Modo livre', en: 'Free mode' },
  modoLivreSair: { pt: 'Sair do modo livre (o painel fica como você deixou)', en: 'Leave free mode (the board stays as you left it)' },
  modoLivreDica: { pt: 'Modo livre: a roda do mouse afasta e aproxima; segure o botão direito (ou o do meio) e arraste para mover a área', en: 'Free mode: the mouse wheel zooms; hold the right (or middle) button and drag to move around' },
  ligarWidget: { pt: 'Arraste até outro widget para ligar com uma seta', en: 'Drag to another widget to link with an arrow' },
  criarNovoWidget: { pt: 'Criar novo widget', en: 'Create new widget' },
  apagarSeta: { pt: 'Apagar a seta', en: 'Delete the arrow' },
  guiaVazia: { pt: 'Guia vazia. Adicione widgets pela página de cada componente, no menu Componentes.', en: 'Empty tab. Add widgets from each component’s page, in the Components menu.' },
  novaAreaLivre: { pt: 'Nova área livre', en: 'New free area' },
  soltarParaModoLivre: { pt: 'Solte para ir ao modo livre', en: 'Release to go to free mode' },
  foiParaModoLivre: { pt: 'Modo livre ligado', en: 'Free mode on' },
  foiParaModoLivreTexto: { pt: 'A guia foi para a seção Modo livre da barra lateral, com área em todos os lados. O ícone Modo livre desliga e ela volta para Guias.', en: 'The tab moved to the Free mode section of the sidebar and now has room on every side. The Free mode icon turns it off and it goes back to Tabs.' },
  guiaVaziaCelular: { pt: 'Guia vazia. Adicione widgets pelo computador ou crie uma guia a partir de um modelo.', en: 'Empty tab. Add widgets on a computer or create a tab from a template.' },
  telaN: { pt: 'Tela', en: 'Screen' },
  arrasteParaCa: { pt: 'Arraste para cá →', en: 'Drag here →' },
  daTela: { pt: 'da tela', en: 'of the screen' },
  removerWidget: { pt: 'Remover', en: 'Remove' },
  moverComTeclado: { pt: 'Mover: setas. Redimensionar: Shift + setas.', en: 'Move: arrow keys. Resize: Shift + arrow keys.' },
} as const

export type ChaveTexto = keyof typeof TEXTOS

export const CATEGORIAS_EN: Record<CategoriaWidget, string> = {
  agenda: 'Schedule',
  tarefas: 'Tasks',
  analise: 'Insights',
  conteudo: 'Content',
  programacao: 'Code',
  financas: 'Finance',
  ia: 'Handy',
}

export const WIDGETS_EN: Record<TipoWidget, { titulo: string; descricao: string }> = {
  ...(Object.fromEntries(AGENTES.map((a) => [`agente-${a.id}`, { titulo: a.nome, descricao: a.descricao }])) as Record<`agente-${string}`, { titulo: string; descricao: string }>),
  calendario: { titulo: 'Calendar', descricao: 'Month, week or day, with appointments written out' },
  programacao: { titulo: 'Weekly schedule', descricao: 'Time blocks for the week' },
  tarefasDiarias: { titulo: 'Tasks', descricao: 'For the day, the week or the month, to check off' },
  atividades: { titulo: 'Top activities', descricao: 'Ranking of your scheduled activities' },
  diasAtivos: { titulo: 'Activities by period', descricao: 'Activities per weekday, per week or per month' },
  handy: { titulo: 'Handy', descricao: 'Chat with the planning agent, in 3D' },
  eventos: { titulo: 'Events', descricao: "Today's appointments and what's next" },
  texto: { titulo: 'Text', descricao: 'Free text with fonts, sizes and colors' },
  imagem: { titulo: 'Image', descricao: 'An image of yours, saved in the browser' },
  tarefasSituacao: { titulo: 'Done and pending', descricao: 'How much of the day, the week or the month is done' },
  tarefas: { titulo: 'All tasks', descricao: 'Full list with status filter' },
  arquivos: { titulo: 'Files', descricao: 'Upload and keep files, with download' },
  tabela: { titulo: 'Table', descricao: 'Rows and columns with text, numbers, dates, status and checkboxes' },
  diagrama: { titulo: 'Diagram', descricao: 'Write the code (Mermaid) and see the flowchart, sequence or timeline' },
  kanban: { titulo: 'Kanban', descricao: 'Columns with draggable cards: to do, in progress, done' },
  matriz: { titulo: 'Matrix', descricao: 'A grid of rows by columns, like the urgent and important matrix' },
  topicos: { titulo: 'Outline', descricao: 'A subject organized in levels that open and close' },
  lista: { titulo: 'List', descricao: 'Free items to check off, with scrolling' },
  formulario: { titulo: 'Form', descricao: 'Build a form, fill it in and get a PDF or send it by e-mail' },
  finResumo: { titulo: 'Financial summary', descricao: 'Balance, income and expenses of the month' },
  finLancamentos: { titulo: 'Transactions', descricao: 'Record income and expenses' },
  finCategorias: { titulo: 'Expenses by category', descricao: 'Where the month’s money went' },
  finDia: { titulo: 'Expenses', descricao: 'How much was spent in the day, the week or the month' },
  despesasFixas: { titulo: 'Fixed expenses', descricao: 'Monthly bills and days until each is due' },
  timer: { titulo: 'Timer', descricao: 'Countdown to your next task, with a filling bar' },
  contato: { titulo: 'Contact', descricao: 'One person or a list: photo, name, nickname and phone' },
  finFluxo: { titulo: 'Cash flow', descricao: 'Income and expenses over the last 6 months' },
  codigo: { titulo: 'Code', descricao: 'A space for code, IntelliJ or VS Code style, to paste, write and keep' },
  markdown: { titulo: 'Markdown', descricao: 'Write Markdown and see the result: headings, lists, tasks, code, quotes and tables' },
}

export function useIdioma(): Idioma {
  return useAparenciaStore((s) => s.idioma)
}

/** t('novaGuia') devolve o texto no idioma escolhido. */
export function useT(): (chave: ChaveTexto) => string {
  const idioma = useIdioma()
  return (chave) => TEXTOS[chave][idioma]
}
