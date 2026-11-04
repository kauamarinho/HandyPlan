import type { ReactNode } from 'react'
import { Logo } from '../components/Logo'

export function AuthShell({
  titulo,
  subtitulo,
  rodape,
  children,
}: {
  titulo: string
  subtitulo: string
  rodape: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-brand-50 to-slate-50 px-4 py-10 dark:from-slate-900 dark:to-slate-950">
      <Logo tamanho={52} className="mb-8" />
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold">{titulo}</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitulo}</p>
        {children}
      </div>
      <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">{rodape}</p>
    </div>
  )
}
