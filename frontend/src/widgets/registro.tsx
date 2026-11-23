import { lazy, type ComponentType, type ReactNode } from 'react'
import { Columns3, Grid2x2, Workflow, Table2, Bot, CodeXml, FileText, TrendingDown, Contact, Timer as TimerIcon, Calendar, CircleCheckBig, CalendarDays, CalendarClock, CalendarRange, ChartLine, ChartPie, ClipboardList, FolderTree, Hand, List, ListChecks, Paperclip, Receipt, SquareCheck, Trophy, Type, Wallet, Image as ImageIcon } from 'lucide-react'
import { Calendario } from './Calendario'
import { Semana } from './Semana'
import { TarefasDiarias } from './TarefasDiarias'
import { ListaTarefas } from './ListaTarefas'
import { AtividadesMaisFeitas, DiasMaisAtivos, TarefasSituacao } from './Atividades'
import { Eventos } from './Eventos'
import { Texto } from './Texto'
import { Imagem } from './Imagem'
import { Arquivos, Lista, Topicos } from './Blocos'
import { Formulario } from './Formulario'
import { DespesasFixas } from './DespesasFixas'
import { criarWidgetDoAgente } from './Agentes'
import { AGENTES } from './agentes.config'
import { Markdown } from './Markdown'
import { Timer } from './Timer'
import { Contato } from './Contato'
import { Codigo } from './Codigo'
import { Tabela } from './Tabela'
import { Kanban } from './Kanban'
import { Matriz } from './Matriz'
// O Mermaid só carrega quando o primeiro diagrama aparece
const Diagrama = lazy(() => import('./Diagrama').then((m) => ({ default: m.Diagrama })))
import { Despesas, FinCategorias, FinFluxo, FinLancamentos, FinResumo } from './Financas'
import type { TipoWidget } from '../stores/guiasStore'

// O chat traz o Handy em WebGL: só carrega quando aparece.
const HandyChat = lazy(() => import('./HandyChat').then((m) => ({ default: m.HandyChat })))

export type CategoriaWidget = 'agenda' | 'tarefas' | 'analise' | 'conteudo' | 'programacao' | 'financas' | 'ia'

/** Ordem e nomes dos grupos do catálogo de componentes */
export const CATEGORIAS: Record<CategoriaWidget, string> = {
  agenda: 'Agenda',
  tarefas: 'Tarefas',
  analise: 'Análise',
  conteudo: 'Conteúdo',
  programacao: 'Programação',
  financas: 'Finanças',
  ia: 'Handy',
}

export interface DefinicaoWidget {
  titulo: string
  icone: ReactNode
  descricao: string
  /** Grupo no catálogo de componentes da barra lateral */
  categoria: CategoriaWidget
  /** Tamanho sugerido ao adicionar (em células da grade) */
  w: number
  h: number
  /** widgetId: widgets com conteúdo próprio por instância (ex.: Texto) */
  Componente: ComponentType<{ className?: string; widgetId?: string; opcoes?: Record<string, string> }>
}

/** Cada agente do arquivo de config é um widget próprio (tipo "agente-<id>"), no catálogo de Programação. */
const WIDGETS_DOS_AGENTES = Object.fromEntries(
  AGENTES.map((a) => [
    `agente-${a.id}`,
    { titulo: a.nome, icone: <Bot />, descricao: a.descricao, categoria: 'programacao', w: 3, h: 6, Componente: criarWidgetDoAgente(a) } satisfies DefinicaoWidget,
  ]),
) as Record<`agente-${string}`, DefinicaoWidget>

export const WIDGETS: Record<TipoWidget, DefinicaoWidget> = {
  ...WIDGETS_DOS_AGENTES,
  calendario: { titulo: 'Calendário', icone: <Calendar />, descricao: 'Mês, semana ou dia, com os compromissos escritos', categoria: 'agenda', w: 6, h: 7, Componente: Calendario },
  programacao: { titulo: 'Programação Semanal', icone: <CalendarRange />, descricao: 'Blocos de horário da semana', categoria: 'agenda', w: 8, h: 6, Componente: Semana },
  tarefasDiarias: { titulo: 'Tarefas', icone: <SquareCheck />, descricao: 'Do dia, da semana ou do mês, para marcar como feitas', categoria: 'tarefas', w: 4, h: 6, Componente: TarefasDiarias },
  atividades: { titulo: 'Atividades mais feitas', icone: <Trophy />, descricao: 'Ranking das atividades da agenda', categoria: 'analise', w: 6, h: 6, Componente: AtividadesMaisFeitas },
  diasAtivos: { titulo: 'Atividades por período', icone: <CalendarDays />, descricao: 'Atividades por dia da semana, por semana ou por mês', categoria: 'analise', w: 6, h: 6, Componente: DiasMaisAtivos },
  handy: { titulo: 'Handy', icone: <Hand />, descricao: 'Chat com o agente de planejamento, em 3D', categoria: 'ia', w: 6, h: 10, Componente: HandyChat },
  eventos: { titulo: 'Eventos', icone: <CalendarClock />, descricao: 'Compromissos de hoje e os próximos', categoria: 'agenda', w: 4, h: 6, Componente: Eventos },
  markdown: { titulo: 'Markdown', icone: <FileText />, descricao: 'Escreva em Markdown e veja o resultado: títulos, listas, tarefas, código, citações e tabelas', categoria: 'conteudo', w: 6, h: 7, Componente: Markdown },
  texto: { titulo: 'Texto', icone: <Type />, descricao: 'Texto livre com várias fontes, tamanhos e cores', categoria: 'conteudo', w: 4, h: 4, Componente: Texto },
  imagem: { titulo: 'Imagem', icone: <ImageIcon />, descricao: 'Uma imagem sua, salva no navegador', categoria: 'conteudo', w: 6, h: 6, Componente: Imagem },
  arquivos: { titulo: 'Arquivos', icone: <Paperclip />, descricao: 'Envie e guarde arquivos, com download', categoria: 'conteudo', w: 4, h: 6, Componente: Arquivos },
  topicos: { titulo: 'Tópicos', icone: <FolderTree />, descricao: 'Um assunto organizado em níveis que abrem e fecham', categoria: 'conteudo', w: 4, h: 6, Componente: Topicos },
  lista: { titulo: 'Lista', icone: <List />, descricao: 'Itens livres para marcar, com rolagem', categoria: 'conteudo', w: 4, h: 6, Componente: Lista },
  formulario: { titulo: 'Formulário', icone: <ClipboardList />, descricao: 'Monte um formulário, preencha e gere um PDF ou envie por e-mail', categoria: 'conteudo', w: 5, h: 8, Componente: Formulario },
  finResumo: { titulo: 'Resumo financeiro', icone: <Wallet />, descricao: 'Saldo, receitas e despesas do mês', categoria: 'financas', w: 12, h: 3, Componente: FinResumo },
  finLancamentos: { titulo: 'Lançamentos', icone: <Receipt />, descricao: 'Registre receitas e despesas', categoria: 'financas', w: 5, h: 8, Componente: FinLancamentos },
  finCategorias: { titulo: 'Despesas por categoria', icone: <ChartPie />, descricao: 'Para onde o dinheiro do mês foi', categoria: 'financas', w: 6, h: 5, Componente: FinCategorias },
  finDia: { titulo: 'Despesas', icone: <TrendingDown />, descricao: 'Quanto foi gasto no dia, na semana ou no mês', categoria: 'financas', w: 6, h: 5, Componente: Despesas },
  finFluxo: { titulo: 'Fluxo de caixa', icone: <ChartLine />, descricao: 'Receitas e despesas dos últimos 6 meses', categoria: 'financas', w: 6, h: 5, Componente: FinFluxo },
  tarefasSituacao: { titulo: 'Concluídas e pendentes', icone: <CircleCheckBig />, descricao: 'Quanto do dia, da semana ou do mês já foi feito', categoria: 'analise', w: 6, h: 6, Componente: TarefasSituacao },
  despesasFixas: { titulo: 'Despesas fixas', icone: <CalendarClock />, descricao: 'Contas mensais e quanto falta para cada vencimento', categoria: 'financas', w: 5, h: 6, Componente: DespesasFixas },
  timer: { titulo: 'Timer', icone: <TimerIcon />, descricao: 'Contagem da próxima tarefa, com uma barra que enche', categoria: 'tarefas', w: 5, h: 2, Componente: Timer },
  contato: { titulo: 'Contato', icone: <Contact />, descricao: 'Uma pessoa ou uma lista: foto, nome, apelido e telefone', categoria: 'conteudo', w: 3, h: 6, Componente: Contato },
  tarefas: { titulo: 'Todas as tarefas', icone: <ListChecks />, descricao: 'Lista completa com filtro de status', categoria: 'tarefas', w: 6, h: 6, Componente: ListaTarefas },
  tabela: { titulo: 'Tabela', icone: <Table2 />, descricao: 'Linhas e colunas com texto, números, datas, status e caixas de seleção', categoria: 'conteudo', w: 7, h: 7, Componente: Tabela },
  kanban: { titulo: 'Kanban', icone: <Columns3 />, descricao: 'Colunas com cartões que se arrastam: a fazer, em andamento, completo', categoria: 'conteudo', w: 8, h: 7, Componente: Kanban },
  matriz: { titulo: 'Matriz', icone: <Grid2x2 />, descricao: 'Uma grade de linhas por colunas, como a matriz de urgente e importante', categoria: 'conteudo', w: 6, h: 7, Componente: Matriz },
  diagrama: { titulo: 'Diagrama', icone: <Workflow />, descricao: 'Escreva o código (Mermaid) e veja o fluxograma, a sequência ou a linha do tempo', categoria: 'programacao', w: 7, h: 7, Componente: Diagrama },
  codigo: { titulo: 'Code', icone: <CodeXml />, descricao: 'Um espaço para código, no estilo do IntelliJ ou do VS Code, para colar, escrever e guardar', categoria: 'programacao', w: 7, h: 8, Componente: Codigo },
}
