import * as Popover from '@radix-ui/react-popover'
import { Download, HardDrive, Upload } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Botao } from '../components/ui/Botao'
import { BACKUP_MAX_BYTES, downloadBackup, requestPersistentStorage, restoreBackup } from '../lib/financeBackup'

/** Botão dos componentes de finanças: explica onde os dados ficam e oferece baixar e restaurar o backup. */
export function FinanceBackupMenu() {
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target
    const file = field.files?.[0]
    if (!file) return
    try {
      if (file.size > BACKUP_MAX_BYTES) throw new Error('O arquivo é grande demais para um backup de finanças.')
      const added = restoreBackup(await file.text())
      requestPersistentStorage()
      toast.success('Backup restaurado', {
        description: `Adicionados: ${added.transactions} em lançamentos e ${added.fixedExpenses} em despesas fixas.`,
      })
      setOpen(false)
    } catch (error) {
      toast.error('Não consegui restaurar', { description: error instanceof Error ? error.message : undefined })
    } finally {
      // Permite escolher o mesmo arquivo de novo
      field.value = ''
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label="Backup das finanças"
        title="Backup das finanças"
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-900/5 hover:text-slate-900 data-[state=open]:bg-slate-900/[0.07] data-[state=open]:text-slate-900"
      >
        <HardDrive aria-hidden className="size-3.5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} collisionPadding={12} className="surgir z-[60] w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10">
          <p className="text-sm font-semibold">Finanças só neste aparelho</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Elas não vão para o servidor. Baixe um backup para trocar de aparelho ou não perder tudo ao limpar o navegador. O arquivo não é cifrado: guarde em lugar seguro.
          </p>
          <div className="mt-4 space-y-2">
            <Botao className="w-full" icone={<Download />} onClick={() => downloadBackup()}>
              Baixar backup
            </Botao>
            <Botao variante="secundario" className="w-full" icone={<Upload />} onClick={() => input.current?.click()}>
              Restaurar backup
            </Botao>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">Restaurar soma o que está no arquivo, sem apagar o que já existe.</p>
          <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Arquivo de backup" onChange={restore} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
