import { Fragment, useMemo } from 'react'
import { Widget } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useTarefasHoje } from '../api/useTarefas'
import { useAlternarConclusao } from '../api/useConclusao'
import { useAgora } from '../lib/useAgora'
import { chaveOcorrencia, fimDaTarefa, formatarDuracao, formatarHora, formatarTempo } from '../lib/datas'
import { useUiStore } from '../stores/uiStore'
import type { Tarefa } from '../types'

const minutosDoDia = (d: Date) => d.getHours() * 60 + d.getMinutes()

export function LinhaDoDia() {
  const { data, isLoading, isError, refetch } = useTarefasHoje()
  const { alternar, pendente } = useAlternarConclusao()
  const editar = useUiStore((s) => s.editarTarefa)
  const agora = useAgora(30000)

  const tarefas = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status !== 'CANCELADA')
        .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime()),
    [data],
  )

  const restantes = tarefas.filter(
    (t) => t.status === 'PENDENTE' && fimDaTarefa(t).getTime() > agora.getTime(),
  ).length

  // Faixa da barra de progresso: 06:00–22:00, ampliada se houver tarefas fora dela
  const faixa = useMemo(() => {
    let ini = 6 * 60
    let fim = 22 * 60
    for (const t of tarefas) {
      ini = Math.min(ini, Math.floor(minutosDoDia(new Date(t.inicio)) / 60) * 60)
      fim = Math.max(fim, Math.min(24 * 60, Math.ceil(minutosDoDia(fimDaTarefa(t)) / 60) * 60 || 24 * 60))
    }
    return { ini, fim }
  }, [tarefas])

  const pct = (min: number) => Math.min(100, Math.max(0, ((min - faixa.ini) / (faixa.fim - faixa.ini)) * 100))
  const agoraMin = minutosDoDia(agora)
  const indiceAgora = tarefas.findIndex((t) => new Date(t.inicio).getTime() > agora.getTime())
  const posAgora = indiceAgora === -1 ? tarefas.length : indiceAgora

  return (
    <Widget
      icone="☰"
      titulo="Linha do Dia"
      subtitulo={tarefas.length ? `${restantes} itens restantes hoje` : undefined}
      className="min-h-80 flex-1"
    >
      {isLoading && <Carregando texto="Carregando o dia…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && tarefas.length === 0 && (
        <Vazio icone="🌤️" titulo="Nada planejado para hoje" texto="Use “Nova tarefa” para organizar o seu dia." />
      )}

      {tarefas.length > 0 && (
        <>
          <div className="mb-1 mt-1">
            <div className="relative h-1.5 rounded-full bg-slate-200 dark:bg-slate-800">
              {tarefas.map((t) => {
                const ini = minutosDoDia(new Date(t.inicio))
                const largura = Math.max(1.2, pct(ini + t.duracaoMin) - pct(ini))
                return (
                  <span
                    key={chaveOcorrencia(t)}
                    className={`absolute top-0 h-full rounded-full ${
                      t.status === 'CONCLUIDA' ? 'bg-emerald-500' : 'bg-brand-500'
                    }`}
                    style={{ left: `${pct(ini)}%`, width: `${largura}%` }}
                  />
                )
              })}
              <span
                className="absolute -top-0.5 h-2.5 w-0.5 rounded bg-slate-900 dark:bg-white"
                style={{ left: `${pct(agoraMin)}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              <span>{String(Math.floor(faixa.ini / 60)).padStart(2, '0')}:00</span>
              <span>{String(Math.floor(faixa.fim / 60) % 24).padStart(2, '0')}:00</span>
            </div>
          </div>

          <ol className="mt-3 space-y-1">
            {tarefas.map((t, i) => (
              <Fragment key={chaveOcorrencia(t)}>
                {i === posAgora && <MarcadorAgora agora={agora} />}
                <Item t={t} agora={agora} pendente={pendente} onConcluir={alternar} onEditar={editar} />
              </Fragment>
            ))}
            {posAgora === tarefas.length && <MarcadorAgora agora={agora} />}
          </ol>
        </>
      )}
    </Widget>
  )
}

function MarcadorAgora({ agora }: { agora: Date }) {
  return (
    <li className="flex items-center gap-2 py-1 text-[10px] font-semibold text-slate-500" aria-label="Agora">
      <span className="w-10 text-right text-xs font-medium text-slate-700 dark:text-slate-300">
        {formatarHora(agora)}
      </span>
      <span className="size-2.5 rounded-full bg-slate-400" />
      <span className="h-px flex-1 bg-slate-300 dark:bg-slate-700" />
      <span className="tracking-wider">AGORA</span>
    </li>
  )
}

function Item({
  t,
  agora,
  pendente,
  onConcluir,
  onEditar,
}: {
  t: Tarefa
  agora: Date
  pendente: boolean
  onConcluir: (t: Tarefa) => void
  onEditar: (t: Tarefa) => void
}) {
  const ini = new Date(t.inicio)
  const fim = fimDaTarefa(t)
  const feita = t.status === 'CONCLUIDA'
  const atual = !feita && ini <= agora && agora < fim
  const futura = !feita && ini > agora
  const progresso = atual ? ((agora.getTime() - ini.getTime()) / (fim.getTime() - ini.getTime())) * 100 : 0

  let relativo = ''
  if (feita) relativo = 'feito'
  else if (atual) relativo = `faltam ${formatarTempo(fim.getTime() - agora.getTime())}`
  else if (futura) relativo = `em ${formatarTempo(ini.getTime() - agora.getTime())}`
  else relativo = `há ${formatarTempo(agora.getTime() - fim.getTime())}`

  return (
    <li className="flex gap-2">
      <div className="w-10 shrink-0 pt-2 text-right text-xs font-medium text-slate-700 dark:text-slate-300">
        {formatarHora(ini)}
        <div className="text-[10px] font-normal text-slate-500">{formatarHora(fim)}</div>
      </div>
      <button
        onClick={() => onConcluir(t)}
        disabled={pendente}
        aria-label={feita ? 'Reabrir tarefa' : 'Concluir tarefa'}
        title={feita ? 'Reabrir' : 'Concluir'}
        className="group mt-2.5 flex size-4 shrink-0 items-center justify-center"
      >
        <span
          className={`flex size-3 items-center justify-center rounded-full text-[8px] leading-none text-white transition group-hover:scale-125 ${
            feita ? 'bg-emerald-500' : atual ? 'bg-brand-500' : futura ? 'bg-emerald-500/70' : 'bg-slate-400'
          }`}
        >
          {feita && '✓'}
        </span>
      </button>
      <button
        onClick={() => onEditar(t)}
        className={`min-w-0 flex-1 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800 ${
          atual ? 'ring-1 ring-brand-500 dark:ring-brand-400' : ''
        } ${feita || (!atual && !futura) ? 'opacity-60' : ''}`}
      >
        <span className="flex items-baseline justify-between gap-2">
          <span className={`truncate text-sm font-medium ${feita ? 'line-through' : ''}`}>{t.titulo}</span>
          <span className="shrink-0 text-[11px] text-slate-500">{relativo}</span>
        </span>
        <span className="block truncate text-[11px] text-slate-500">
          {formatarDuracao(t.duracaoMin)}
          {t.localDestino ? ` · ${t.localOrigem ? t.localOrigem.apelido + ' → ' : ''}${t.localDestino.apelido}` : ''}
          {!feita && ' · Saia às --:--'}
        </span>
        {atual && (
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <span className="block h-full rounded-full bg-brand-500" style={{ width: `${progresso}%` }} />
          </span>
        )}
      </button>
    </li>
  )
}
