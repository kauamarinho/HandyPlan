import type { Idioma } from './aparencia'

/** Texto nos dois idiomas da estrutura. */
export type Bi = Record<Idioma, string>

// ---------- Primeiros passos ----------

export const PASSOS: { titulo: Bi; texto: Bi }[] = [
  {
    titulo: { pt: 'Crie uma guia', en: 'Create a tab' },
    texto: {
      pt: 'Cada guia é um painel seu. Use “Nova guia” na barra lateral e comece em branco ou a partir de um modelo, como Início, Planejamento ou Anotações.',
      en: 'Each tab is a board of your own. Use “New tab” in the sidebar and start blank or from a template such as Home, Planning or Notes.',
    },
  },
  {
    titulo: { pt: 'Escolha os componentes', en: 'Pick your components' },
    texto: {
      pt: 'A barra lateral traz os componentes prontos, separados por categoria. Clique em um para ver a prévia e a explicação de como ele funciona, e use “Adicionar à guia” para colocá-lo no seu painel.',
      en: 'The sidebar lists the ready-made components by category. Click one to see a preview and how it works, then use “Add to tab” to place it on your board.',
    },
  },
  {
    titulo: { pt: 'Arrume do seu jeito', en: 'Arrange it your way' },
    texto: {
      pt: 'Em “Editar guia” você arrasta cada componente pela barra do título e redimensiona pelas bordas e cantos. O layout é livre, sem grade. “Restaurar padrão” desfaz tudo.',
      en: 'In “Edit tab” you drag each component by its title bar and resize it from the edges and corners. The layout is free-form, with no grid. “Reset layout” undoes everything.',
    },
  },
  {
    titulo: { pt: 'Registre as tarefas', en: 'Add your tasks' },
    texto: {
      pt: '“Nova tarefa” abre o formulário de qualquer lugar. As tarefas aparecem no calendário, na programação semanal e nas listas, cada uma com a sua cor.',
      en: '“New task” opens the form from anywhere. Tasks show up in the calendar, the weekly schedule and the lists, each with its own color.',
    },
  },
  {
    titulo: { pt: 'Peça uma mãozinha ao Handy', en: 'Ask Handy for a hand' },
    texto: {
      pt: 'O Handy é o agente de planejamento: converse por texto ou por voz para organizar a semana. Ele tem uma aba só dele na barra lateral.',
      en: 'Handy is the planning agent: chat by text or voice to organize your week. It has a tab of its own in the sidebar.',
    },
  },
  {
    titulo: { pt: 'Deixe com a sua cara', en: 'Make it yours' },
    texto: {
      pt: 'No botão de paleta você troca a cor de destaque, o estilo dos botões, o fundo e as cores dentro dos componentes. O sol e a lua alternam entre claro e escuro.',
      en: 'The palette button changes the accent color, button style, background and the colors inside the components. The sun and moon switch between light and dark.',
    },
  },
]

export const ATALHOS: { teclas: string[]; texto: Bi }[] = [
  { teclas: ['Ctrl', 'K'], texto: { pt: 'Abrir a busca de páginas, guias, componentes e ações', en: 'Open the search for pages, tabs, components and actions' } },
  { teclas: ['Alt', '↑ ↓'], texto: { pt: 'Mudar a ordem da guia em foco (ou arraste com o mouse)', en: 'Reorder the focused tab (or drag it with the mouse)' } },
  { teclas: ['Esc'], texto: { pt: 'Fechar a busca, menus e janelas', en: 'Close the search, menus and dialogs' } },
]

// ---------- Novidades ----------

export type TipoMudanca = 'novo' | 'melhoria'

export interface Versao {
  versao: string
  /** AAAA-MM-DD */
  data: string
  titulo: Bi
  resumo: Bi
  mudancas: { tipo: TipoMudanca; texto: Bi }[]
}

/** Da mais nova para a mais antiga. A primeira aparece no Início como “Última versão”. */
export const VERSOES: Versao[] = [
  {
    versao: '0.3.0',
    data: '2026-11-11',
    titulo: { pt: 'Nova estrutura', en: 'New layout' },
    resumo: {
      pt: 'O app passa a viver em painéis flutuantes, com barra lateral recolhível, busca e uma tipografia nova.',
      en: 'The app now lives in floating panels, with a collapsible sidebar, search and new typography.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Barra lateral com páginas, guias e catálogo de componentes prontos', en: 'Sidebar with pages, tabs and a catalog of ready-made components' } },
      { tipo: 'novo', texto: { pt: 'Estrutura alternativa com barra no topo e menus de guias e componentes', en: 'Alternative layout with a top bar and menus for tabs and components' } },
      { tipo: 'novo', texto: { pt: 'Busca com Ctrl K', en: 'Search with Ctrl K' } },
      { tipo: 'novo', texto: { pt: 'Página de cada componente, com prévia, explicação e pedidos prontos para o Handy', en: 'A page for each component, with preview, explanation and ready-made requests for Handy' } },
      { tipo: 'novo', texto: { pt: 'Página de gráficos: barras, linhas, rosca, dispersão e indicadores, com como ler cada um', en: 'Charts page: bars, lines, donut, scatter and indicators, with how to read each one' } },
      { tipo: 'novo', texto: { pt: 'Páginas de Cores e de Aparência', en: 'Colors and Appearance pages' } },
      { tipo: 'novo', texto: { pt: 'Aba só do Handy, com a conversa em tela cheia', en: 'A tab just for Handy, with the chat full screen' } },
      { tipo: 'melhoria', texto: { pt: 'O app agora se chama Handy, com abertura nova', en: 'The app is now called Handy, with a new opening' } },
      { tipo: 'melhoria', texto: { pt: 'Um componente novo não cai mais por cima dos outros: sem espaço, a guia avisa', en: 'A new component no longer lands on top of others: with no room, the tab tells you' } },
      { tipo: 'melhoria', texto: { pt: 'Gráficos redesenhados, com grade fina e valores na ponta', en: 'Redesigned charts, with a fine grid and values at the tip' } },
      { tipo: 'novo', texto: { pt: 'Guia de Finanças: resumo do mês, lançamentos, despesas por categoria e fluxo de caixa', en: 'Finance tab: monthly summary, transactions, expenses by category and cash flow' } },
      { tipo: 'novo', texto: { pt: 'Formulário que gera PDF e envia por e-mail', en: 'Form that produces a PDF and sends by e-mail' } },
      { tipo: 'novo', texto: { pt: 'Componentes Tópicos, Lista e Arquivos; Texto e Imagem agora entram em qualquer guia', en: 'Outline, List and Files components; Text and Image now fit in any tab' } },
      { tipo: 'novo', texto: { pt: 'Alertas do dia, com tom conforme a hora da tarefa, e opção de desligar', en: 'Daily alerts, toned by how close the task is, with an off switch' } },
      { tipo: 'melhoria', texto: { pt: 'Calendário com os compromissos escritos em cada dia e visões de mês, semana e dia', en: 'Calendar with appointments written on each day and month, week and day views' } },
      { tipo: 'melhoria', texto: { pt: 'Handy em desenho plano, no logotipo, no chat e na abertura', en: 'Handy in flat design, in the logo, the chat and the opening' } },
      { tipo: 'melhoria', texto: { pt: 'Avisos e janelas de confirmação redesenhados', en: 'Redesigned notices and confirmation dialogs' } },
      { tipo: 'novo', texto: { pt: 'Páginas Início, Primeiros passos, Novidades e Roadmap', en: 'Home, Getting started, What’s new and Roadmap pages' } },
      { tipo: 'novo', texto: { pt: 'Estrutura em português e inglês', en: 'Layout in Portuguese and English' } },
      { tipo: 'melhoria', texto: { pt: 'Tipografia Geist e Geist Serif, e componentes mais arredondados', en: 'Geist and Geist Serif typography, and rounder components' } },
    ],
  },
  {
    versao: '0.2.0',
    data: '2026-11-05',
    titulo: { pt: 'Aparência e Handy', en: 'Appearance and Handy' },
    resumo: {
      pt: 'Cores, fundos e botões personalizáveis, um Handy com humor e roupa, e o app no celular.',
      en: 'Customizable colors, backgrounds and buttons, a Handy with moods and outfits, and the app on mobile.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Aparência personalizável: paleta, botões, fundo e cores dos componentes', en: 'Customizable appearance: palette, buttons, background and component colors' } },
      { tipo: 'novo', texto: { pt: 'Handy customizável, com humor, acessórios e calçados', en: 'Customizable Handy, with moods, accessories and shoes' } },
      { tipo: 'novo', texto: { pt: 'Conversa por voz com o Handy', en: 'Voice chat with Handy' } },
      { tipo: 'novo', texto: { pt: 'Guias de texto e de imagem', en: 'Text and image tabs' } },
      { tipo: 'novo', texto: { pt: 'Versão para celular e app instalável', en: 'Mobile version and installable app' } },
      { tipo: 'melhoria', texto: { pt: 'Entrada direta no app, com login opcional', en: 'Straight into the app, with optional sign-in' } },
      { tipo: 'melhoria', texto: { pt: 'Guias reordenáveis por arraste', en: 'Tabs reorderable by dragging' } },
    ],
  },
  {
    versao: '0.1.0',
    data: '2026-11-04',
    titulo: { pt: 'Primeira versão', en: 'First version' },
    resumo: {
      pt: 'O painel de guias editável e os primeiros componentes de planejamento.',
      en: 'The editable tab board and the first planning components.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Painel de guias com layout livre e modelos', en: 'Tab board with free-form layout and templates' } },
      { tipo: 'novo', texto: { pt: 'Calendário, tarefas, programação semanal e eventos', en: 'Calendar, tasks, weekly schedule and events' } },
      { tipo: 'novo', texto: { pt: 'Anotações em páginas e blocos', en: 'Notes in pages and blocks' } },
      { tipo: 'novo', texto: { pt: 'Gráficos de atividades mais feitas e dias mais cheios', en: 'Charts for top activities and busiest days' } },
      { tipo: 'novo', texto: { pt: 'Handy em 3D, com chat', en: 'Handy in 3D, with chat' } },
      { tipo: 'novo', texto: { pt: 'Tema claro e escuro', en: 'Light and dark themes' } },
    ],
  },
]

// ---------- Roadmap ----------

export interface Etapa {
  versao: string
  estado: 'proximo' | 'planejado'
  titulo: Bi
  resumo: Bi
  itens: { nome: Bi; texto: Bi }[]
}

/** Rascunho inicial: edite à vontade para refletir os planos reais do projeto. */
export const ETAPAS: Etapa[] = [
  {
    versao: '0.4',
    estado: 'proximo',
    titulo: { pt: 'Idiomas e catálogo', en: 'Languages and catalog' },
    resumo: { pt: 'Terminar o que a nova estrutura começou.', en: 'Finish what the new layout started.' },
    itens: [
      {
        nome: { pt: 'Componentes em inglês', en: 'Components in English' },
        texto: { pt: 'Hoje só a navegação muda de idioma; os componentes e as páginas de explicação seguem em português.', en: 'Today only the navigation switches language; components and explanation pages are still in Portuguese.' },
      },
      {
        nome: { pt: 'Arrastar da barra lateral', en: 'Drag from the sidebar' },
        texto: { pt: 'Soltar o componente direto no lugar desejado da guia, além do clique.', en: 'Drop a component right where you want it in the tab, besides clicking.' },
      },
    ],
  },
  {
    versao: '0.5',
    estado: 'planejado',
    titulo: { pt: 'Finanças e formulários', en: 'Finance and forms' },
    resumo: { pt: 'Levar adiante o que acabou de chegar.', en: 'Take what just arrived further.' },
    itens: [
      {
        nome: { pt: 'Orçamento por categoria', en: 'Budget by category' },
        texto: { pt: 'Definir um teto por categoria e ver quanto falta para estourar.', en: 'Set a cap per category and see how close you are.' },
      },
      {
        nome: { pt: 'Lembretes fora do app', en: 'Reminders outside the app' },
        texto: { pt: 'Notificações do navegador para as tarefas do dia, mesmo com o Handy em segundo plano.', en: 'Browser notifications for the day’s tasks, even with Handy in the background.' },
      },
    ],
  },
]
