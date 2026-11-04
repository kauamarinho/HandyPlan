import { DIAS, diasDaRecorrencia } from '../lib/datas'

interface Props {
  /** "SEG,QUA" ou null */
  valor: string | null
  onChange: (valor: string | null) => void
}

export function SeletorDias({ valor, onChange }: Props) {
  const ativos = diasDaRecorrencia(valor)

  function alternar(sigla: string) {
    const novos = ativos.includes(sigla) ? ativos.filter((s) => s !== sigla) : [...ativos, sigla]
    // mantém a ordem da semana
    const ordenados = DIAS.map((d) => d.sigla as string).filter((s) => novos.includes(s))
    onChange(ordenados.length ? ordenados.join(',') : null)
  }

  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dias da semana">
      {DIAS.map((d) => {
        const on = ativos.includes(d.sigla)
        return (
          <button
            key={d.sigla}
            type="button"
            aria-pressed={on}
            title={d.longo}
            onClick={() => alternar(d.sigla)}
            className={`size-10 rounded-full text-xs font-semibold transition ${
              on
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {d.curto}
          </button>
        )
      })}
    </div>
  )
}
