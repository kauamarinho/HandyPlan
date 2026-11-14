import { useEffect, useRef } from 'react'
import { sugestoesPara } from '../../../lib/conexoes'
import { useT } from '../../../lib/i18n'
import { TIPOS_CATALOGO } from '../../../lib/catalogo'
import type { TipoWidget } from '../../../stores/guiasStore'
import { WIDGETS } from '../../../widgets/registro'

/**
 * "Criar novo widget": o que aparece ao soltar a seta num espaço vazio, com sugestões de widgets que combinam com o
 * de origem. Escolher um cria o widget ali e já o liga por uma seta.
 */
export function MenuSugestoes({ x, y, origem, aoEscolher, aoFechar }: { x: number; y: number; origem: TipoWidget; aoEscolher: (tipo: TipoWidget) => void; aoFechar: () => void }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const sugestoes = sugestoesPara(origem, TIPOS_CATALOGO)

  useEffect(() => {
    const fechar = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) aoFechar()
    }
    window.addEventListener('keydown', fechar)
    window.addEventListener('pointerdown', fechar, true)
    ref.current?.querySelector('button')?.focus()
    return () => {
      window.removeEventListener('keydown', fechar)
      window.removeEventListener('pointerdown', fechar, true)
    }
  }, [aoFechar])

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={t('criarNovoWidget')}
      className="surgir fixed z-[70] w-60 rounded-2xl border border-slate-200 bg-[var(--color-white)] p-2 shadow-2xl"
      // Sem sair da tela: o menu vira para o outro lado perto das bordas
      style={{ left: Math.min(x, window.innerWidth - 256), top: Math.min(y, window.innerHeight - (sugestoes.length * 40 + 56)) }}
    >
      <p className="px-2 pb-1 pt-1 text-xs font-medium text-slate-500">{t('criarNovoWidget')}</p>
      {sugestoes.map((tipo) => (
        <button
          key={tipo}
          type="button"
          role="menuitem"
          onClick={() => aoEscolher(tipo)}
          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm text-slate-800 outline-none hover:bg-slate-900/5 focus-visible:bg-slate-900/5 [&>span>svg]:size-4"
        >
          <span aria-hidden className="flex size-5 items-center justify-center text-slate-500">
            {WIDGETS[tipo].icone}
          </span>
          {WIDGETS[tipo].titulo}
        </button>
      ))}
    </div>
  )
}
