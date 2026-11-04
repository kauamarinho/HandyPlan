import { useMemo, useState } from 'react'
import { Widget, BotaoIcone } from '../components/Widget'
import { Erro } from '../components/ui/Estados'
import { useTarefasPeriodo } from '../api/useTarefas'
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
import { useUiStore } from '../stores/uiStore'

const SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const MAX_CHIPS = 2

export function Calendario() {
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const editar = useUiStore((s) => s.editarTarefa)
  const hoje = inicioDoDia(new Date())

  const inicio = inicioDaSemana(mes)
  const dias = useMemo(() => Array.from({ length: 42 }, (_, i) => somarDias(inicio, i)), [inicio.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  const { data, isError, refetch } = useTarefasPeriodo(paraISODia(dias[0]), paraISODia(dias[41]))

  const mover = (n: number) => setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1))
  const rotuloMes = mes.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')

  return (
    <Widget
      icone="🗓️"
      titulo="Calendário"
      className="min-h-96 flex-1"
      acao={
        <>
          <BotaoIcone rotulo="Mês anterior" onClick={() => mover(-1)}>
            ‹
          </BotaoIcone>
          <button
            onClick={() => setMes(new Date(hoje.getFullYear(), hoje.getMonth(), 1))}
            title="Voltar para hoje"
            className="rounded-lg px-1.5 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span className="font-semibold capitalize">{rotuloMes}</span>{' '}
            <span className="text-slate-500">{mes.getFullYear()}</span>
          </button>
          <BotaoIcone rotulo="Próximo mês" onClick={() => mover(1)}>
            ›
          </BotaoIcone>
        </>
      }
    >
      {isError ? (
        <Erro onTentar={() => refetch()} />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            {SEMANA.map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {dias.map((dia, i) => {
              const fora = dia.getMonth() !== mes.getMonth()
              const ehHoje = mesmoDia(dia, hoje)
              const tarefas = tarefasDoDia(data ?? [], dia).filter((t) => t.status !== 'CANCELADA')
              return (
                <div
                  key={paraISODia(dia)}
                  className={`min-h-16 min-w-0 border-slate-200 p-0.5 dark:border-slate-800 ${
                    i % 7 !== 0 ? 'border-l' : ''
                  } ${i >= 7 ? 'border-t' : ''}`}
                >
                  <span
                    className={`mb-0.5 ml-0.5 inline-flex size-5 items-center justify-center rounded-full text-[11px] ${
                      ehHoje
                        ? 'bg-brand-600 font-semibold text-white'
                        : fora
                          ? 'text-slate-400 dark:text-slate-600'
                          : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {dia.getDate()}
                  </span>
                  {tarefas.slice(0, MAX_CHIPS).map((t) => (
                    <button
                      key={chaveOcorrencia(t)}
                      onClick={() => editar(t)}
                      title={`${formatarHora(t.inicio)} · ${t.titulo}`}
                      className={`mb-0.5 block w-full truncate rounded px-1 py-px text-left text-[10px] leading-4 ${
                        t.status === 'CONCLUIDA'
                          ? 'bg-emerald-500/15 text-emerald-700 line-through dark:text-emerald-300'
                          : 'bg-brand-500/15 text-brand-700 dark:text-brand-200'
                      }`}
                    >
                      {t.titulo}
                    </button>
                  ))}
                  {tarefas.length > MAX_CHIPS && (
                    <span className="block px-1 text-[10px] text-slate-500">+{tarefas.length - MAX_CHIPS} mais</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Widget>
  )
}
