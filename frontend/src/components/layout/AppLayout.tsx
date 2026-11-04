import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Logo } from '../Logo'
import { FormTarefa } from '../FormTarefa'
import { useAuthStore } from '../../stores/authStore'

const ITENS = [
  { para: '/hoje', rotulo: 'Hoje', icone: '☀️' },
  { para: '/agenda', rotulo: 'Agenda', icone: '🗓️' },
  { para: '/tarefas', rotulo: 'Tarefas', icone: '✅' },
  { para: '/locais', rotulo: 'Locais', icone: '📍' },
  { para: '/agente', rotulo: 'Agente', icone: '✨' },
]

export function AppLayout() {
  const usuario = useAuthStore((s) => s.usuario)
  const sair = useAuthStore((s) => s.sair)
  const navigate = useNavigate()
  const qc = useQueryClient()

  function aoSair() {
    sair()
    qc.clear()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-dvh md:flex">
      {/* Menu lateral (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex dark:border-slate-800 dark:bg-slate-900">
        <Logo className="px-2 py-3" />
        <nav className="mt-6 flex flex-1 flex-col gap-1" aria-label="Principal">
          {ITENS.map((i) => (
            <NavLink
              key={i.para}
              to={i.para}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-200'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              <span aria-hidden>{i.icone}</span>
              {i.rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="truncate px-2 text-sm font-medium">{usuario?.nome}</p>
          <p className="truncate px-2 text-xs text-slate-500">{usuario?.email}</p>
          <button className="btn-ghost mt-2 w-full justify-start" onClick={aoSair}>
            Sair
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topo (celular) */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/90">
          <Logo tamanho={28} />
          <button className="btn-ghost" onClick={aoSair}>
            Sair
          </button>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-28 md:px-8 md:py-10 md:pb-10">
          <Outlet />
        </main>

        {/* Barra inferior (celular) */}
        <nav
          aria-label="Principal"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95"
        >
          {ITENS.map((i) => (
            <NavLink
              key={i.para}
              to={i.para}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                  isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500'
                }`
              }
            >
              <span className="text-lg" aria-hidden>
                {i.icone}
              </span>
              {i.rotulo}
            </NavLink>
          ))}
        </nav>
      </div>

      <FormTarefa />
    </div>
  )
}
