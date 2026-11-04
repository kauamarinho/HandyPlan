import { ProximaSaida } from '../widgets/ProximaSaida'
import { Calendario } from '../widgets/Calendario'
import { ListaTarefas } from '../widgets/ListaTarefas'
import { Proximos } from '../widgets/Proximos'
import { LinhaDoDia } from '../widgets/LinhaDoDia'
import { LocaisWidget } from '../widgets/LocaisWidget'

/** Guia "Início": painel de widgets em três colunas. */
export default function Inicio() {
  const coluna = 'flex min-w-0 flex-col gap-3 lg:h-[calc(100dvh-7.25rem)]'
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <div className={coluna}>
        <ProximaSaida />
        <Calendario />
      </div>
      <div className={coluna}>
        <ListaTarefas />
        <Proximos />
      </div>
      <div className={coluna}>
        <LinhaDoDia />
        <LocaisWidget />
      </div>
    </div>
  )
}
