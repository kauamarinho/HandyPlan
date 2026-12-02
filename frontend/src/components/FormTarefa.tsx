import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Modal } from './ui/Modal'
import { Campo } from './ui/Campo'
import { SeletorDataHora } from './ui/SeletoresData'
import { SeletorDias } from './SeletorDias'
import { useSalvarTarefa } from '../api/useTarefas'
import { useUiStore } from '../stores/uiStore'
import { useCoresEscolhiveis, useCoresStore, useMapaDeCores } from '../lib/cores'
import { paraInputLocal } from '../lib/datas'
import { camposDeErro, mensagemDeErro } from '../lib/erros'
import type { Tarefa } from '../types'

const esquema = z.object({
  titulo: z.string().trim().min(1, 'Informe o título').max(150, 'Máximo de 150 caracteres'),
  descricao: z.string().max(2000, 'Máximo de 2000 caracteres'),
  inicio: z.string().min(1, 'Informe a data e a hora'),
  duracaoMin: z
    .number({ error: 'Informe a duração em minutos' })
    .int('Use um número inteiro')
    .min(1, 'Mínimo de 1 minuto')
    .max(1440, 'Máximo de 1440 minutos'),
  recorrencia: z.string().nullable(),
})
type Valores = z.infer<typeof esquema>

function valoresIniciais(t: Tarefa | null): Valores {
  if (t) {
    return {
      titulo: t.titulo,
      descricao: t.descricao ?? '',
      inicio: paraInputLocal(new Date(t.inicio)),
      duracaoMin: t.duracaoMin,
      recorrencia: t.recorrencia,
    }
  }
  const proxima = new Date()
  proxima.setHours(proxima.getHours() + 1, 0, 0, 0)
  return {
    titulo: '',
    descricao: '',
    inicio: paraInputLocal(proxima),
    duracaoMin: 60,
    recorrencia: null,
  }
}

/** Modal de criação/edição, controlado pelo uiStore. */
export function FormTarefa() {
  const tarefaEmEdicao = useUiStore((s) => s.tarefaEmEdicao)
  const fechar = useUiStore((s) => s.fecharFormTarefa)
  const aberto = tarefaEmEdicao !== undefined

  return (
    <Modal
      aberto={aberto}
      titulo={tarefaEmEdicao ? 'Editar tarefa' : 'Nova tarefa'}
      onFechar={fechar}
    >
      {aberto && <Conteudo tarefa={tarefaEmEdicao} onFechar={fechar} />}
    </Modal>
  )
}

function Conteudo({ tarefa, onFechar }: { tarefa: Tarefa | null; onFechar: () => void }) {
  const salvar = useSalvarTarefa()
  const mapa = useMapaDeCores()
  const escolhiveis = useCoresEscolhiveis()
  const definirCor = useCoresStore((st) => st.definir)
  const [cor, setCor] = useState<string | null>(() =>
    tarefa ? (useCoresStore.getState().porTarefa[tarefa.id] ?? null) : null,
  )
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    control,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciais(tarefa),
  })

  useEffect(() => reset(valoresIniciais(tarefa)), [tarefa, reset])

  async function aoEnviar(v: Valores) {
    try {
      const salva = await salvar.mutateAsync({
        id: tarefa?.id,
        titulo: v.titulo.trim(),
        descricao: v.descricao.trim() || null,
        inicio: new Date(v.inicio).toISOString(),
        duracaoMin: v.duracaoMin,
        recorrencia: v.recorrencia,
        // campos de deslocamento não são mais editáveis aqui; preserva o que já existia na tarefa
        localOrigemId: tarefa?.localOrigem?.id ?? null,
        localDestinoId: tarefa?.localDestino?.id ?? null,
        modoTransporte: tarefa?.modoTransporte ?? null,
        folgaMin: tarefa?.folgaMin ?? 0,
      })
      definirCor(salva.id, cor)
      onFechar()
    } catch (err) {
      const campos = camposDeErro(err)
      const nomes = Object.keys(esquema.shape)
      let mapeou = false
      for (const [campo, msg] of Object.entries(campos)) {
        if (nomes.includes(campo)) {
          setError(campo as keyof Valores, { message: msg })
          mapeou = true
        }
      }
      toast.error(mapeou ? 'Corrija os campos destacados' : mensagemDeErro(err))
    }
  }

  return (
    <form onSubmit={handleSubmit(aoEnviar)} className="space-y-4" noValidate>
      <Campo rotulo="Título" erro={errors.titulo?.message}>
        <input className="input" autoFocus placeholder="Ex.: Reunião com cliente" {...register('titulo')} />
      </Campo>

      <Campo rotulo="Descrição (opcional)" erro={errors.descricao?.message}>
        <textarea className="input min-h-20" rows={2} {...register('descricao')} />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Data e hora" erro={errors.inicio?.message}>
          <Controller
            control={control}
            name="inicio"
            render={({ field }) => <SeletorDataHora valor={field.value} onChange={field.onChange} invalido={!!errors.inicio} />}
          />
        </Campo>
        <Campo rotulo="Duração (min)" erro={errors.duracaoMin?.message}>
          <input
            type="number"
            inputMode="numeric"
            className="input"
            {...register('duracaoMin', { valueAsNumber: true })}
          />
        </Campo>
      </div>

      <div>
        <span className="label">Cor no calendário</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCor(null)}
            title="Automática"
            className={`flex size-7 items-center justify-center rounded-full border text-[10px] text-slate-500 ${
              cor === null ? 'ring-2 ring-blue-500 ring-offset-2' : ''
            }`}
          >
            auto
          </button>
          {escolhiveis.map((c) => (
            <button
              key={c.id}
              type="button"
              title={c.nome}
              aria-label={c.nome}
              onClick={() => setCor(c.hex)}
              className={`size-7 rounded-full ${cor !== null && mapa(cor) === c.cor ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
              style={{ backgroundColor: c.cor }}
            />
          ))}
        </div>
      </div>

      <div>
        <span className="label">Repetir nos dias</span>
        <SeletorDias
          valor={watch('recorrencia')}
          onChange={(v) => setValue('recorrencia', v, { shouldDirty: true })}
        />
        <p className="mt-1 text-xs text-slate-500">
          Sem dias marcados, a tarefa acontece apenas na data escolhida.
        </p>
        {errors.recorrencia && (
          <p className="mt-1 text-xs text-red-600">{errors.recorrencia.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onFechar}>
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={salvar.isPending}>
          {salvar.isPending ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
