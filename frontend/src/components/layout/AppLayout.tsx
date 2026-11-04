import { NavLink, Outlet } from 'react-router-dom'
import { Logo } from '../Logo'
import { FormTarefa } from '../FormTarefa'
import { BarraStatus } from './BarraStatus'
import { useUiStore } from '../../stores/uiStore'

export const GUIAS = [
  { para: '/inicio', rotulo: 'Início', icone: '⌂' },
  { para: '/planejamento', rotulo: 'Planejamento', icone: '🗓️' },
  { para: '/locais', rotulo: 'Locais', icone: '📍' },
  { para: '/agente', rotulo: 'Agente', icone: '✨' },
]

export function AppLayout() {
  const abrirNova = useUiStore((s) => s.abrirNovaTarefa)

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Barra de guias */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-3 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <Logo tamanho={26} className="shrink-0 [&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
        <nav aria-label="Guias" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {GUIAS.map((g) => (
            <NavLink
              key={g.para}
              to={g.para}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <span aria-hidden className="text-xs">
                {g.icone}
              </span>
              {g.rotulo}
            </NavLink>
          ))}
        </nav>
        <button className="btn-primary shrink-0 px-3 py-1.5" onClick={abrirNova}>
          <span aria-hidden>+</span>
          <span className="hidden sm:inline">Nova tarefa</span>
        </button>
      </header>

      <main className="flex-1 p-3 pb-16">
        <Outlet />
      </main>

      <BarraStatus />
      <FormTarefa />
    </div>
  )
}
