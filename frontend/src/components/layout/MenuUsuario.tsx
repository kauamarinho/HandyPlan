import * as Popover from '@radix-ui/react-popover'
import { LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { useSair, useSessao } from '../../api/useAuth'
import { Botao } from '../ui/Botao'
import { Selo } from '../ui/Selo'

/** Avatar com a inicial; abre nome, e-mail e o botão de sair. */
export function MenuUsuario() {
  const { data: usuario } = useSessao()
  const sair = useSair()
  if (!usuario) return null
  const inicial = usuario.nome.trim().charAt(0).toUpperCase() || '?'

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`Conta de ${usuario.nome}`}
        className="ml-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white ring-2 ring-transparent transition hover:ring-brand-200 focus-visible:outline-none focus-visible:ring-brand-500 data-[state=open]:ring-brand-200"
      >
        {inicial}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="surgir z-[60] w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-white">{inicial}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{usuario.nome}</p>
              {usuario.visitante ? (
                <Selo tom="alerta" className="mt-1">
                  Visitante · apagado em 24 h
                </Selo>
              ) : (
                <p className="truncate text-xs text-slate-500">{usuario.email}</p>
              )}
            </div>
          </div>
          <Botao
            variante="secundario"
            className="mt-4 w-full"
            icone={<LogOut />}
            carregando={sair.isPending}
            onClick={() => sair.mutate(undefined, { onError: () => toast.message('Sessão encerrada') })}
          >
            Sair
          </Botao>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
