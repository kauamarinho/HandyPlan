import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Modal } from './ui/Modal'
import { Campo } from './ui/Campo'
import { SeletorDias } from './SeletorDias'
import { useLocais } from '../api/useLocais'
import { useSalvarTarefa } from '../api/useTarefas'
import { useUiStore } from '../stores/uiStore'
import { MODOS } from '../lib/constantes'
import { paraInputLocal } from '../lib/datas'
import { camposDeErro, mensagemDeErro } from '../lib/erros'
import type { ModoTransporte, Tarefa } from '../types'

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
  localOrigemId: z.string(),
  localDestinoId: z.string(),
  modoTransporte: z.string(),
  folgaMin: z
    .number({ error: 'Informe a folga em minutos' })
    .int('Use um número inteiro')
    .min(0, 'Não pode ser negativa')
    .max(720, 'Máximo de 720 minutos'),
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
      localOrigemId: t.localOrigem ? String(t.localOrigem.id) : '',
      localDestinoId: t.localDestino ? String(t.localDestino.id) : '',
      modoTransporte: t.modoTransporte ?? '',
      folgaMin: t.folgaMin,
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
    localOrigemId: '',
    localDestinoId: '',
    modoTransporte: '',
    folgaMin: 10,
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
  const { data: locais = [], isLoading: carregandoLocais } = useLocais()
  const salvar = useSalvarTarefa()
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: valoresIniciais(tarefa),
  })

  useEffect(() => reset(valoresIniciais(tarefa)), [tarefa, reset])

  async function aoEnviar(v: Valores) {
    try {
      await salvar.mutateAsync({
        id: tarefa?.id,
        titulo: v.titulo.trim(),
        descricao: v.descricao.trim() || null,
        inicio: new Date(v.inicio).toISOString(),
        duracaoMin: v.duracaoMin,
        recorrencia: v.recorrencia,
        localOrigemId: v.localOrigemId ? Number(v.localOrigemId) : null,
        localDestinoId: v.localDestinoId ? Number(v.localDestinoId) : null,
        modoTransporte: (v.modoTransporte || null) as ModoTransporte | null,
        folgaMin: v.folgaMin,
      })
      toast.success(tarefa ? 'Tarefa atualizada' : 'Tarefa criada')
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

  const semLocais = !carregandoLocais && locais.length === 0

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
          <input type="datetime-local" className="input" {...register('inicio')} />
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Origem" erro={errors.localOrigemId?.message}>
          <select className="input" {...register('localOrigemId')}>
            <option value="">Sem origem</option>
            {locais.map((l) => (
              <option key={l.id} value={l.id}>
                {l.apelido}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Destino" erro={errors.localDestinoId?.message}>
          <select className="input" {...register('localDestinoId')}>
            <option value="">Sem destino</option>
            {locais.map((l) => (
              <option key={l.id} value={l.id}>
                {l.apelido}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      {semLocais && (
        <p className="text-xs text-slate-500">
          Você ainda não tem locais salvos. Cadastre-os na página “Locais” para usar origem e destino.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Modo de transporte" erro={errors.modoTransporte?.message}>
          <select className="input" {...register('modoTransporte')}>
            <option value="">Não definido</option>
            {MODOS.map((m) => (
              <option key={m.valor} value={m.valor}>
                {m.icone} {m.rotulo}
              </option>
            ))}
          </select>
        </Campo>
        <Campo
          rotulo="Folga (min)"
          dica="Antecedência extra ao chegar"
          erro={errors.folgaMin?.message}
        >
          <input
            type="number"
            inputMode="numeric"
            className="input"
            {...register('folgaMin', { valueAsNumber: true })}
          />
        </Campo>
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
