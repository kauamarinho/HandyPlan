import { Plus, Table2, X } from 'lucide-react'
import { Widget } from '../components/Widget'
import {
  adicionarColuna,
  adicionarLinha,
  CORES_STATUS,
  definirCelula,
  mudarTipoColuna,
  removerColuna,
  removerLinha,
  renomearColuna,
  tabelaPadrao,
  TIPOS_COLUNA,
  type Coluna,
  type Linha,
  type Tabela as Dados,
  type TipoColuna,
} from '../lib/tabela'
import { useTabelasStore } from '../stores/tabelasStore'

interface Props {
  className?: string
  widgetId?: string
}

const PADRAO = tabelaPadrao()
const nomeStatus = (c: Coluna, id: string) => c.opcoes?.find((o) => o.id === id)

/**
 * Tabela no estilo do Miro: colunas com tipo (texto, número, data, status, caixa) e linhas editáveis.
 * Para cartões que se arrastam, use o widget Kanban; para uma grade de duas entradas, a Matriz.
 */
export function Tabela({ className = '', widgetId = 'tabela' }: Props) {
  const salva = useTabelasStore((s) => s.tabelas[widgetId])
  const t = salva ?? PADRAO
  const gravar = (novo: Dados) => useTabelasStore.getState().definir(widgetId, novo)

  return (
    <Widget
      icone={<Table2 />}
      titulo="Tabela"
      subtitulo={`${t.linhas.length} ${t.linhas.length === 1 ? 'linha' : 'linhas'} · ${t.colunas.length} colunas`}
      className={className}
      preencher
      acao={
        <button type="button" onClick={() => gravar(adicionarColuna(t))} className="rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
          + Coluna
        </button>
      }
    >
      <VisaoTabela t={t} gravar={gravar} />
    </Widget>
  )
}

// ---------- Visão tabela ----------

function VisaoTabela({ t, gravar }: { t: Dados; gravar: (t: Dados) => void }) {
  return (
    <div className="-mx-1 min-h-0 flex-1 overflow-auto px-1">
      <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {t.colunas.map((c) => (
              <th key={c.id} className="sticky top-0 z-10 border-b border-slate-200 bg-[var(--color-white)] p-0 text-left font-medium">
                <CabecalhoColuna c={c} t={t} gravar={gravar} />
              </th>
            ))}
            <th className="sticky top-0 w-8 border-b border-slate-200 bg-[var(--color-white)]" />
          </tr>
        </thead>
        <tbody>
          {t.linhas.map((l) => (
            <tr key={l.id} className="group">
              {t.colunas.map((c) => (
                <td key={c.id} className="border-b border-slate-100 p-0.5 align-middle">
                  <Celula c={c} l={l} onChange={(v) => gravar(definirCelula(t, l.id, c.id, v))} />
                </td>
              ))}
              <td className="border-b border-slate-100 p-0 text-center">
                <button
                  type="button"
                  aria-label="Remover a linha"
                  onClick={() => gravar(removerLinha(t, l.id))}
                  className="flex size-6 items-center justify-center rounded-md text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={() => gravar(adicionarLinha(t))} className="mt-1 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900">
        <Plus aria-hidden className="size-3.5" /> Nova linha
      </button>
    </div>
  )
}

function CabecalhoColuna({ c, t, gravar }: { c: Coluna; t: Dados; gravar: (t: Dados) => void }) {
  return (
    <div className="group/c flex min-w-32 items-center gap-1 px-1 py-1">
      <input
        aria-label={`Nome da coluna ${c.nome}`}
        value={c.nome}
        onChange={(e) => gravar(renomearColuna(t, c.id, e.target.value))}
        className="min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 text-xs font-semibold text-slate-600 outline-none focus:bg-slate-900/5"
      />
      <select
        aria-label={`Tipo da coluna ${c.nome}`}
        value={c.tipo}
        onChange={(e) => gravar(mudarTipoColuna(t, c.id, e.target.value as TipoColuna))}
        className="w-5 cursor-pointer appearance-none rounded bg-transparent text-center text-[10px] text-slate-400 opacity-0 outline-none transition hover:text-slate-900 focus:opacity-100 group-hover/c:opacity-100"
        title="Tipo da coluna"
      >
        {(Object.keys(TIPOS_COLUNA) as TipoColuna[]).map((k) => (
          <option key={k} value={k}>
            {TIPOS_COLUNA[k]}
          </option>
        ))}
      </select>
      {t.colunas.length > 1 && (
        <button
          type="button"
          aria-label={`Remover a coluna ${c.nome}`}
          onClick={() => gravar(removerColuna(t, c.id))}
          className="flex size-5 shrink-0 items-center justify-center rounded text-slate-400 opacity-0 transition hover:text-red-600 focus-visible:opacity-100 group-hover/c:opacity-100"
        >
          <X aria-hidden className="size-3" />
        </button>
      )}
    </div>
  )
}

const CAMPO = 'w-full rounded-md bg-transparent px-1.5 py-1.5 text-sm text-slate-800 outline-none transition-colors hover:bg-slate-900/[0.04] focus:bg-slate-900/[0.06]'

function Celula({ c, l, onChange }: { c: Coluna; l: Linha; onChange: (valor: string) => void }) {
  const valor = l.celulas[c.id] ?? ''
  const rotulo = `${c.nome}`
  if (c.tipo === 'caixa') {
    return (
      <div className="flex justify-center">
        <input type="checkbox" aria-label={rotulo} checked={valor === '1'} onChange={(e) => onChange(e.target.checked ? '1' : '')} className="size-4 accent-[var(--color-brand-600)]" />
      </div>
    )
  }
  if (c.tipo === 'status') {
    const op = nomeStatus(c, valor)
    return (
      <select
        aria-label={rotulo}
        value={op ? valor : ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer rounded-md px-1.5 py-1 text-xs font-medium outline-none"
        // As cores de status são pastéis nos dois temas: o texto é escuro fixo (text-slate-900 viraria branco no escuro)
        style={{ backgroundColor: op ? CORES_STATUS[op.cor] : 'transparent', color: op ? '#1f2937' : 'var(--color-slate-400)' }}
      >
        <option value="">—</option>
        {c.opcoes?.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nome}
          </option>
        ))}
      </select>
    )
  }
  return (
    <input
      aria-label={rotulo}
      type={c.tipo === 'numero' ? 'number' : c.tipo === 'data' ? 'date' : 'text'}
      value={valor}
      maxLength={c.tipo === 'texto' ? 300 : undefined}
      placeholder={c.tipo === 'texto' ? 'Digite algo' : undefined}
      onChange={(e) => onChange(e.target.value)}
      className={CAMPO}
    />
  )
}
