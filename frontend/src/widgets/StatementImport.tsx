import { FileUp, ShieldCheck } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Botao } from '../components/ui/Botao'
import { Modal } from '../components/ui/Modal'
import { requestPersistentStorage } from '../lib/financeBackup'
import { irPara } from '../lib/rota'
import { applyImport, type ImportPlan, planImport, STATEMENT_MAX_BYTES } from '../lib/statementImport'
import { parseStatement, StatementError } from '../lib/statementParser'
import { useFinancasStore } from '../stores/financasStore'

type Status = { kind: 'idle' } | { kind: 'reading'; name: string } | { kind: 'error'; message: string } | { kind: 'ready'; name: string; plan: ImportPlan }

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Botão "Importar extrato" do componente Lançamentos: lê o CSV ou OFX no navegador, mostra a prévia e só grava ao confirmar. */
export function StatementImport() {
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  function close() {
    setOpen(false)
    setStatus({ kind: 'idle' })
  }

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target
    const file = field.files?.[0]
    // Permite escolher o mesmo arquivo de novo
    field.value = ''
    if (!file) return
    setStatus({ kind: 'reading', name: file.name })
    try {
      if (file.size > STATEMENT_MAX_BYTES) throw new StatementError('O arquivo é grande demais para um extrato (máximo de 5 MB).')
      // O arquivo é lido aqui, no navegador; o conteúdo não é enviado a lugar nenhum
      const parsed = parseStatement(file.name, await file.text())
      setStatus({ kind: 'ready', name: file.name, plan: planImport(parsed.rows, parsed.invalid, useFinancasStore.getState().lancamentos) })
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof StatementError ? error.message : 'Não consegui ler este arquivo. Confira se é um extrato em CSV ou OFX.' })
    }
  }

  function confirm(plan: ImportPlan) {
    let added: number
    try {
      added = applyImport(plan)
    } catch (error) {
      // Entre a prévia e a confirmação as finanças podem ter passado do teto do backup
      setStatus({ kind: 'error', message: error instanceof StatementError ? error.message : 'Não consegui importar este extrato.' })
      return
    }
    requestPersistentStorage()
    toast.success('Extrato importado', { description: `${plural(added, 'lançamento entrou', 'lançamentos entraram')} nas suas finanças.` })
    close()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-900"
      >
        <FileUp aria-hidden className="size-3.5" /> Importar extrato
      </button>
      <Modal aberto={open} titulo="Importar extrato" sobre="Finanças" onFechar={close} largura="estreito">
        <p className="text-sm leading-relaxed text-slate-600">
          Escolha o extrato do banco em CSV ou OFX. O arquivo é lido aqui, no seu navegador, e os lançamentos ficam só neste aparelho.
        </p>
        <button
          type="button"
          onClick={() => {
            close()
            irPara('seguranca')
          }}
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline-offset-2 hover:underline"
        >
          <ShieldCheck aria-hidden className="size-4" /> Como seus dados são protegidos
        </button>

        <div className="mt-4" aria-live="polite">
          {status.kind === 'reading' && (
            <p role="status" className="rounded-xl bg-slate-900/[0.04] p-3 text-sm text-slate-600">
              Lendo {status.name}…
            </p>
          )}
          {status.kind === 'error' && (
            <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-700">
              {status.message}
            </p>
          )}
          {status.kind === 'ready' && <Preview name={status.name} plan={status.plan} />}
        </div>

        <div className="mt-4 flex gap-2">
          {status.kind === 'ready' && status.plan.fresh.length > 0 ? (
            <Botao className="flex-1" onClick={() => confirm(status.plan)}>
              Importar {plural(status.plan.fresh.length, 'lançamento', 'lançamentos')}
            </Botao>
          ) : (
            <Botao className="flex-1" icone={<FileUp />} carregando={status.kind === 'reading'} onClick={() => input.current?.click()}>
              {status.kind === 'idle' ? 'Escolher arquivo' : 'Escolher outro arquivo'}
            </Botao>
          )}
          <Botao variante="secundario" className="flex-1" onClick={close}>
            Cancelar
          </Botao>
        </div>
        <input ref={input} type="file" accept=".csv,.ofx,.qfx,.txt,text/csv" hidden aria-label="Arquivo do extrato" onChange={read} />
      </Modal>
    </>
  )
}

/** Prévia com as contagens. Só aparece depois da leitura concluída. */
function Preview({ name, plan }: { name: string; plan: ImportPlan }) {
  const receitas = plan.fresh.filter((l) => l.tipo === 'receita').length
  return (
    <div className="rounded-xl border border-slate-200 p-3 text-sm">
      <p className="truncate font-medium text-slate-900">{name}</p>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
        <Count label="novos" value={plan.fresh.length} />
        <Count label="repetidos (ignorados)" value={plan.duplicates} />
        <Count label="inválidos" value={plan.invalid} />
      </dl>
      <p className="mt-2 text-xs text-slate-500">
        {plan.fresh.length === 0
          ? 'Nenhum lançamento novo: tudo o que está no arquivo já foi lançado.'
          : `${plural(plan.fresh.length - receitas, 'despesa', 'despesas')} e ${plural(receitas, 'receita', 'receitas')}. Valores negativos entram como despesa e positivos como receita.`}
      </p>
    </div>
  )
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse rounded-lg bg-slate-900/[0.04] px-2 py-1.5">
      <dt className="text-[11px] leading-4 text-slate-500">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  )
}
