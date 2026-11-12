import * as Popover from '@radix-ui/react-popover'
import { CalendarDays, ChevronDown, Mail, Plug, Send } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../../lib/armazenamentoUsuario'
import { irPara } from '../../lib/rota'

type PluginId = 'google' | 'telegram' | 'email'

interface Config {
  ativo: boolean
  /** Usuário do Telegram ou endereço de e-mail; o Google usa a própria conta */
  valor: string
}

/** Escolhas de cada plugin; ficam com os dados locais do usuário até as integrações existirem. */
const usePluginsStore = create<{ porPlugin: Record<PluginId, Config>; definir: (id: PluginId, m: Partial<Config>) => void }>()(
  persist(
    (set) => ({
      porPlugin: { google: { ativo: false, valor: '' }, telegram: { ativo: false, valor: '' }, email: { ativo: false, valor: '' } },
      definir: (id, m) => set((s) => ({ porPlugin: { ...s.porPlugin, [id]: { ...s.porPlugin[id], ...m } } })),
    }),
    { name: 'handyplan-plugins', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)
registrarStoreDoUsuario(usePluginsStore)

const PLUGINS: { id: PluginId; nome: string; icone: ReactNode; texto: string; campo?: { rotulo: string; dica: string; tipo: string } }[] = [
  { id: 'google', nome: 'Google Agenda', icone: <CalendarDays />, texto: 'Leva as tarefas para o Google Agenda e traz os eventos de lá.' },
  {
    id: 'telegram',
    nome: 'Telegram',
    icone: <Send />,
    texto: 'Mande uma mensagem ao Handy, como “dentista quinta às 15h”, e a tarefa entra na agenda.',
    campo: { rotulo: 'Seu usuário do Telegram', dica: '@usuario', tipo: 'text' },
  },
  {
    id: 'email',
    nome: 'E-mail',
    icone: <Mail />,
    texto: 'Recebe o resumo do dia e os lembretes por e-mail.',
    campo: { rotulo: 'Enviar para', dica: 'voce@exemplo.com', tipo: 'email' },
  },
]

/** Ícone de plugins ao lado do perfil: ativar, desativar e configurar Google Agenda, Telegram e e-mail. */
export function MenuPlugins({ className = '' }: { className?: string }) {
  const porPlugin = usePluginsStore((s) => s.porPlugin)
  const [aberto, setAberto] = useState<PluginId | null>(null)
  const ativos = Object.values(porPlugin).filter((p) => p.ativo).length

  return (
    <Popover.Root>
      <Popover.Trigger aria-label="Plugins" title="Plugins" className={`relative ${className}`}>
        <Plug aria-hidden className="size-4" />
        {ativos > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-brand-600" />}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} collisionPadding={12} className="surgir z-[60] w-[22rem] rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/10">
          <div className="px-2.5 pb-2 pt-1.5">
            <p className="font-serif text-lg text-slate-900">Plugins</p>
            <p className="mt-0.5 text-xs leading-5 text-slate-500">
              As conexões ainda estão a caminho: o que você escolher aqui fica guardado e passa a valer quando cada uma chegar.{' '}
              <Popover.Close onClick={() => irPara('roadmap')} className="font-medium text-brand-600 underline-offset-2 hover:underline">
                Ver no Roadmap
              </Popover.Close>
            </p>
          </div>
          <ul className="space-y-1">
            {PLUGINS.map((p) => {
              const c = porPlugin[p.id]
              const configurando = aberto === p.id
              const definir = (m: Partial<Config>) => usePluginsStore.getState().definir(p.id, m)
              return (
                <li key={p.id} className="rounded-xl border border-slate-200 p-2.5">
                  <div className="flex items-start gap-3">
                    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-900/5 text-slate-600 [&>svg]:size-4">
                      {p.icone}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        {p.nome}
                        <span className="rounded-full bg-slate-900/5 px-1.5 py-px text-[10px] font-medium text-slate-500">Em breve</span>
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">{p.texto}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={c.ativo}
                      aria-label={`${c.ativo ? 'Desativar' : 'Ativar'} ${p.nome}`}
                      onClick={() => definir({ ativo: !c.ativo })}
                      className={`relative mt-1 h-5 w-9 shrink-0 rounded-full transition-colors ${c.ativo ? 'bg-brand-600' : 'bg-slate-300'}`}
                    >
                      <span aria-hidden className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow transition-transform ${c.ativo ? 'translate-x-4' : ''}`} />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-expanded={configurando}
                    onClick={() => setAberto(configurando ? null : p.id)}
                    className="mt-2 flex items-center gap-1 pl-11 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Configurar <ChevronDown aria-hidden className={`size-3.5 transition-transform ${configurando ? 'rotate-180' : ''}`} />
                  </button>
                  {configurando && (
                    <div className="mt-2 pl-11">
                      {p.campo ? (
                        <label className="block text-xs text-slate-600">
                          {p.campo.rotulo}
                          <input
                            type={p.campo.tipo}
                            value={c.valor}
                            placeholder={p.campo.dica}
                            onChange={(e) => definir({ valor: e.target.value })}
                            className="input mt-1 h-9 w-full text-sm"
                          />
                        </label>
                      ) : (
                        <button type="button" disabled className="btn-secondary h-9 w-full bg-transparent text-sm opacity-60">
                          Conectar conta Google (em breve)
                        </button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
