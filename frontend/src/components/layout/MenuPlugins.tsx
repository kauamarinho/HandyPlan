import * as Popover from '@radix-ui/react-popover'
import { ArrowRight, Plug } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { usePlugins } from '../../api/useIntegracoes'
import { irPara } from '../../lib/rota'
import { ChavePlugin, ORDEM_PLUGINS, PLUGINS, SituacaoPlugin } from '../plugins/comum'

/** Ícone de plugins ao lado do perfil: só liga e desliga. Conectar e configurar ficam na página Plugins. */
export function MenuPlugins({ className = '' }: { className?: string }) {
  const [aberto, setAberto] = useState(false)
  const { data, isError } = usePlugins()
  const ligados = (data ?? []).filter((p) => p.ativo && p.conectado).length

  // Volta do login no Google: o backend redireciona com ?google=conectado|erro (fica aqui porque o cabeçalho está sempre na tela)
  useEffect(() => {
    const url = new URL(window.location.href)
    const google = url.searchParams.get('google')
    if (!google) return
    if (google === 'conectado') toast.success('Google Agenda conectado: as tarefas novas vão para lá em azul')
    else toast.error('Não foi possível conectar o Google Agenda')
    url.searchParams.delete('google')
    window.history.replaceState(null, '', url.toString())
  }, [])

  return (
    <Popover.Root open={aberto} onOpenChange={setAberto}>
      <Popover.Trigger aria-label="Plugins" title="Plugins" className={`relative ${className}`}>
        <Plug aria-hidden className="size-4" />
        {ligados > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-brand-600" />}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} collisionPadding={12} className="surgir z-[60] w-72 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl shadow-slate-900/10">
          <p className="px-2.5 pb-1 pt-2 font-serif text-lg text-slate-900">Plugins</p>
          {isError && <p className="px-2.5 pb-2 text-sm text-red-600">Não foi possível carregar os plugins.</p>}
          <ul>
            {ORDEM_PLUGINS.map((tipo) => {
              const p = data?.find((x) => x.tipo === tipo)
              if (!p) return null
              const info = PLUGINS[tipo]
              return (
                <li key={tipo} className="flex items-center gap-3 rounded-xl px-2.5 py-2">
                  <span className="shrink-0">{info.icone('size-7')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{info.nome}</span>
                    <SituacaoPlugin p={p} />
                  </span>
                  <ChavePlugin p={p} aoIrConectar={() => setAberto(false)} />
                </li>
              )
            })}
          </ul>
          <Popover.Close
            onClick={() => irPara('plugins')}
            className="mt-1 flex w-full items-center justify-between rounded-xl border-t border-slate-200 px-2.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-900/5 hover:text-slate-900"
          >
            Conectar e configurar <ArrowRight aria-hidden className="size-4" />
          </Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
