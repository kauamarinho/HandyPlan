import { CalendarClock, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Widget } from '../components/Widget'
import { Vazio } from '../components/ui/Estados'
import { useContagem } from '../lib/animacao'
import { requestPersistentStorage } from '../lib/financeBackup'
import { diasParaVencer, useFixasStore } from '../stores/fixasStore'
import { reais } from '../stores/financasStore'
import { FinanceBackupMenu } from './FinanceBackupMenu'

const quando = (d: number) => (d === 0 ? 'vence hoje' : d === 1 ? 'vence amanhã' : `vence em ${d} dias`)

/** Contas que se repetem todo mês: o total fixo e quanto falta para cada vencimento. */
export function DespesasFixas({ className = '' }: { className?: string }) {
  const fixas = useFixasStore((s) => s.fixas)
  const [aberto, setAberto] = useState(false)
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [dia, setDia] = useState('')
  const numero = Number(valor.replace(',', '.'))
  const diaN = Number(dia)
  const valido = descricao.trim() !== '' && numero > 0 && Number.isInteger(diaN) && diaN >= 1 && diaN <= 31

  const ordenadas = fixas.map((f) => ({ ...f, faltam: diasParaVencer(f.dia) })).sort((a, b) => a.faltam - b.faltam)
  const total = fixas.reduce((t, f) => t + f.valor, 0)
  const totalAnimado = useContagem(total)

  function salvar() {
    if (!valido) return
    useFixasStore.getState().adicionar({ descricao: descricao.trim(), valor: Math.round(numero * 100) / 100, dia: diaN })
    requestPersistentStorage()
    setDescricao('')
    setValor('')
    setDia('')
  }

  return (
    <Widget
      icone={<CalendarClock />}
      titulo="Despesas fixas"
      subtitulo={fixas.length ? `${fixas.length} ${fixas.length === 1 ? 'conta' : 'contas'} por mês` : 'Contas que se repetem todo mês'}
      className={className}
      preencher
      acao={
        <>
          <FinanceBackupMenu />
          <button
            type="button"
            aria-expanded={aberto}
            onClick={() => setAberto((a) => !a)}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium transition ${aberto ? 'bg-slate-900/[0.07] text-slate-900' : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'}`}
          >
            <Plus aria-hidden className={`size-3.5 transition-transform ${aberto ? 'rotate-45' : ''}`} /> Adicionar
          </button>
        </>
      }
    >
      {fixas.length > 0 && (
        <div className="mb-3 shrink-0">
          <p className="text-[1.75rem] font-semibold leading-9 tracking-tight tabular-nums text-slate-900">{reais(totalAnimado)}</p>
          <p className="text-xs text-slate-500">todo mês, em contas fixas</p>
        </div>
      )}

      {aberto && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            salvar()
          }}
          className="mb-3 shrink-0 space-y-2 rounded-2xl border border-slate-200 p-3"
        >
          <input aria-label="Descrição" className="input" placeholder="Conta (ex.: aluguel)" maxLength={60} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <div className="flex gap-2">
            <input aria-label="Valor em reais" className="input min-w-0 flex-1" inputMode="decimal" placeholder="Valor (R$)" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^\d.,]/g, ''))} />
            <input aria-label="Dia do vencimento" className="input w-24 shrink-0" inputMode="numeric" placeholder="Dia" maxLength={2} value={dia} onChange={(e) => setDia(e.target.value.replace(/\D/g, ''))} />
            <button type="submit" className="btn-primary shrink-0" disabled={!valido}>
              Salvar
            </button>
          </div>
        </form>
      )}

      {ordenadas.length === 0 ? (
        <Vazio icone={<CalendarClock className="text-slate-400" />} titulo="Nenhuma conta fixa" texto="Use “Adicionar” para registrar aluguel, internet, assinaturas e outras contas mensais." />
      ) : (
        <ul className="-mr-2 min-h-0 flex-1 divide-y divide-slate-200 overflow-y-auto pr-2">
          {ordenadas.map((f) => (
            <li key={f.id} className="group flex items-center gap-3 py-2.5">
              <span aria-hidden className="flex size-9 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-900/[0.06] leading-none">
                <span className="text-[10px] font-medium uppercase text-slate-500">dia</span>
                <span className="text-sm font-semibold tabular-nums text-slate-900">{f.dia}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-900">{f.descricao}</span>
                <span className={`block truncate text-xs ${f.faltam <= 3 ? 'font-medium text-red-500' : 'text-slate-500'}`}>{quando(f.faltam)}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{reais(f.valor)}</span>
              <button
                type="button"
                aria-label={`Remover ${f.descricao}`}
                onClick={() => useFixasStore.getState().excluir(f.id)}
                className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Widget>
  )
}
