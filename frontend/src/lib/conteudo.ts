import type { Idioma } from './aparencia'

/** Texto nos dois idiomas da estrutura. */
export type Bi = Record<Idioma, string>

// ---------- Primeiros passos ----------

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
    versao: '2.20',
    data: '2026-12-02',
    titulo: { pt: 'Login que se lembra de você', en: 'Sign-in that remembers you' },
    resumo: {
      pt: 'Quem tem conta continua logado por 30 dias, mesmo quando o servidor reinicia.',
      en: 'People with an account stay signed in for 30 days, even when the server restarts.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Você não precisa entrar toda vez que abre o Handy: o login é lembrado por 30 dias', en: 'You don’t have to sign in every time you open Handy: sign-in is remembered for 30 days' } },
    ],
  },
  {
    versao: '2.19',
    data: '2026-12-02',
    titulo: { pt: 'Timer que enche até a tarefa', en: 'Timer that fills up to the task' },
    resumo: {
      pt: 'A barra do Timer agora acompanha toda a espera e chega cheia na hora da próxima tarefa.',
      en: 'The Timer bar now follows the whole wait and is full when the next task starts.',
    },
    mudancas: [
      { tipo: 'melhoria', texto: { pt: 'A barra do Timer enche aos poucos desde o fim da tarefa anterior, em vez de só na última hora', en: 'The Timer bar fills gradually from the end of the previous task instead of only in the last hour' } },
    ],
  },
  {
    versao: '2.18',
    data: '2026-12-02',
    titulo: { pt: 'Cores que se distinguem', en: 'Colors you can tell apart' },
    resumo: {
      pt: 'Favoritar, fixar e excluir voltam a aparecer na guia ativa, e as cores das tarefas e eventos deixam de se repetir.',
      en: 'Favorite, pin and delete show again on the active tab, and task and event colors no longer repeat.',
    },
    mudancas: [
      { tipo: 'melhoria', texto: { pt: 'Na guia ativa, os ícones de favoritar, fixar e excluir ficam legíveis em qualquer cor de destaque', en: 'On the active tab, the favorite, pin and delete icons are readable in any accent color' } },
      { tipo: 'melhoria', texto: { pt: 'As cores derivadas do destaque são sete tons bem diferentes entre si, em vez de tons repetidos', en: 'Colors derived from the accent are seven clearly different tones instead of repeated ones' } },
      { tipo: 'melhoria', texto: { pt: 'Ao escolher a cor de uma tarefa ou de um evento, cada bolinha mostra uma cor diferente', en: 'When picking a task or event color, every dot shows a different color' } },
    ],
  },
  {
    versao: '2.17',
    data: '2026-12-02',
    titulo: { pt: 'Importar extrato e página Segurança', en: 'Statement import and Security page' },
    resumo: {
      pt: 'Traga os lançamentos do extrato do banco em CSV ou OFX, lido só no seu navegador, e veja como os seus dados são protegidos.',
      en: 'Bring in your bank statement as CSV or OFX, read only in your browser, and see how your data is protected.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Importar extrato (CSV ou OFX) no componente Lançamentos, com prévia e sem lançamentos repetidos', en: 'Import a statement (CSV or OFX) in the Transactions component, with a preview and no repeated entries' } },
      { tipo: 'novo', texto: { pt: 'Página Segurança: onde os dados ficam, o que sai do aparelho, backup, sessão e limites', en: 'Security page: where data is kept, what leaves the device, backup, session and limits' } },
      { tipo: 'melhoria', texto: { pt: 'Resumo financeiro mais compacto: três cartões em fileira, com um contorno só', en: 'More compact financial summary: three cards in a row, with a single outline' } },
    ],
  },
  {
    versao: '2.15',
    data: '2026-12-02',
    titulo: { pt: 'Menos coisas para escolher', en: 'Fewer things to pick' },
    resumo: {
      pt: 'Saíram o componente Assistente de IA, o botão de troca automática do carrossel do Acelera Dev e a escolha das cores dos componentes na Aparência.',
      en: 'The AI assistant component, the auto-advance button in the Acelera Dev carousel and the component colors choice in Appearance are gone.',
    },
    mudancas: [
      { tipo: 'melhoria', texto: { pt: 'O componente Assistente de IA saiu do catálogo; guias que tinham um abrem normalmente, sem ele', en: 'The AI assistant component left the catalog; tabs that had one open normally, without it' } },
      { tipo: 'melhoria', texto: { pt: 'O carrossel de projetos do Acelera Dev não troca mais sozinho: setas, bolinhas, arrastar e teclado continuam', en: 'The Acelera Dev projects carousel no longer advances on its own: arrows, dots, drag and keyboard stay' } },
      { tipo: 'melhoria', texto: { pt: 'A seção Componentes da Aparência, com os conjuntos de cores, saiu; o catálogo de componentes da barra lateral continua', en: 'The Components section in Appearance, with the color sets, is gone; the sidebar component catalog stays' } },
    ],
  },
  {
    versao: '2.14',
    data: '2026-11-28',
    titulo: { pt: 'Finanças só no seu aparelho', en: 'Finances stay on your device' },
    resumo: {
      pt: 'Lançamentos e despesas fixas deixaram de ser salvos no servidor: ficam só no seu navegador, com backup em arquivo.',
      en: 'Transactions and fixed expenses are no longer saved on the server: they stay only in your browser, with a backup file.',
    },
    mudancas: [
      { tipo: 'melhoria', texto: { pt: 'As finanças não vão mais para o servidor; a cópia que estava na conta passa para o aparelho e é apagada de lá', en: 'Finances are no longer sent to the server; the copy kept in your account moves to the device and is deleted there' } },
      { tipo: 'novo', texto: { pt: 'Baixar e restaurar o backup das finanças nos componentes Lançamentos e Despesas fixas', en: 'Download and restore a finance backup in the Transactions and Fixed expenses components' } },
      { tipo: 'melhoria', texto: { pt: 'As finanças não sincronizam entre aparelhos: use o backup para levar de um para outro', en: 'Finances do not sync between devices: use the backup to move them from one to another' } },
    ],
  },
  {
    versao: '2.13',
    data: '2026-11-28',
    titulo: { pt: 'Cor de destaque sem ajuste de tonalidade', en: 'Accent color without the shade slider' },
    resumo: {
      pt: 'A barra de tonalidade saiu das opções de aparência: cada cor de destaque agora usa sempre o tom padrão.',
      en: 'The shade slider left the appearance options: each accent color now always uses its default shade.',
    },
    mudancas: [{ tipo: 'melhoria', texto: { pt: 'A seção Tonalidade saiu; quem tinha escolhido um tom mais claro ou mais escuro volta ao padrão', en: 'The Shade section is gone; anyone who had picked a lighter or darker shade is back to the default' } }],
  },
  {
    versao: '2.12',
    data: '2026-11-28',
    titulo: { pt: 'Menu da conta mais simples', en: 'A simpler account menu' },
    resumo: {
      pt: 'O menu da conta perdeu a parte “Seus dados”: não há mais os botões de baixar cópia e restaurar.',
      en: 'The account menu lost its “Your data” section: the download copy and restore buttons are gone.',
    },
    mudancas: [{ tipo: 'melhoria', texto: { pt: 'No menu da conta saíram os botões Baixar cópia e Restaurar', en: 'The Download copy and Restore buttons left the account menu' } }],
  },
  {
    versao: '2.11',
    data: '2026-11-24',
    titulo: { pt: 'Favoritar e fixar só na barra lateral', en: 'Favorite and pin only in the sidebar' },
    resumo: {
      pt: 'Favoritar e fixar guias agora ficam só na barra lateral, e as abas do topo ficam mais limpas.',
      en: 'Favoriting and pinning tabs now live only in the sidebar, and the top tabs are cleaner.',
    },
    mudancas: [
      { tipo: 'melhoria', texto: { pt: 'Favoritar e fixar só aparecem na barra lateral, não mais nas abas do topo', en: 'Favorite and pin only show in the sidebar, no longer in the top tabs' } },
    ],
  },
  {
    versao: '2.7',
    data: '2026-11-23',
    titulo: { pt: 'Assistente de IA em cartão, barra de desenho alinhada e cursor da borracha', en: 'AI assistant as a card, aligned drawing bar and eraser cursor' },
    resumo: {
      pt: 'O Handy agora é o seu assistente de IA, cada assistente ganhou o seu próprio cartão, a barra do Modo livre ficou na altura dos botões do topo e a borracha tem cursor próprio.',
      en: 'Handy is now your AI assistant, each assistant has its own card, the Free mode bar lines up with the top buttons and the eraser has its own cursor.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Assistente de IA: um cartão individual por widget, igual ao Contato (avatar, nome, descrição e seta para recolher); o ícone do topo troca para a lista de assistentes', en: 'AI assistant: one individual card per widget, like Contact (avatar, name, description and a collapse arrow); the top icon switches to the assistants list' } },
      { tipo: 'novo', texto: { pt: 'Cursor da borracha: o mesmo ícone da barra, em branco e com contorno escuro, só sobre a área de desenho e enquanto a borracha está ativa', en: 'Eraser cursor: the same icon as the toolbar, in white with a dark outline, only over the drawing area and while the eraser is active' } },
      { tipo: 'melhoria', texto: { pt: 'A barra de desenho do Modo livre tem a mesma altura dos botões do topo e, em telas largas, fica no espaço vazio do cabeçalho, sem cobrir nada', en: 'The Free mode drawing bar has the same height as the top buttons and, on wide screens, sits in the header’s empty space without covering anything' } },
      { tipo: 'novo', texto: { pt: 'Handy: entende “daqui a 5 horas” e “em 30 minutos”, pergunta de volta quando falta a hora ou o dia e tem o botão Desfazer depois de criar uma tarefa', en: 'Handy: understands “in 5 hours” and “in 30 minutes”, asks back when the time or day is missing, and has an Undo button after creating a task' } },
      { tipo: 'melhoria', texto: { pt: 'O Handy não depende mais de chave de IA externa: tudo roda no próprio servidor, sem custo', en: 'Handy no longer depends on an external AI key: everything runs on the server itself, at no cost' } },
      { tipo: 'novo', texto: { pt: 'Modo livre: dê dois cliques na borda de uma forma (retângulo, losango ou elipse) para escrever dentro dela; o texto fica centralizado, quebra a linha e acompanha a forma. Enter confirma, Shift+Enter quebra a linha e Esc cancela', en: 'Free mode: double-click the edge of a shape (rectangle, diamond or ellipse) to write inside it; the text is centered, wraps and follows the shape. Enter confirms, Shift+Enter adds a line and Esc cancels' } },
      { tipo: 'melhoria', texto: { pt: 'Modo livre: o painel de propriedades do desenho fica centralizado na vertical, ao lado da barra lateral', en: 'Free mode: the drawing properties panel is now vertically centered, next to the sidebar' } },
      { tipo: 'novo', texto: { pt: 'Acelera Dev: os projetos da comunidade num carrossel, com setas, bolinhas, arrastar, teclado e troca automática opcional', en: 'Acelera Dev: the community projects in a carousel, with arrows, dots, drag, keyboard and optional auto-advance' } },
      { tipo: 'melhoria', texto: { pt: '“Agente” virou “Assistente” em todo o app e no site', en: '“Agent” became “Assistant” across the app and the site' } },
    ],
  },
  {
    versao: '2.6',
    data: '2026-11-22',
    titulo: { pt: 'Assistentes seus, traço automático e guias entre seções', en: 'Your own assistants, automatic stroke and tabs between sections' },
    resumo: {
      pt: 'Os assistentes agora são seus: você cria, escolhe o ícone e escreve o nome e a descrição. O traço do desenho segue o tema e as guias se arrastam entre Guias e Modo livre.',
      en: 'Assistants are now yours: you create them, pick the icon and write the name and description. The drawing stroke follows the theme and tabs can be dragged between Tabs and Free mode.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Widget Assistentes: crie assistentes com o +, no estilo do Kanban, escolha o ícone numa grade e escreva nome e descrição; um único Editar', en: 'Assistants widget: create assistants with the + in Kanban style, pick the icon from a grid and write name and description; a single Edit' } },
      { tipo: 'novo', texto: { pt: 'Arraste uma guia entre as seções Guias e Modo livre, sem passar delas', en: 'Drag a tab between the Tabs and Free mode sections, without going past them' } },
      { tipo: 'melhoria', texto: { pt: 'No desenho do Modo livre o traço é automático: preto no tema claro, branco no escuro (não há mais seletor de cor do traço)', en: 'In Free mode drawing the stroke is automatic: black on the light theme, white on the dark one (the stroke color picker is gone)' } },
      { tipo: 'melhoria', texto: { pt: 'O “Powered by” da abertura ficou em branco', en: 'The opening’s “Powered by” is now white' } },
    ],
  },
  {
    versao: '2.5',
    data: '2026-11-22',
    titulo: { pt: 'Desenho no Modo livre, assistentes individuais e sem atalhos', en: 'Drawing in Free mode, individual assistants and no shortcuts' },
    resumo: {
      pt: 'O Modo livre ganhou uma barra de desenho e um fundo liso, cada assistente virou um widget próprio e os atalhos de teclado saíram do app.',
      en: 'Free mode gained a drawing toolbar and a plain background, each assistant became its own widget and keyboard shortcuts were removed from the app.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Barra de desenho no Modo livre: formas, setas, linhas, lápis, texto, imagens e borracha, com cores, espessura, giro, agrupar e exportar como imagem', en: 'Drawing toolbar in Free mode: shapes, arrows, lines, pencil, text, images and eraser, with colors, stroke width, rotation, grouping and export as image' } },
      { tipo: 'novo', texto: { pt: 'Cada assistente é um widget próprio na categoria Programação, com avatar redondo e a descrição completa ao clicar', en: 'Each assistant is its own widget in the Programming category, with a round avatar and the full description on click' } },
      { tipo: 'melhoria', texto: { pt: 'O fundo do Modo livre ficou liso, sem o pontilhado', en: 'The Free mode background is now plain, without the dots' } },
      { tipo: 'melhoria', texto: { pt: 'Os atalhos de teclado foram removidos, junto com o selo Ctrl K: a busca abre pelo clique', en: 'Keyboard shortcuts were removed, along with the Ctrl K badge: search opens by click' } },
    ],
  },
  {
    versao: '2.4',
    data: '2026-11-22',
    titulo: { pt: 'Widgets Markdown e Assistentes, avisos unificados', en: 'Markdown and Assistants widgets, unified notices' },
    resumo: {
      pt: 'Dois widgets novos, os alertas do dia no mesmo sistema de avisos do app e uma barra lateral mais estreita.',
      en: 'Two new widgets, day alerts in the app’s notice system and a narrower sidebar.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Widget Markdown: escreva e veja o resultado, com títulos, listas, tarefas, código, citações e tabelas', en: 'Markdown widget: write and preview with headings, lists, tasks, code, quotes and tables' } },
      { tipo: 'novo', texto: { pt: 'Widget Assistentes (Programação): cartões com avatar, nome e descrição; clicar abre a descrição completa', en: 'Assistants widget (Programming): cards with avatar, name and description; clicking opens the full description' } },
      { tipo: 'novo', texto: { pt: 'Na abertura, o “Powered by” abre à esquerda do ícone do AceleraDev', en: 'In the opening, “Powered by” unfolds to the left of the AceleraDev icon' } },
      { tipo: 'melhoria', texto: { pt: 'Os alertas do dia (como “está acontecendo”) usam os mesmos avisos flutuantes do resto do app', en: 'Day alerts (like “is happening”) use the same floating notices as the rest of the app' } },
      { tipo: 'melhoria', texto: { pt: 'Barra lateral mais estreita e Resumo financeiro mais compacto', en: 'Narrower sidebar and a more compact Financial summary' } },
      { tipo: 'melhoria', texto: { pt: 'Arrastar uma aba na barra lateral não a esconde mais ao passar por cima da lista', en: 'Dragging a sidebar tab no longer hides it while it passes over the list' } },
    ],
  },
  {
    versao: '2.3',
    data: '2026-11-22',
    titulo: { pt: 'Abertura nova e modo livre em seção própria', en: 'New opening and free mode in its own section' },
    resumo: {
      pt: 'A abertura do Handy foi refeita, com a logo do AceleraDev. Ligar o modo livre leva a guia para a seção Modo livre, e vários detalhes de widgets e prévias ficaram melhores.',
      en: 'Handy’s opening was rebuilt, with the AceleraDev logo. Turning on free mode moves the tab to the Free mode section, and several widget and preview details got better.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Abertura nova: o Handy entra, o nome sai de trás dele e a logo do AceleraDev aparece', en: 'New opening: Handy walks in, the name slides out from behind him and the AceleraDev logo appears' } },
      { tipo: 'novo', texto: { pt: 'Ligar o modo livre leva a guia para a seção Modo livre da barra lateral; desligar a devolve para Guias', en: 'Turning on free mode moves the tab to the Free mode section of the sidebar; turning it off sends it back to Tabs' } },
      { tipo: 'melhoria', texto: { pt: 'O Resumo financeiro preenche o widget, sem espaço vazio embaixo, e fica legível no celular', en: 'The Financial summary fills the widget, with no empty space below, and reads well on mobile' } },
      { tipo: 'melhoria', texto: { pt: 'As prévias da Matriz e da Tabela aparecem inteiras, sem texto cortado', en: 'The Matrix and Table previews show everything, with no cut-off text' } },
      { tipo: 'melhoria', texto: { pt: 'Em Adicionar widget, só um grupo fica aberto por vez', en: 'In Add widget, only one group stays open at a time' } },
    ],
  },
  {
    versao: '2.2',
    data: '2026-11-22',
    titulo: { pt: 'Uma mãozinha do AceleraDev', en: 'A helping hand from AceleraDev' },
    resumo: {
      pt: 'Nova página AceleraDev, no grupo Programação, sobre o programa e a comunidade que dá uma mãozinha a quem busca a primeira vaga em tecnologia.',
      en: 'A new AceleraDev page, in the Programming group, about the program and community that gives a helping hand to anyone looking for a first tech job.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Página AceleraDev no grupo Programação, com o que o programa oferece e o link para conhecer', en: 'AceleraDev page in the Programming group, with what the program offers and a link to check it out' } },
    ],
  },
  {
    versao: '2.1',
    data: '2026-11-20',
    titulo: { pt: 'Seu planejamento na conta e Matriz estilo Trello', en: 'Your planning in your account and a Trello-style Matrix' },
    resumo: {
      pt: 'Seu planejamento fica salvo na conta e aparece igual em qualquer aparelho. A Matriz ganhou etiquetas, prazo, checklist e detalhes do item.',
      en: 'Your planning is saved in your account and looks the same on any device. The Matrix gained labels, due dates, checklists and item details.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Seu planejamento fica salvo na conta e sincronizado entre aparelhos; sem internet, o Handy guarda no navegador e envia quando a conexão voltar', en: 'Your planning is saved in your account and synced across devices; offline, Handy keeps it in the browser and sends it when the connection is back' } },
      { tipo: 'novo', texto: { pt: 'Matriz com etiquetas, prazo, checklist, concluído e detalhes do item, no estilo Trello', en: 'Matrix with labels, due date, checklist, done state and item details, Trello-style' } },
      { tipo: 'melhoria', texto: { pt: 'Mostrar senha no login e aviso exato quando o e-mail ou a senha estão incorretos', en: 'Show password on sign-in and an exact warning when the e-mail or password is incorrect' } },
      { tipo: 'melhoria', texto: { pt: 'Para apagar uma seta, basta selecioná-la e apertar Delete (o X saiu)', en: 'To delete an arrow, just select it and press Delete (the X is gone)' } },
    ],
  },
  {
    versao: '2.0',
    data: '2026-11-13',
    titulo: { pt: 'Painel pelo teclado e cópia dos seus dados', en: 'Keyboard control and a copy of your data' },
    resumo: {
      pt: 'Dá para mover e redimensionar widgets só com o teclado, baixar e restaurar uma cópia dos seus dados e apagar tudo de um aparelho compartilhado.',
      en: 'You can move and resize widgets with the keyboard only, download and restore a copy of your data and wipe a shared device.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Na edição da guia, a alça de cada widget aceita setas (mover) e Shift + setas (redimensionar)', en: 'In tab editing, each widget handle accepts arrow keys (move) and Shift + arrows (resize)' } },
      { tipo: 'novo', texto: { pt: 'No menu da conta: baixar uma cópia dos seus dados, restaurar de uma cópia e sair apagando os dados do aparelho', en: 'In the account menu: download a copy of your data, restore from a copy and sign out wiping the device' } },
      { tipo: 'melhoria', texto: { pt: 'A Lixeira fica afastada das guias, com o espaço de duas abas; nova aba Notas só com o widget Texto (o antigo editor de Notas saiu)', en: 'The Trash sits apart from the tabs, with room for two tabs; new Notes tab with just the Text widget (the old Notes editor is gone)' } },
      { tipo: 'novo', texto: { pt: 'Plugin do Obsidian (pasta obsidian-handy): tarefas de hoje nas notas, criar tarefa por uma linha e concluir pelas caixas marcadas; token de acesso só para tarefas, em Plugins', en: 'Obsidian plugin (obsidian-handy folder): today’s tasks in your notes, create a task from a line and complete by checked boxes; access token for tasks only, in Plugins' } },
      { tipo: 'novo', texto: { pt: 'Widgets Tabela, Kanban e Matriz, como no Miro: a Tabela com colunas de tipo (texto, número, data, status, caixa), o Kanban com cartões que se arrastam entre colunas e a Matriz (urgente × importante) com itens que se arrastam entre células', en: 'Table, Kanban and Matrix widgets, like Miro: a Table with typed columns (text, number, date, status, checkbox), a Kanban with cards you drag between columns and a Matrix (urgent × important) with items you drag between cells' } },
      { tipo: 'novo', texto: { pt: 'Modo livre mais Miro: área bem maior, também para a esquerda e para cima, zoom de 10% a 100% e mover a área segurando o botão direito do mouse; segurar um widget por 0,15 s entra na edição', en: 'Free mode more like Miro: a much larger area, also to the left and upwards, zoom from 10% to 100% and moving around by holding the right mouse button; holding a widget for 0.15 s enters editing' } },
      { tipo: 'novo', texto: { pt: 'No modo livre, clique num widget e arraste um dos quatro losangos (menores agora) até outro para ligar com uma seta azul que sai e chega nos lados escolhidos; soltando no vazio, o Handy sugere widgets para criar', en: 'In free mode, click a widget and drag a diamond to another one to link them with a blue arrow; dropping on empty space suggests widgets to create' } },
      { tipo: 'novo', texto: { pt: 'Widget Diagrama: você escreve o código (Mermaid) e ele desenha fluxograma, sequência, classes ou linha do tempo, com modelos para começar', en: 'Diagram widget: you write the code (Mermaid) and it draws a flowchart, sequence, class diagram or timeline, with templates to start' } },
      { tipo: 'novo', texto: { pt: 'Novo conjunto “Modo livre” na barra lateral: áreas livres, que são sempre estilo Miro (sem o ícone do modo livre). Nas outras guias o ícone continua ligando e desligando', en: 'New “Free mode” set in the sidebar: free areas, which are always Miro-style (without the free-mode icon). In the other tabs the icon still turns it on and off' } },
      { tipo: 'melhoria', texto: { pt: 'Editar guia sem o botão Adicionar widget (os widgets entram pela página de cada componente e pelas setas); o ícone do modo livre ficou entre Nova tarefa e Editar guia', en: 'Edit tab without the Add widget button (widgets come from each component page and from the arrows); the free-mode icon now sits between New task and Edit tab' } },
      { tipo: 'melhoria', texto: { pt: 'Cabeçalho mais limpo: Aparência, modo noturno e Plugins saíram dos ícones do topo e ficam só nas abas; “Aparência” virou “Geral” e perdeu a parte de Estrutura (a troca continua nos ícones do topo)', en: 'Cleaner header: Appearance, night mode and Plugins left the top icons and live only in the tabs; “Appearance” became “General” and lost the Layout section (the switch is still in the top icons)' } },
      { tipo: 'melhoria', texto: { pt: 'No modo livre a área cresce junto com os widgets: sobram sempre 2 telas além do mais afastado, em qualquer lado', en: 'In free mode the area grows with the widgets: 2 screens are always left beyond the farthest one, on any side' } },
      { tipo: 'novo', texto: { pt: 'Soltar um widget fora da primeira tela liga o modo livre sozinho: o zoom se afasta devagar e o fundo de pontos aparece; a guia continua em Guias', en: 'Dropping a widget outside the first screen turns free mode on by itself: the zoom eases out and the dotted background fades in; the tab stays in Tabs' } },
      { tipo: 'melhoria', texto: { pt: 'Cabeçalho: Adicionar widget voltou, entre Nova tarefa e Editar guia, e o ícone do modo livre ficou depois de Editar guia; no modo livre, Restaurar padrão não mexe mais no zoom', en: 'Header: Add widget is back, between New task and Edit tab, and the free-mode icon now comes after Edit tab; in free mode, Restore default no longer touches the zoom' } },
      { tipo: 'melhoria', texto: { pt: 'Plugins agora é uma seção da página Geral (que ganhou um ícone de engrenagem); o seletor de idioma saiu do cabeçalho e fica só em Geral', en: 'Plugins is now a section of the General page (which got a gear icon); the language selector left the header and lives only in General' } },
      { tipo: 'melhoria', texto: { pt: 'Aviso quando o navegador não consegue salvar (armazenamento cheio ou bloqueado)', en: 'Warning when the browser cannot save (storage full or blocked)' } },
      { tipo: 'melhoria', texto: { pt: 'Segurança: política de conteúdo (CSP), e-mail só para a sua conta e tokens dos plugins cifrados no servidor', en: 'Security: content policy (CSP), e-mail only to your account and plugin tokens encrypted on the server' } },
    ],
  },
  {
    versao: '1.9',
    data: '2026-11-12',
    titulo: { pt: 'Zoom no painel e Handy sempre à mão', en: 'Board zoom and Handy always at hand' },
    resumo: {
      pt: 'Dá para afastar o painel para ver tudo de uma vez, o Handy virou uma aba fixa e o Code reconhece a linguagem sozinho.',
      en: 'You can zoom the board out to see everything at once, Handy is now a fixed tab and Code detects the language by itself.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Modo livre, como no Miro: a roda do mouse afasta e aproxima (10% a 100%) widgets e conteúdo juntos; o zoom fica guardado na guia', en: 'Free mode, like Miro: the mouse wheel zooms (10% to 100%) widgets and content together; the zoom is kept per tab' } },
      { tipo: 'melhoria', texto: { pt: 'O Handy agora é uma aba fixa, não mais uma guia', en: 'Handy is now a fixed tab, no longer a tab you create' } },
      { tipo: 'melhoria', texto: { pt: 'Code descobre a linguagem pelo código e ajusta a extensão do arquivo', en: 'Code detects the language from the code and sets the file extension' } },
      { tipo: 'melhoria', texto: { pt: 'Removido “Primeiros passos”; as versões passaram a ter dois números (1.9, 2.0…)', en: '“Getting started” removed; versions now use two numbers (1.9, 2.0…)' } },
    ],
  },
  {
    versao: '1.8',
    data: '2026-11-12',
    titulo: { pt: 'Painel mais livre e mais fluido', en: 'A freer, smoother board' },
    resumo: {
      pt: 'Arrastar widgets ficou fluido, a guia cresce para os lados como um quadro branco e segurar um widget já entra em edição.',
      en: 'Dragging widgets is smooth, tabs grow sideways like a whiteboard and holding a widget enters edit mode.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'A guia cresce para a direita, como no Miro: em edição, sobra uma tela vazia ao lado', en: 'Tabs grow to the right, like Miro: in edit mode there is an empty screen alongside' } },
      { tipo: 'novo', texto: { pt: 'Segure o topo de um widget para entrar em “Editar guia” e já arrastar', en: 'Hold the top of a widget to enter “Edit tab” and start dragging' } },
      { tipo: 'melhoria', texto: { pt: 'Arrastar e redimensionar widgets ficou fluido, sem engasgos', en: 'Dragging and resizing widgets is now smooth' } },
      { tipo: 'novo', texto: { pt: 'Contato único ou lista no mesmo widget, com um ícone para trocar', en: 'Single contact or a list in the same widget, with an icon to switch' } },
      { tipo: 'novo', texto: { pt: '“Nova guia” em grupos, com os modelos novos Programação e Contatos', en: '“New tab” in groups, with the new Programming and Contacts templates' } },
      { tipo: 'melhoria', texto: { pt: 'Telegram com capa azul do Handy no resumo, mensagens mais caprichadas e menu de comandos', en: 'Telegram summary with Handy’s blue cover, nicer messages and a command menu' } },
      { tipo: 'melhoria', texto: { pt: 'Início explica os plugins e como montar o painel do seu jeito', en: 'Home explains the plugins and how to arrange your board' } },
      { tipo: 'melhoria', texto: { pt: 'Aparência reúne tudo de cores e visual (a página Cores foi juntada a ela)', en: 'Appearance brings all colors and looks together (the Colors page merged into it)' } },
      { tipo: 'melhoria', texto: { pt: 'Código virou Code space; Timer, Contato e Despesas fixas ganharam explicação', en: 'Code is now Code space; Timer, Contact and Fixed expenses got explanations' } },
    ],
  },
  {
    versao: '1.7',
    data: '2026-11-12',
    titulo: { pt: 'Guias favoritas e lixeira', en: 'Favorite tabs and trash' },
    resumo: {
      pt: 'Guias ganham estrela de favorita e uma lixeira, os contatos recolhem e viram lista, e o Início apresenta o Handy.',
      en: 'Tabs get a favorite star and a trash, contacts fold down and come as a list, and Home introduces Handy.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Favoritar guias: as favoritas aparecem no topo da barra lateral', en: 'Favorite tabs: favorites show up at the top of the sidebar' } },
      { tipo: 'novo', texto: { pt: 'Lixeira das guias, abaixo de “Nova guia”: restaure ou apague de vez; some sozinha em 30 dias', en: 'Tab trash, under “New tab”: restore or delete for good; empties itself after 30 days' } },
      { tipo: 'novo', texto: { pt: 'Lista de contatos: uma pessoa por linha, e a seta abre o apelido e o telefone', en: 'Contact list: one person per row, and the arrow opens nickname and phone' } },
      { tipo: 'melhoria', texto: { pt: 'O Contato recolhe para só a foto e o nome', en: 'The Contact card folds down to just photo and name' } },
      { tipo: 'melhoria', texto: { pt: 'Início com a apresentação do Handy e números que sobem ao abrir', en: 'Home introduces Handy, with numbers that rise when it opens' } },
      { tipo: 'melhoria', texto: { pt: '“Peça ao Handy” com a fonte do app, em vez de fonte de código', en: '“Ask Handy” in the app’s font instead of a code font' } },
      { tipo: 'melhoria', texto: { pt: 'O widget Anotações saiu do catálogo (as páginas escritas continuam guardadas)', en: 'The Notes widget left the catalog (written pages are still kept)' } },
    ],
  },
  {
    versao: '1.6',
    data: '2026-11-12',
    titulo: { pt: 'Plugins conectados', en: 'Connected plugins' },
    resumo: {
      pt: 'Google Agenda, Telegram e e-mail passam a funcionar de verdade, e o widget Código ganha o visual do IntelliJ ou do VS Code.',
      en: 'Google Calendar, Telegram and e-mail now really work, and the Code widget gets the IntelliJ or VS Code look.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Telegram: mande “dentista quinta às 15h” ao bot do Handy e a tarefa entra na agenda; /hoje mostra o dia', en: 'Telegram: send “dentist Thursday 3pm” to the Handy bot and the task lands in your schedule; /hoje shows your day' } },
      { tipo: 'novo', texto: { pt: 'Google Agenda: cada tarefa nova vira um evento azul na sua agenda, com a repetição semanal', en: 'Google Calendar: every new task becomes a blue event in your calendar, with the weekly repeat' } },
      { tipo: 'novo', texto: { pt: 'E-mail e Telegram: o resumo do dia chega toda manhã às 7h, com a cara do Handy', en: 'E-mail and Telegram: the day’s summary arrives every morning at 7am, in Handy’s look' } },
      { tipo: 'novo', texto: { pt: 'Widget Código no estilo do IntelliJ ou do VS Code, escuro ou claro', en: 'Code widget in IntelliJ or VS Code style, dark or light' } },
      { tipo: 'novo', texto: { pt: 'Página Plugins, na barra lateral: conectar, testar e desconectar cada plugin, com o passo a passo', en: 'Plugins page, in the sidebar: connect, test and disconnect each plugin, step by step' } },
      { tipo: 'melhoria', texto: { pt: 'O ícone de plugins ao lado do perfil ficou só com as chaves de ligar e desligar, com os ícones do Google Agenda e do Telegram', en: 'The plugins icon next to your profile now only has on/off switches, with the Google Calendar and Telegram icons' } },
    ],
  },
  {
    versao: '1.5',
    data: '2026-11-12',
    titulo: { pt: 'Dia, semana e mês num widget só', en: 'Day, week and month in one widget' },
    resumo: {
      pt: 'Atividades, despesas e tarefas escolhem o período no próprio widget, e o calendário anda junto com a programação.',
      en: 'Activities, expenses and tasks pick the period in the widget itself, and the calendar moves together with the schedule.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Widget Código, num grupo novo de Programação: uma área no estilo de uma IDE para colar, escrever e guardar código', en: 'Code widget, in a new Programming group: an IDE-style area to paste, write and keep code' } },
      { tipo: 'novo', texto: { pt: 'Ícone de plugins ao lado do perfil: Google Agenda, Telegram e e-mail para ativar e configurar (as conexões chegaram na 1.6)', en: 'Plugins icon next to your profile: Google Calendar, Telegram and e-mail to turn on and set up (connections arrived in 1.6)' } },
      { tipo: 'novo', texto: { pt: 'Atividades, Despesas, Tarefas e Concluídas e pendentes com Dia, Semana e Mês no mesmo widget, pelo ícone no topo', en: 'Activities, Expenses, Tasks and Done and pending with Day, Week and Month in the same widget, from the icon at the top' } },
      { tipo: 'novo', texto: { pt: 'Semanas e meses com mais atividades: as últimas 8 semanas e os últimos 12 meses', en: 'Busiest weeks and months: the last 8 weeks and the last 12 months' } },
      { tipo: 'novo', texto: { pt: 'Tarefas do mês, num checklist separado por dia', en: 'Tasks of the month, in a checklist split by day' } },
      { tipo: 'novo', texto: { pt: 'Calendário e Programação Semanal da mesma guia andam juntos ao trocar de data', en: 'Calendar and Weekly schedule in the same tab move together when you change the date' } },
      { tipo: 'melhoria', texto: { pt: 'Trocar de semana ou de mês desliza suave, sem a tela piscar carregando', en: 'Switching week or month slides smoothly, without the screen flashing while loading' } },
      { tipo: 'melhoria', texto: { pt: 'Abertura nova: o nome Handy sai de trás do mascote', en: 'New opening: the Handy name slides out from behind the mascot' } },
      { tipo: 'melhoria', texto: { pt: 'Páginas de explicação com os blocos aparecendo conforme você rola', en: 'Explanation pages with blocks appearing as you scroll' } },
      { tipo: 'melhoria', texto: { pt: 'Componentes do Início separados nos mesmos grupos do “Adicionar widget”', en: 'Home components split into the same groups as “Add widget”' } },
      { tipo: 'melhoria', texto: { pt: 'A mãozinha anda num ciclo: barra lateral, sem barra, barra no topo, e volta pelo mesmo caminho', en: 'The hand cycles: sidebar, no bar, top bar, and back the same way' } },
      { tipo: 'melhoria', texto: { pt: 'Roadmap novo: sua conta (entrar com o Google, finanças salvas na conta) e plugins de comunicação', en: 'New roadmap: your account (sign in with Google, finances saved to your account) and communication plugins' } },
      { tipo: 'melhoria', texto: { pt: 'Prévias da Programação Semanal, do Resumo financeiro e da galeria de calendários no tamanho certo', en: 'Weekly schedule, Financial summary and calendar gallery previews at the right size' } },
      { tipo: 'melhoria', texto: { pt: 'Proteção contra excesso de tentativas de login e de mensagens ao Handy', en: 'Protection against too many sign-in attempts and messages to Handy' } },
    ],
  },
  {
    versao: '1.4',
    data: '2026-11-12',
    titulo: { pt: 'Novos widgets e guias fixadas', en: 'New widgets and pinned tabs' },
    resumo: {
      pt: 'Timer, Contato e Despesas fixas, uma guia de Gráficos com todos os tipos e guias que não se apagam por engano.',
      en: 'Timer, Contact and Fixed expenses, a Charts tab with every type and tabs that can’t be deleted by accident.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Widgets Timer da próxima tarefa, Contato, Despesas fixas e Gasto no mês', en: 'Next-task Timer, Contact, Fixed expenses and Monthly spending widgets' } },
      { tipo: 'novo', texto: { pt: 'Concluídas e pendentes, e a guia Gráficos com colunas, barras, rosca, linha e radar', en: 'Done and pending, and the Charts tab with columns, bars, donut, line and radar' } },
      { tipo: 'novo', texto: { pt: 'Guias fixadas: não podem ser excluídas por engano', en: 'Pinned tabs: they can’t be deleted by accident' } },
      { tipo: 'novo', texto: { pt: 'Clicar no nome da página amplia o painel para o site todo', en: 'Clicking the page name expands the panel to the whole site' } },
      { tipo: 'melhoria', texto: { pt: 'Finanças com números que sobem e gráficos que crescem ao abrir', en: 'Finance with numbers that count up and charts that grow when opened' } },
      { tipo: 'melhoria', texto: { pt: 'O Handy responde em frases curtas, uma de cada vez', en: 'Handy answers in short sentences, one at a time' } },
    ],
  },
  {
    versao: '1.3',
    data: '2026-11-11',
    titulo: { pt: 'Painel que rola e calendário com seis visões', en: 'Scrolling board and a six-view calendar' },
    resumo: {
      pt: 'A guia cresce para baixo quando enche, o calendário ganha seis visões e o menu lateral se esconde.',
      en: 'The tab grows downwards when full, the calendar gets six views and the side menu hides away.',
    },
    mudancas: [
      { tipo: 'novo', texto: { pt: 'Calendário com Dia, Semana, Mês, Trimestre, Ano e Lista, escolhidos em cada widget', en: 'Calendar with Day, Week, Month, Quarter, Year and List, chosen per widget' } },
      { tipo: 'novo', texto: { pt: 'Despesas de hoje e da semana na guia Finanças', en: 'Today’s and this week’s expenses in the Finance tab' } },
      { tipo: 'novo', texto: { pt: '“Adicionar widget” em grupos que abrem e fecham', en: '“Add widget” in groups that open and close' } },
      { tipo: 'melhoria', texto: { pt: 'Painel sempre rola: uma guia cheia ganha espaço abaixo em vez de recusar', en: 'The board always scrolls: a full tab gains room below instead of refusing' } },
      { tipo: 'melhoria', texto: { pt: 'O menu lateral se esconde ao clicar na mãozinha', en: 'The side menu hides when you click the hand' } },
      { tipo: 'melhoria', texto: { pt: 'Alertas do dia num canto, por cima do painel', en: 'Daily alerts in a corner, over the board' } },
      { tipo: 'melhoria', texto: { pt: 'Seus dados locais voltam certinhos ao recarregar a página', en: 'Your local data comes back correctly when you reload the page' } },
      { tipo: 'melhoria', texto: { pt: 'Calendário e cabeçalhos se ajustam ao tamanho do widget', en: 'Calendar and headers adjust to the widget size' } },
    ],
  },
  {
    versao: '1.2',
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
    versao: '1.1',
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
    versao: '1.0',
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

/** O que ainda falta para o usuário, na ordem em que deve chegar. */
export const ETAPAS: Etapa[] = [
  {
    versao: '2.15',
    estado: 'proximo',
    titulo: { pt: 'Sua conta', en: 'Your account' },
    resumo: {
      pt: 'Entrar com uma conta e ter o planejamento salvo nela, não só neste navegador.',
      en: 'Sign in with an account and keep your planning in it, not just in this browser.',
    },
    itens: [
      {
        nome: { pt: 'Entrar com o Google', en: 'Sign in with Google' },
        texto: { pt: 'Além de e-mail e senha (que já existem), entrar com a conta Google em um clique, a mesma que liga o Google Agenda.', en: 'Besides e-mail and password (already there), sign in with your Google account in one click, the same one that connects Google Calendar.' },
      },
      {
        nome: { pt: 'Guias e anotações na conta', en: 'Tabs and notes in your account' },
        texto: { pt: 'As guias, os widgets, as anotações e o código também passam a ficar na conta.', en: 'Tabs, widgets, notes and code move to your account too.' },
      },
    ],
  },
  {
    versao: '2.16',
    estado: 'planejado',
    titulo: { pt: 'Plugins, parte 2', en: 'Plugins, part 2' },
    resumo: {
      pt: 'Google Agenda, Telegram e e-mail já funcionam (1.6). O próximo passo é a conversa ir nos dois sentidos.',
      en: 'Google Calendar, Telegram and e-mail already work (1.6). Next, the conversation goes both ways.',
    },
    itens: [
      {
        nome: { pt: 'Editar e excluir no Google Agenda', en: 'Edit and delete in Google Calendar' },
        texto: { pt: 'Hoje só a tarefa nova vai para o Google; mudar ou apagar no Handy também vai mudar o evento.', en: 'Today only new tasks go to Google; changing or deleting in Handy will update the event too.' },
      },
      {
        nome: { pt: 'Eventos do Google no Handy', en: 'Google events in Handy' },
        texto: { pt: 'Os compromissos que você marca direto no Google Agenda aparecendo no calendário do Handy.', en: 'Appointments you add straight in Google Calendar showing up in Handy’s calendar.' },
      },
      {
        nome: { pt: 'Resumo no seu fuso e lembretes', en: 'Summary in your time zone and reminders' },
        texto: { pt: 'O resumo às 7h do seu fuso horário e um aviso pelo Telegram antes de cada tarefa.', en: 'The summary at 7am in your own time zone and a Telegram heads-up before each task.' },
      },
    ],
  },
  {
    versao: '2.17',
    estado: 'planejado',
    titulo: { pt: 'Mais do dia a dia', en: 'More for every day' },
    resumo: { pt: 'Terminar o que a nova estrutura começou e levar as finanças adiante.', en: 'Finish what the new layout started and take finance further.' },
    itens: [
      {
        nome: { pt: 'Lembretes fora do app', en: 'Reminders outside the app' },
        texto: { pt: 'Notificações do navegador para as tarefas do dia, mesmo com o Handy em segundo plano.', en: 'Browser notifications for the day’s tasks, even with Handy in the background.' },
      },
      {
        nome: { pt: 'Orçamento por categoria', en: 'Budget by category' },
        texto: { pt: 'Definir um teto por categoria e ver quanto falta para estourar.', en: 'Set a cap per category and see how close you are.' },
      },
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
]
