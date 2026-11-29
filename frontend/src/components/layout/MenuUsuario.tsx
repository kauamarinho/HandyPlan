import * as Popover from '@radix-ui/react-popover'
import { LogIn, LogOut, UserPlus, UserRound } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useSair, useSessao } from '../../api/useAuth'
import { apagarDadosDoAparelho } from '../../lib/armazenamentoUsuario'
import { useUiStore } from '../../stores/uiStore'
import { Botao } from '../ui/Botao'

/**
 * Ícone do usuário. Visitante (sem login): oferece Entrar ou Criar conta, que abrem a janela de login.
 * Com conta: mostra nome, e-mail e Sair.
 */
export function MenuUsuario({ className = '' }: { className?: string }) {
  const { data: usuario } = useSessao()
  const sair = useSair()
  const abrirLogin = useUiStore((s) => s.abrirLogin)
  const [aberto, setAberto] = useState(false)
  const [confirmaApagar, setConfirmaApagar] = useState(false)
  if (!usuario) return null
  const visitante = usuario.visitante
  const inicial = usuario.nome.trim().charAt(0).toUpperCase() || '?'

  function abrir(m: 'entrar' | 'cadastro') {
    setAberto(false)
    abrirLogin(m)
  }

  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Popover.Trigger
        aria-label={visitante ? 'Entrar ou criar conta' : `Conta de ${usuario.nome}`}
        title={visitante ? 'Entrar' : usuario.nome}
        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ring-2 ring-transparent transition focus-visible:outline-none focus-visible:ring-brand-500 ${
          visitante
            ? 'bg-slate-100 text-slate-600 hover:ring-slate-200 data-[state=open]:ring-slate-200'
            : 'bg-brand-600 text-[#ffffff] hover:ring-brand-200 data-[state=open]:ring-brand-200'
        } ${className}`}
      >
        {visitante ? <UserRound aria-hidden className="size-4" /> : inicial}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="surgir z-[60] w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10"
        >
          {visitante ? (
            <>
              <p className="text-sm font-semibold">Você está sem login</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Tudo fica salvo neste navegador. Entre ou crie uma conta para ver o seu planejamento em qualquer aparelho. As finanças ficam sempre só neste aparelho.
              </p>
              <div className="mt-4 space-y-2">
                <Botao className="w-full" icone={<LogIn />} onClick={() => abrir('entrar')}>
                  Entrar
                </Botao>
                <Botao variante="secundario" className="w-full" icone={<UserPlus />} onClick={() => abrir('cadastro')}>
                  Criar conta
                </Botao>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-[#ffffff]">{inicial}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{usuario.nome}</p>
                  <p className="truncate text-xs text-slate-500">{usuario.email}</p>
                </div>
              </div>
              <Botao
                variante="secundario"
                className="mt-4 w-full"
                icone={<LogOut />}
                carregando={sair.isPending}
                onClick={() =>
                  sair.mutate(undefined, {
                    onSettled: () => {
                      setAberto(false)
                      toast.message('Você saiu da conta')
                    },
                  })
                }
              >
                Sair
              </Botao>
              {confirmaApagar ? (
                <div className="mt-3 space-y-2 rounded-xl bg-red-500/10 p-3">
                  <p className="text-xs leading-relaxed text-slate-700">Sair e apagar deste aparelho guias, anotações, finanças e arquivos? O que já está salvo na conta volta quando você entrar de novo; o que ficou só neste aparelho se perde. As finanças são apagadas de vez: antes, baixe o backup no componente Lançamentos.</p>
                  <div className="flex gap-2">
                    <Botao
                      className="flex-1 !bg-red-600 hover:!bg-red-700"
                      onClick={() =>
                        sair.mutate(undefined, {
                          onSettled: () => {
                            apagarDadosDoAparelho(usuario.id)
                            setConfirmaApagar(false)
                            setAberto(false)
                            toast.message('Você saiu e os dados deste aparelho foram apagados')
                          },
                        })
                      }
                    >
                      Apagar e sair
                    </Botao>
                    <Botao variante="secundario" className="flex-1" onClick={() => setConfirmaApagar(false)}>
                      Cancelar
                    </Botao>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmaApagar(true)} className="mt-3 w-full text-center text-xs text-slate-500 underline-offset-2 hover:text-red-600 hover:underline">
                  Sair e apagar os dados deste aparelho
                </button>
              )}
            </>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
