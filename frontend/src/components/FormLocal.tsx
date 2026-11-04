import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Modal } from './ui/Modal'
import { Campo } from './ui/Campo'
import { useSalvarLocal } from '../api/useLocais'
import { camposDeErro, mensagemDeErro } from '../lib/erros'
import type { Local } from '../types'

const esquema = z.object({
  apelido: z.string().trim().min(1, 'Informe um apelido').max(100, 'Máximo de 100 caracteres'),
  endereco: z.string().trim().min(1, 'Informe o endereço').max(300, 'Máximo de 300 caracteres'),
  // Opcionais na API: campo vazio vira null
  latitude: z.number({ error: 'Número inválido' }).min(-90, 'Entre -90 e 90').max(90, 'Entre -90 e 90').nullable(),
  longitude: z
    .number({ error: 'Número inválido' })
    .min(-180, 'Entre -180 e 180')
    .max(180, 'Entre -180 e 180')
    .nullable(),
})
type Valores = z.infer<typeof esquema>

const numeroOuNulo = (v: unknown) => (v === '' || v == null ? null : Number(v))

interface Props {
  aberto: boolean
  /** null = novo local */
  local: Local | null
  onFechar: () => void
}

export function FormLocal({ aberto, local, onFechar }: Props) {
  return (
    <Modal aberto={aberto} titulo={local ? 'Editar local' : 'Novo local'} onFechar={onFechar}>
      {aberto && <Conteudo local={local} onFechar={onFechar} />}
    </Modal>
  )
}

function Conteudo({ local, onFechar }: { local: Local | null; onFechar: () => void }) {
  const salvar = useSalvarLocal()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: local
      ? {
          apelido: local.apelido,
          endereco: local.endereco,
          latitude: local.latitude,
          longitude: local.longitude,
        }
      : { apelido: '', endereco: '', latitude: null, longitude: null },
  })

  async function aoEnviar(v: Valores) {
    try {
      await salvar.mutateAsync({ id: local?.id, ...v })
      toast.success(local ? 'Local atualizado' : 'Local criado')
      onFechar()
    } catch (err) {
      const campos = camposDeErro(err)
      let mapeou = false
      for (const [campo, msg] of Object.entries(campos)) {
        if (campo in esquema.shape) {
          setError(campo as keyof Valores, { message: msg })
          mapeou = true
        }
      }
      toast.error(mapeou ? 'Corrija os campos destacados' : mensagemDeErro(err))
    }
  }

  return (
    <form onSubmit={handleSubmit(aoEnviar)} className="space-y-4" noValidate>
      <Campo rotulo="Apelido" erro={errors.apelido?.message}>
        <input className="input" autoFocus placeholder="Ex.: Casa, Trabalho" {...register('apelido')} />
      </Campo>
      <Campo rotulo="Endereço" erro={errors.endereco?.message}>
        <input className="input" placeholder="Rua, número, bairro, cidade" {...register('endereco')} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Latitude (opcional)" erro={errors.latitude?.message} dica="Ex.: -23.5505">
          <input
            type="number"
            step="any"
            inputMode="decimal"
            className="input"
            {...register('latitude', { setValueAs: numeroOuNulo })}
          />
        </Campo>
        <Campo rotulo="Longitude (opcional)" erro={errors.longitude?.message} dica="Ex.: -46.6333">
          <input
            type="number"
            step="any"
            inputMode="decimal"
            className="input"
            {...register('longitude', { setValueAs: numeroOuNulo })}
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
