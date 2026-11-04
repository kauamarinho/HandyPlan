import { Semana } from '../widgets/Semana'
import { ListaTarefas } from '../widgets/ListaTarefas'
import { Calendario } from '../widgets/Calendario'

/** Guia "Planejamento": semana em destaque, calendário do mês e lista de tarefas. */
export default function Planejamento() {
  return (
    <div className="flex flex-col gap-3">
      <Semana />
      <div className="grid gap-3 lg:grid-cols-2">
        <Calendario />
        <ListaTarefas />
      </div>
    </div>
  )
}
