import { useMemo } from 'react'
import { Widget, BotaoAdicionar } from '../components/Widget'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useJanelaTarefas } from '../api/useTarefas'
import { useAgora } from '../lib/useAgora'
import {
  chaveOcorrencia,
  fimDaTarefa,
  formatarDiaSemanaCurto,
  formatarDuracao,
  formatarHora,
  formatarTempo,
  mesmoDia,
} from '../lib/datas'
import { useUiStore } from '../stores/uiStore'
import type { Tarefa } from '../types'

const LIMITE = 8

export function Proximos() {
  const { data, isLoading, isError, refetch } = useJanelaTarefas()
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)
  const agora = useAgora(30000)

  const futuras = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status === 'PENDENTE' && fimDaTarefa(t) > agora)
        .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime())
        .slice(0, LIMITE),
    [data, agora],
  )

  const hoje = futuras.filter((t) => mesmoDia(new Date(t.inicio), agora))
  const depois = futuras.filter((t) => !mesmoDia(new Date(t.inicio), agora))
  const proxima = futuras[0]

  return (
    <Widget
      icone="📅"
      titulo="Próximos compromissos"
      subtitulo={
        proxima
          ? `Próximo: ${proxima.titulo} em ${formatarTempo(new Date(proxima.inicio).getTime() - agora.getTime())}`
          : undefined
      }
      className="min-h-56"
      rodape={<BotaoAdicionar rotulo="Adicionar tarefa" onClick={abrirNova} />}
    >
      {isLoading && <Carregando />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && futuras.length === 0 && (
        <Vazio icone="📭" titulo="Sem compromissos à frente" />
      )}
      {hoje.length > 0 && <Grupo rotulo="Hoje" itens={hoje} />}
      {depois.length > 0 && <Grupo rotulo="Próximos" itens={depois} mostrarData />}
    </Widget>
  )
}

function Grupo({ rotulo, itens, mostrarData }: { rotulo: string; itens: Tarefa[]; mostrarData?: boolean }) {
  const editar = useUiStore((s) => s.editarTarefa)
  return (
    <div className="mb-2">
      <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{rotulo}</h3>
      <ul className="space-y-1">
        {itens.map((t) => (
          <li key={chaveOcorrencia(t)}>
            <button
              onClick={() => editar(t)}
              className="flex w-full items-stretch gap-2.5 rounded-lg px-1 py-1 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="w-1 shrink-0 rounded-full bg-brand-500" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{t.titulo}</span>
                <span className="block text-xs text-slate-500">
                  {mostrarData && `${formatarDiaSemanaCurto(t.inicio)} · `}
                  {formatarHora(t.inicio)} – {formatarHora(fimDaTarefa(t))} · {formatarDuracao(t.duracaoMin)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
