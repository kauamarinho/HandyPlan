import { lazy, type ComponentType, type ReactNode } from 'react'
import { TrendingDown, Contact, Timer as TimerIcon, Calendar, CircleCheckBig, CalendarDays, CalendarClock, CalendarRange, ChartColumn, ChartLine, ChartPie, ClipboardList, FileText, FolderTree, Hand, List, ListChecks, ListTodo, Paperclip, Receipt, SquareCheck, Trophy, Type, Wallet, Image as ImageIcon } from 'lucide-react'
import { Calendario } from './Calendario'
import { Semana } from './Semana'
import { TarefasDiarias } from './TarefasDiarias'
import { TarefasSemanais } from './TarefasSemanais'
import { ListaTarefas } from './ListaTarefas'
import { AtividadesMaisFeitas, DiasMaisAtivos, TarefasSituacao } from './Atividades'
import { Eventos } from './Eventos'
import { Texto } from './Texto'
import { Imagem } from './Imagem'
import { Arquivos, Lista, Topicos } from './Blocos'
import { Formulario } from './Formulario'
import { DespesasFixas } from './DespesasFixas'
import { Timer } from './Timer'
import { Contato } from './Contato'
import { FinCategorias, FinDespesaDia, FinDespesaSemana, FinGastoMes, FinFluxo, FinLancamentos, FinResumo } from './Financas'
import type { TipoWidget } from '../stores/guiasStore'

// O editor de anotações é a parte mais pesada do app: só carrega quando a guia abre.
const Notas = lazy(() => import('./Notas').then((m) => ({ default: m.Notas })))
// O chat traz o Handy em WebGL: também só carrega quando aparece.
const HandyChat = lazy(() => import('./HandyChat').then((m) => ({ default: m.HandyChat })))

export type CategoriaWidget = 'agenda' | 'tarefas' | 'analise' | 'conteudo' | 'financas' | 'ia'

/** Ordem e nomes dos grupos do catálogo de componentes */
export const CATEGORIAS: Record<CategoriaWidget, string> = {
  agenda: 'Agenda',
  tarefas: 'Tarefas',
  analise: 'Análise',
  conteudo: 'Conteúdo',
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

export const WIDGETS: Record<TipoWidget, DefinicaoWidget> = {
  calendario: { titulo: 'Calendário', icone: <Calendar />, descricao: 'Mês, semana ou dia, com os compromissos escritos', categoria: 'agenda', w: 6, h: 7, Componente: Calendario },
  programacao: { titulo: 'Programação Semanal', icone: <CalendarRange />, descricao: 'Blocos de horário da semana', categoria: 'agenda', w: 8, h: 6, Componente: Semana },
  tarefasDiarias: { titulo: 'Tarefas Diárias', icone: <SquareCheck />, descricao: 'Checklist das tarefas de hoje', categoria: 'tarefas', w: 4, h: 6, Componente: TarefasDiarias },
  tarefasSemanais: { titulo: 'Tarefas Semanais', icone: <ListTodo />, descricao: 'Tarefas da semana por dia', categoria: 'tarefas', w: 8, h: 6, Componente: TarefasSemanais },
  atividades: { titulo: 'Atividades mais feitas', icone: <Trophy />, descricao: 'Ranking das atividades da agenda', categoria: 'analise', w: 6, h: 6, Componente: AtividadesMaisFeitas },
  diasAtivos: { titulo: 'Dias com mais atividades', icone: <CalendarDays />, descricao: 'Atividades por dia da semana', categoria: 'analise', w: 6, h: 6, Componente: DiasMaisAtivos },
  handy: { titulo: 'Handy', icone: <Hand />, descricao: 'Chat com o agente de planejamento, em 3D', categoria: 'ia', w: 6, h: 10, Componente: HandyChat },
  eventos: { titulo: 'Eventos', icone: <CalendarClock />, descricao: 'Compromissos de hoje e os próximos', categoria: 'agenda', w: 4, h: 6, Componente: Eventos },
  notas: { titulo: 'Anotações', icone: <FileText />, descricao: 'Páginas de notas em blocos, estilo Notion', categoria: 'conteudo', w: 8, h: 8, Componente: Notas },
  texto: { titulo: 'Texto', icone: <Type />, descricao: 'Texto livre com várias fontes, tamanhos e cores', categoria: 'conteudo', w: 4, h: 4, Componente: Texto },
  imagem: { titulo: 'Imagem', icone: <ImageIcon />, descricao: 'Uma imagem sua, salva no navegador', categoria: 'conteudo', w: 6, h: 6, Componente: Imagem },
  arquivos: { titulo: 'Arquivos', icone: <Paperclip />, descricao: 'Envie e guarde arquivos, com download', categoria: 'conteudo', w: 4, h: 6, Componente: Arquivos },
  topicos: { titulo: 'Tópicos', icone: <FolderTree />, descricao: 'Um assunto organizado em níveis que abrem e fecham', categoria: 'conteudo', w: 4, h: 6, Componente: Topicos },
  lista: { titulo: 'Lista', icone: <List />, descricao: 'Itens livres para marcar, com rolagem', categoria: 'conteudo', w: 4, h: 6, Componente: Lista },
  formulario: { titulo: 'Formulário', icone: <ClipboardList />, descricao: 'Monte um formulário, preencha e gere um PDF ou envie por e-mail', categoria: 'conteudo', w: 5, h: 8, Componente: Formulario },
  finResumo: { titulo: 'Resumo financeiro', icone: <Wallet />, descricao: 'Saldo, receitas e despesas do mês', categoria: 'financas', w: 12, h: 4, Componente: FinResumo },
  finLancamentos: { titulo: 'Lançamentos', icone: <Receipt />, descricao: 'Registre receitas e despesas', categoria: 'financas', w: 5, h: 8, Componente: FinLancamentos },
  finCategorias: { titulo: 'Despesas por categoria', icone: <ChartPie />, descricao: 'Para onde o dinheiro do mês foi', categoria: 'financas', w: 6, h: 5, Componente: FinCategorias },
  finDia: { titulo: 'Despesas de hoje', icone: <CalendarDays />, descricao: 'Quanto foi gasto hoje e no que', categoria: 'financas', w: 4, h: 5, Componente: FinDespesaDia },
  finSemana: { titulo: 'Despesas da semana', icone: <ChartColumn />, descricao: 'O gasto de cada dia da semana', categoria: 'financas', w: 6, h: 5, Componente: FinDespesaSemana },
  finFluxo: { titulo: 'Fluxo de caixa', icone: <ChartLine />, descricao: 'Receitas e despesas dos últimos 6 meses', categoria: 'financas', w: 6, h: 5, Componente: FinFluxo },
  tarefasSituacao: { titulo: 'Concluídas e pendentes', icone: <CircleCheckBig />, descricao: 'Quanto da semana já foi feito', categoria: 'analise', w: 6, h: 6, Componente: TarefasSituacao },
  finMes: { titulo: 'Gasto no mês', icone: <TrendingDown />, descricao: 'Quanto já foi gasto no mês, dia a dia, e a projeção até o fim', categoria: 'financas', w: 6, h: 5, Componente: FinGastoMes },
  despesasFixas: { titulo: 'Despesas fixas', icone: <CalendarClock />, descricao: 'Contas mensais e quanto falta para cada vencimento', categoria: 'financas', w: 5, h: 6, Componente: DespesasFixas },
  timer: { titulo: 'Timer', icone: <TimerIcon />, descricao: 'Contagem da próxima tarefa, com uma barra que enche', categoria: 'tarefas', w: 5, h: 2, Componente: Timer },
  contato: { titulo: 'Contato', icone: <Contact />, descricao: 'Foto, nome, apelido e telefone de uma pessoa', categoria: 'conteudo', w: 3, h: 6, Componente: Contato },
  tarefas: { titulo: 'Todas as tarefas', icone: <ListChecks />, descricao: 'Lista completa com filtro de status', categoria: 'tarefas', w: 6, h: 6, Componente: ListaTarefas },
}
