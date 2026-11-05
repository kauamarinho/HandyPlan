import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Widget, BotaoIcone } from '../components/Widget'
import { Erro } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
import { useUiStore } from '../stores/uiStore'
import { useCorDaTarefa } from '../lib/cores'
import {
  chaveOcorrencia,
  formatarHora,
  inicioDaSemana,
  inicioDoDia,
  mesmoDia,
  paraISODia,
  somarDias,
  tarefasDoDia,
} from '../lib/datas'

const SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const MAX_BARRAS = 3
/** Calendário compacto: número do dia e barras coloridas para as tarefas, uma embaixo da outra. Preenche a altura do widget. */
export function Calendario({ className = '' }: { className?: string }) {
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const editar = useUiStore((s) => s.editarTarefa)
  const corDe = useCorDaTarefa()
  const hoje = inicioDoDia(new Date())

  const inicio = inicioDaSemana(mes)
  const dias = useMemo(() => Array.from({ length: 42 }, (_, i) => somarDias(inicio, i)), [inicio.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  const { data, isError, refetch } = useTarefasPeriodo(paraISODia(dias[0]), paraISODia(dias[41]))

  const mover = (n: number) => setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1))
  const rotuloMes = mes.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')

  return (
    <Widget
      icone={<Calendar />}
      titulo="Calendário"
      className={className}
      preencher
      acao={
        <>
          <BotaoIcone rotulo="Mês anterior" onClick={() => mover(-1)}>
            <ChevronLeft aria-hidden className="size-4" />
          </BotaoIcone>
          <button type="button"
            onClick={() => setMes(new Date(hoje.getFullYear(), hoje.getMonth(), 1))}
            title="Voltar para hoje"
            className="rounded-lg px-1.5 py-1 text-sm hover:bg-slate-100"
          >
            <span className="font-semibold capitalize">{rotuloMes}</span> <span className="text-slate-500">{mes.getFullYear()}</span>
          </button>
          <BotaoIcone rotulo="Próximo mês" onClick={() => mover(1)}>
            <ChevronRight aria-hidden className="size-4" />
          </BotaoIcone>
        </>
      }
    >
      {isError ? (
        <Erro onTentar={() => refetch()} />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-[auto_repeat(6,minmax(0,1fr))] overflow-hidden rounded-lg border border-slate-200">
          {SEMANA.map((d) => (
            <div key={d} className="border-b border-slate-200 bg-slate-50 py-1 text-center text-[11px] text-slate-500">
              {d}
            </div>
          ))}
          {dias.map((dia, i) => {
            const fora = dia.getMonth() !== mes.getMonth()
            const ehHoje = mesmoDia(dia, hoje)
            const tarefas = tarefasDoDia(data ?? [], dia).filter((t) => t.status !== 'CANCELADA')
            return (
              <div
                key={paraISODia(dia)}
                className={`flex min-h-0 min-w-0 flex-col gap-px overflow-hidden border-slate-200 px-1 pt-0.5 ${
                  i % 7 !== 0 ? 'border-l' : ''
                } ${i >= 7 ? 'border-t' : ''}`}
              >
                <span
                  className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                    ehHoje ? 'bg-blue-600 font-semibold text-white' : fora ? 'text-slate-400' : 'font-semibold text-slate-800'
                  }`}
                >
                  {dia.getDate()}
                </span>
                {tarefas.length > 0 && (
                  <div className="flex shrink-0 flex-col">
                    {tarefas.slice(0, MAX_BARRAS).map((t) => (
                      <button type="button"
                        key={chaveOcorrencia(t)}
                        onClick={() => editar(t)}
                        title={`${formatarHora(t.inicio)} · ${t.titulo}`}
                        aria-label={`${formatarHora(t.inicio)} ${t.titulo}`}
                        className="block w-[30%] py-px"
                      >
                        <span
                          className={`block h-1 rounded-full ${fora || t.status === 'CONCLUIDA' ? 'opacity-40' : ''}`}
                          style={{ backgroundColor: corDe(t) }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Widget>
  )
}
