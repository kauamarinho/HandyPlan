import type { Tarefa } from '../types'
import { descreverRecorrencia, formatarDuracao, formatarHora } from '../lib/datas'
import { BadgeTransporte } from './BadgeTransporte'

interface Props {
  tarefa: Tarefa
  /** Destaca como a próxima tarefa do dia */
  destaque?: boolean
  /** Mostra o espaço "Saia às --:--" */
  mostrarSaida?: boolean
  onAlternarConclusao?: (t: Tarefa) => void
  onEditar?: (t: Tarefa) => void
  onExcluir?: (t: Tarefa) => void
  carregando?: boolean
}

export function TarefaCard({
  tarefa: t,
  destaque,
  mostrarSaida = true,
  onAlternarConclusao,
  onEditar,
  onExcluir,
  carregando,
}: Props) {
  const concluida = t.status === 'CONCLUIDA'
  const cancelada = t.status === 'CANCELADA'
  const fim = new Date(new Date(t.inicio).getTime() + t.duracaoMin * 60000)

  return (
    <article
      className={`card p-4 transition ${
        destaque ? 'ring-2 ring-brand-500 dark:ring-brand-400' : ''
      } ${concluida || cancelada ? 'opacity-70' : ''}`}
    >
      <div className="flex items-start gap-3">
        {onAlternarConclusao && !cancelada && (
          <button
            type="button"
            disabled={carregando}
            onClick={() => onAlternarConclusao(t)}
            aria-label={concluida ? 'Reabrir tarefa' : 'Concluir tarefa'}
            title={concluida ? 'Reabrir' : 'Concluir'}
            className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm transition ${
              concluida
                ? 'border-emerald-500 bg-emerald-500 text-white'
                : 'border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-600'
            }`}
          >
            ✓
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {destaque && (
              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                Próxima
              </span>
            )}
            <span className="text-sm font-semibold text-brand-700 dark:text-brand-400">
              {formatarHora(t.inicio)} – {formatarHora(fim)}
            </span>
            <span className="text-xs text-slate-500">{formatarDuracao(t.duracaoMin)}</span>
            {cancelada && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium dark:bg-slate-700">
                Cancelada
              </span>
            )}
          </div>

          <h3 className={`mt-1 text-base font-semibold ${concluida ? 'line-through' : ''}`}>
            {t.titulo}
          </h3>
          {t.descricao && (
            <p className="mt-0.5 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
              {t.descricao}
            </p>
          )}

          {(t.localOrigem || t.localDestino) && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              📍 {t.localOrigem?.apelido ?? '—'} <span aria-hidden>→</span>{' '}
              {t.localDestino?.apelido ?? '—'}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <BadgeTransporte modo={t.modoTransporte} />
            {t.recorrencia && (
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-600/20 dark:text-brand-200">
                🔁 {descreverRecorrencia(t.recorrencia)}
              </span>
            )}
            {/* Espaço reservado: será preenchido quando o cálculo de trajeto estiver pronto */}
            {mostrarSaida && (
              <span className="rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500 dark:border-slate-600">
                🚪 Saia às --:--
              </span>
            )}
          </div>
        </div>

        {(onEditar || onExcluir) && (
          <div className="flex shrink-0 gap-1">
            {onEditar && (
              <button className="btn-ghost" onClick={() => onEditar(t)} aria-label="Editar tarefa">
                ✏️
              </button>
            )}
            {onExcluir && (
              <button className="btn-ghost" onClick={() => onExcluir(t)} aria-label="Excluir tarefa">
                🗑️
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
