import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { AuthShell } from './AuthShell'
import { Campo } from '../components/ui/Campo'
import { useRegistro } from '../api/useAuth'
import { useAuthStore } from '../stores/authStore'
import { camposDeErro, mensagemDeErro } from '../lib/erros'

const esquema = z
  .object({
    nome: z.string().trim().min(1, 'Informe seu nome').max(100, 'Máximo de 100 caracteres'),
    email: z.string().min(1, 'Informe o e-mail').email('E-mail inválido'),
    senha: z.string().min(6, 'A senha deve ter ao menos 6 caracteres'),
    confirmar: z.string(),
  })
  .refine((v) => v.senha === v.confirmar, { path: ['confirmar'], message: 'As senhas não conferem' })
type Valores = z.infer<typeof esquema>

export default function Registro() {
  const navigate = useNavigate()
  const entrar = useAuthStore((s) => s.entrar)
  const registro = useRegistro()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Valores>({ resolver: zodResolver(esquema) })

  async function aoEnviar({ nome, email, senha }: Valores) {
    try {
      const r = await registro.mutateAsync({ nome: nome.trim(), email, senha })
      entrar(r.token, r.usuario)
      toast.success('Conta criada com sucesso!')
      navigate('/hoje', { replace: true })
    } catch (e) {
      let mapeou = false
      for (const [campo, msg] of Object.entries(camposDeErro(e))) {
        if (campo === 'nome' || campo === 'email' || campo === 'senha') {
          setError(campo, { message: msg })
          mapeou = true
        }
      }
      toast.error(mapeou ? 'Corrija os campos destacados' : mensagemDeErro(e))
    }
  }

  return (
    <AuthShell
      titulo="Criar conta"
      subtitulo="Comece a planejar sua rotina em um minuto."
      rodape={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(aoEnviar)} className="space-y-4" noValidate>
        <Campo rotulo="Nome" erro={errors.nome?.message}>
          <input autoComplete="name" className="input" {...register('nome')} />
        </Campo>
        <Campo rotulo="E-mail" erro={errors.email?.message}>
          <input type="email" autoComplete="email" className="input" {...register('email')} />
        </Campo>
        <Campo rotulo="Senha" erro={errors.senha?.message}>
          <input type="password" autoComplete="new-password" className="input" {...register('senha')} />
        </Campo>
        <Campo rotulo="Confirmar senha" erro={errors.confirmar?.message}>
          <input type="password" autoComplete="new-password" className="input" {...register('confirmar')} />
        </Campo>
        <button type="submit" className="btn-primary w-full" disabled={registro.isPending}>
          {registro.isPending ? 'Criando…' : 'Criar conta'}
        </button>
      </form>
    </AuthShell>
  )
}
