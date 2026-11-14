import { Suspense } from 'react'
import { useT } from '../../../lib/i18n'
import type { WidgetPos } from '../../../stores/guiasStore'
import { WIDGETS } from '../../../widgets/registro'
import { LimiteErro } from '../../ui/LimiteErro'

export function PainelCelular({ widgets }: { widgets: WidgetPos[] }) {
  const t = useT()
  const ordem = [...widgets].sort((a, b) => a.y - b.y || a.x - b.x)
  if (ordem.length === 0)
    return (
      <div className="flex h-full items-center justify-center rounded-[20px] border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
        {t('guiaVaziaCelular')}
      </div>
    )
  return (
    <div className="h-full space-y-3 overflow-y-auto overscroll-contain pb-6">
      {ordem.map((w) => {
        const def = WIDGETS[w.tipo]
        // Altura proporcional à do layout do computador, dentro de limites confortáveis para o polegar
        const altura = Math.round(Math.min(620, Math.max(340, w.h * 900)))
        return (
          <div key={w.id} style={{ height: altura }}>
            <LimiteErro titulo={def.titulo}>
              <Suspense fallback={<div className="card h-full animate-pulse" />}>
                <def.Componente className="h-full" widgetId={w.id} opcoes={w.opcoes} />
              </Suspense>
            </LimiteErro>
          </div>
        )
      })}
    </div>
  )
}
