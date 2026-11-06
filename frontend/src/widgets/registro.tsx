import { lazy, type ComponentType, type ReactNode } from 'react'
import { Calendar, CalendarDays, CalendarClock, CalendarRange, FileText, Hand, ListChecks, ListTodo, SquareCheck, Trophy, Type, Image as ImageIcon } from 'lucide-react'
import { Calendario } from './Calendario'
import { Semana } from './Semana'
import { TarefasDiarias } from './TarefasDiarias'
import { TarefasSemanais } from './TarefasSemanais'
import { ListaTarefas } from './ListaTarefas'
import { AtividadesMaisFeitas, DiasMaisAtivos } from './Atividades'
import { Eventos } from './Eventos'
import { Texto } from './Texto'
import { Imagem } from './Imagem'
import type { TipoWidget } from '../stores/guiasStore'

// O editor de anotações é a parte mais pesada do app: só carrega quando a guia abre.
const Notas = lazy(() => import('./Notas').then((m) => ({ default: m.Notas })))
// O chat traz o Handy em WebGL: também só carrega quando aparece.
const HandyChat = lazy(() => import('./HandyChat').then((m) => ({ default: m.HandyChat })))

export interface DefinicaoWidget {
  titulo: string
  icone: ReactNode
  descricao: string
  /** Tamanho sugerido ao adicionar (em células da grade) */
  w: number
  h: number
  /** widgetId: widgets com conteúdo próprio por instância (ex.: Texto) */
  Componente: ComponentType<{ className?: string; widgetId?: string }>
}

export const WIDGETS: Record<TipoWidget, DefinicaoWidget> = {
  calendario: { titulo: 'Calendário', icone: <Calendar />, descricao: 'Mês com marcas das tarefas', w: 4, h: 6, Componente: Calendario },
  programacao: { titulo: 'Programação Semanal', icone: <CalendarRange />, descricao: 'Blocos de horário da semana', w: 8, h: 6, Componente: Semana },
  tarefasDiarias: { titulo: 'Tarefas Diárias', icone: <SquareCheck />, descricao: 'Checklist das tarefas de hoje', w: 4, h: 6, Componente: TarefasDiarias },
  tarefasSemanais: { titulo: 'Tarefas Semanais', icone: <ListTodo />, descricao: 'Tarefas da semana por dia', w: 8, h: 6, Componente: TarefasSemanais },
  atividades: { titulo: 'Atividades mais feitas', icone: <Trophy />, descricao: 'Ranking das atividades da agenda', w: 6, h: 6, Componente: AtividadesMaisFeitas },
  diasAtivos: { titulo: 'Dias com mais atividades', icone: <CalendarDays />, descricao: 'Atividades por dia da semana', w: 6, h: 6, Componente: DiasMaisAtivos },
  handy: { titulo: 'Handy', icone: <Hand />, descricao: 'Chat com o agente de planejamento, em 3D', w: 6, h: 10, Componente: HandyChat },
  eventos: { titulo: 'Eventos', icone: <CalendarClock />, descricao: 'Compromissos de hoje e os próximos', w: 4, h: 6, Componente: Eventos },
  notas: { titulo: 'Anotações', icone: <FileText />, descricao: 'Páginas de notas em blocos, estilo Notion', w: 8, h: 8, Componente: Notas },
  texto: { titulo: 'Texto', icone: <Type />, descricao: 'Texto livre com várias fontes, tamanhos e cores', w: 4, h: 4, Componente: Texto },
  imagem: { titulo: 'Imagem', icone: <ImageIcon />, descricao: 'Uma imagem sua, salva no navegador', w: 6, h: 6, Componente: Imagem },
  tarefas: { titulo: 'Todas as tarefas', icone: <ListChecks />, descricao: 'Lista completa com filtro de status', w: 6, h: 6, Componente: ListaTarefas },
}
