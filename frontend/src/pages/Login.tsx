import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { AuthShell } from './AuthShell'
import { Campo } from '../components/ui/Campo'
import { useLogin } from '../api/useAuth'
import { useAuthStore } from '../stores/authStore'
import { mensagemDeErro } from '../lib/erros'

const esquema = z.object({
  email: z.string().min(1, 'Informe o e-mail').email('E-mail inválido'),
  senha: z.string().min(1, 'Informe a senha'),
})
type Valores = z.infer<typeof esquema>

export default function Login() {
  const navigate = useNavigate()
  const entrar = useAuthStore((s) => s.entrar)
  const login = useLogin()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({ resolver: zodResolver(esquema) })

  async function aoEnviar(v: Valores) {
    try {
      const r = await login.mutateAsync(v)
      entrar(r.token, r.usuario)
      toast.success(`Bem-vindo, ${r.usuario.nome.split(' ')[0]}!`)
      navigate('/hoje', { replace: true })
    } catch (e) {
      toast.error(mensagemDeErro(e, 'E-mail ou senha incorretos'))
    }
  }

  return (
    <AuthShell
      titulo="Entrar"
      subtitulo="Organize sua rotina e saia na hora certa."
      rodape={
        <>
          Ainda não tem conta?{' '}
          <Link to="/registro" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(aoEnviar)} className="space-y-4" noValidate>
        <Campo rotulo="E-mail" erro={errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            className="input"
            placeholder="voce@email.com"
            {...register('email')}
          />
        </Campo>
        <Campo rotulo="Senha" erro={errors.senha?.message}>
          <input type="password" autoComplete="current-password" className="input" {...register('senha')} />
        </Campo>
        <button type="submit" className="btn-primary w-full" disabled={login.isPending}>
          {login.isPending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </AuthShell>
  )
}
