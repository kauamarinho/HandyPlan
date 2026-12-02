import { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CalendarClock, Plus, X } from 'lucide-react'
import { Widget, BotaoAdicionar, BotaoIcone } from '../components/Widget'
import { Vazio } from '../components/ui/Estados'
import { Modal } from '../components/ui/Modal'
import { Campo } from '../components/ui/Campo'
import { SeletorData, SeletorHora } from '../components/ui/SeletoresData'
import { CORES, useCoresEscolhiveis, useMapaDeCores } from '../lib/cores'
import { formatarHora, mesmoDia, paraISODia, somarDias } from '../lib/datas'
import { useAgora } from '../lib/useAgora'
import { useEventosStore, type Evento } from '../stores/eventosStore'

/** "1h", "1h30", "45 min" */
function duracao(ms: number): string {
  const min = Math.round(ms / 60000)
  if (min < 60) return `${min} min`
  const resto = min % 60
  return `${Math.floor(min / 60)}h${resto ? String(resto).padStart(2, '0') : ''}`
}

function dataCurta(d: Date): string {
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
  return `${dia[0].toUpperCase()}${dia.slice(1)}. ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`
}

function quando(e: Evento, agora: Date): string {
  const inicio = new Date(e.inicio)
  if (mesmoDia(inicio, agora)) return `hoje às ${formatarHora(inicio)}`
  if (mesmoDia(inicio, somarDias(agora, 1))) return `amanhã às ${formatarHora(inicio)}`
  return `${dataCurta(inicio)} às ${formatarHora(inicio)}`
}

/** Compromissos com hora marcada: os de hoje e os próximos. Os que já passaram hoje ficam apagados. */
export function Eventos({ className = '' }: { className?: string }) {
  const mapa = useMapaDeCores()
  const eventos = useEventosStore((s) => s.eventos)
  const excluir = useEventosStore((s) => s.excluir)
  const agora = useAgora(1000 * 30)
  // undefined = fechado, null = novo, Evento = edição
  const [editando, setEditando] = useState<Evento | null | undefined>(undefined)
  const [excluindo, setExcluindo] = useState<Evento | null>(null)

  const { hoje, proximos, seguinte } = useMemo(() => {
    const ordem = [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio))
    const deHoje = ordem.filter((e) => mesmoDia(new Date(e.inicio), agora))
    const depois = ordem.filter((e) => new Date(e.inicio) > agora && !mesmoDia(new Date(e.inicio), agora))
    return {
      hoje: deHoje,
      proximos: depois,
      seguinte: ordem.find((e) => new Date(e.inicio) > agora),
    }
  }, [eventos, agora])

  // Função comum, chamada direto: como componente declarado aqui dentro, remontaria a lista a cada render.
  const lista = (titulo: string, itens: Evento[], comData: boolean) => (
    <section>
      <h3 className="mb-1 text-[11px] font-medium tracking-wider text-slate-500">{titulo}</h3>
      <ul className="space-y-0.5">
        {itens.map((e) => {
          const inicio = new Date(e.inicio)
          const fim = new Date(e.fim)
          return (
            <li key={e.id} className={`group flex items-center gap-1 rounded-lg hover:bg-slate-100 ${fim < agora ? 'opacity-50' : ''}`}>
              <button type="button" onClick={() => setEditando(e)} className="flex min-w-0 flex-1 items-stretch gap-2.5 px-1 py-1.5 text-left">
                <span aria-hidden className="w-1 shrink-0 rounded-full" style={{ backgroundColor: mapa(e.cor) }} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{e.titulo}</span>
                  <span className="block truncate text-xs tabular-nums text-slate-500">
                    {comData && `${dataCurta(inicio)} · `}
                    {formatarHora(inicio)} – {formatarHora(fim)} · {duracao(fim.getTime() - inicio.getTime())}
                  </span>
                </span>
              </button>
              <button type="button"
                aria-label={`Remover ${e.titulo}`}
                title="Remover evento"
                onClick={() => setExcluindo(e)}
                className="mr-1 flex size-5 shrink-0 items-center justify-center rounded text-slate-500 opacity-0 transition hover:bg-slate-200 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <Widget
      icone={<CalendarClock />}
      titulo="Eventos"
      subtitulo={seguinte ? `Próximo: ${seguinte.titulo}, ${quando(seguinte, agora)}` : 'Nenhum evento à frente'}
      className={className}
      acao={
        <BotaoIcone rotulo="Novo evento" onClick={() => setEditando(null)}>
          <Plus aria-hidden className="size-4" />
        </BotaoIcone>
      }
      rodape={<BotaoAdicionar rotulo="Adicionar evento" onClick={() => setEditando(null)} />}
    >
      {hoje.length === 0 && proximos.length === 0 ? (
        <Vazio icone={<CalendarClock className="size-9 text-slate-400" />} titulo="Nenhum evento" texto="Adicione reuniões, provas e outros compromissos com hora marcada." />
      ) : (
        <div className="space-y-3">
          {hoje.length > 0 && lista('HOJE', hoje, false)}
          {proximos.length > 0 && lista('PRÓXIMOS', proximos, true)}
        </div>
      )}

      <Modal aberto={editando !== undefined} titulo={editando ? 'Editar evento' : 'Novo evento'} onFechar={() => setEditando(undefined)}>
        {editando !== undefined && <FormEvento evento={editando} onFechar={() => setEditando(undefined)} />}
      </Modal>

      <Modal aberto={excluindo !== null} titulo="Remover evento" onFechar={() => setExcluindo(null)}>
        <div className="space-y-4">
          <p className="text-sm">
            Remover <strong>“{excluindo?.titulo}”</strong>? Isso não pode ser desfeito.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setExcluindo(null)}>
              Cancelar
            </button>
            <button type="button"
              className="btn-danger"
              onClick={() => {
                if (excluindo) excluir(excluindo.id)
                setExcluindo(null)
              }}
            >
              Remover
            </button>
          </div>
        </div>
      </Modal>
    </Widget>
  )
}

const esquema = z
  .object({
    titulo: z.string().trim().min(1, 'Informe o título').max(150, 'Máximo de 150 caracteres'),
    data: z.string().min(1, 'Informe a data'),
    inicio: z.string().min(1, 'Informe o início'),
    fim: z.string().min(1, 'Informe o fim'),
  })
  .refine((v) => v.fim > v.inicio, { path: ['fim'], message: 'O fim precisa ser depois do início' })
type Valores = z.infer<typeof esquema>

const hora = (d: Date) => d.toTimeString().slice(0, 5)

function FormEvento({ evento, onFechar }: { evento: Evento | null; onFechar: () => void }) {
  const salvar = useEventosStore((s) => s.salvar)
  const mapa = useMapaDeCores()
  const escolhiveis = useCoresEscolhiveis()
  const [cor, setCor] = useState(evento?.cor ?? CORES[0].hex)
  const proximaHora = new Date()
  proximaHora.setHours(proximaHora.getHours() + 1, 0, 0, 0)
  const umaHoraDepois = new Date(proximaHora.getTime() + 3600000)
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: evento
      ? {
          titulo: evento.titulo,
          data: paraISODia(new Date(evento.inicio)),
          inicio: hora(new Date(evento.inicio)),
          fim: hora(new Date(evento.fim)),
        }
      : {
          titulo: '',
          data: paraISODia(proximaHora),
          inicio: hora(proximaHora),
          // Sem atravessar a meia-noite: o evento começa e termina no mesmo dia.
          fim: mesmoDia(proximaHora, umaHoraDepois) ? hora(umaHoraDepois) : '23:59',
        },
  })

  function aoEnviar(v: Valores) {
    salvar({
      id: evento?.id,
      titulo: v.titulo.trim(),
      inicio: new Date(`${v.data}T${v.inicio}`).toISOString(),
      fim: new Date(`${v.data}T${v.fim}`).toISOString(),
      cor,
    })
    onFechar()
  }

  return (
    <form onSubmit={handleSubmit(aoEnviar)} className="space-y-4" noValidate>
      <Campo rotulo="Título" erro={errors.titulo?.message}>
        <input className="input" autoFocus placeholder="Ex.: Reunião com o orientador" {...register('titulo')} />
      </Campo>
      <Campo rotulo="Data" erro={errors.data?.message}>
        <Controller control={control} name="data" render={({ field }) => <SeletorData valor={field.value} onChange={field.onChange} invalido={!!errors.data} />} />
      </Campo>
      <div className="grid grid-cols-2 gap-4">
        <Campo rotulo="Início" erro={errors.inicio?.message}>
          <Controller control={control} name="inicio" render={({ field }) => <SeletorHora valor={field.value} onChange={field.onChange} invalido={!!errors.inicio} />} />
        </Campo>
        <Campo rotulo="Fim" erro={errors.fim?.message}>
          <Controller control={control} name="fim" render={({ field }) => <SeletorHora valor={field.value} onChange={field.onChange} invalido={!!errors.fim} />} />
        </Campo>
      </div>
      <div>
        <span className="label">Cor</span>
        <div className="flex flex-wrap gap-2">
          {escolhiveis.map((c) => {
            const marcada = mapa(cor) === c.cor
            return (
              <button
                key={c.id}
                type="button"
                title={c.nome}
                aria-label={c.nome}
                aria-pressed={marcada}
                onClick={() => setCor(c.hex)}
                className={`size-7 rounded-full ${marcada ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
                style={{ backgroundColor: c.cor }}
              />
            )
          })}
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onFechar}>
          Cancelar
        </button>
        <button type="submit" className="btn-primary">
          Salvar
        </button>
      </div>
    </form>
  )
}
