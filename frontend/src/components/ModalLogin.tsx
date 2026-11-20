import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { forwardRef, useState, type ComponentPropsWithoutRef } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useCadastrar, useEntrar, useSessao } from '../api/useAuth'
import { camposDeErro, mensagemDeErro } from '../lib/erros'
import { useUiStore, type ModoLogin } from '../stores/uiStore'
import { Botao } from './ui/Botao'
import { Campo } from './ui/Campo'
import { Modal } from './ui/Modal'
import { Segmentado } from './ui/Segmentado'

const esquemaEntrar = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail').email('E-mail inválido'),
  senha: z.string().min(1, 'Informe a senha'),
})
const esquemaCadastro = esquemaEntrar.extend({
  nome: z.string().trim().min(1, 'Informe seu nome').max(120, 'Máximo de 120 caracteres'),
  senha: z.string().min(8, 'Use pelo menos 8 caracteres').max(72, 'Máximo de 72 caracteres'),
})
type Valores = z.infer<typeof esquemaCadastro>

/** Janela de login/cadastro, aberta pelo ícone do usuário. O produto funciona antes disso, como visitante. */
export function ModalLogin() {
  const modo = useUiStore((s) => s.login)
  const abrir = useUiStore((s) => s.abrirLogin)
  const fechar = useUiStore((s) => s.fecharLogin)
  const { data: usuario } = useSessao()

  return (
    <Modal aberto={modo !== null} titulo={modo === 'cadastro' ? 'Criar conta' : 'Entrar'} onFechar={fechar}>
      {modo && (
        <div>
          <p className="text-sm text-slate-500">
            {modo === 'cadastro'
              ? usuario?.visitante
                ? 'Suas tarefas e anotações de agora continuam na conta nova.'
                : 'Leva menos de um minuto.'
              : 'Entre para ver o seu planejamento em qualquer aparelho.'}
          </p>
          <Segmentado
            rotulo="Entrar ou criar conta"
            tamanho="m"
            valor={modo}
            onChange={(m: ModoLogin) => abrir(m)}
            opcoes={[
              { valor: 'entrar', rotulo: 'Entrar' },
              { valor: 'cadastro', rotulo: 'Criar conta' },
            ]}
            className="mt-4 [&>div]:grid [&>div]:grid-cols-2"
          />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={modo} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
              <Formulario modo={modo} aoTerminar={fechar} />
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </Modal>
  )
}

function Formulario({ modo, aoTerminar }: { modo: ModoLogin; aoTerminar: () => void }) {
  const entrar = useEntrar()
  const cadastrar = useCadastrar()
  const cadastro = modo === 'cadastro'
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Valores>({
    // No modo "entrar" o nome não existe: valida só e-mail e senha.
    resolver: zodResolver(cadastro ? esquemaCadastro : (esquemaEntrar as unknown as typeof esquemaCadastro)),
    defaultValues: { nome: '', email: '', senha: '' },
  })
  const pendente = entrar.isPending || cadastrar.isPending

  async function aoEnviar(v: Valores) {
    try {
      const u = cadastro
        ? await cadastrar.mutateAsync({ nome: v.nome.trim(), email: v.email.trim(), senha: v.senha })
        : await entrar.mutateAsync({ email: v.email.trim(), senha: v.senha })
      toast.success(cadastro ? `Conta criada. Bem-vindo, ${u.nome}!` : `Olá, ${u.nome}!`)
      aoTerminar()
    } catch (e) {
      const campos = camposDeErro(e)
      for (const [campo, msg] of Object.entries(campos)) {
        if (campo === 'nome' || campo === 'email' || campo === 'senha') setError(campo, { message: msg })
      }
      if (Object.keys(campos).length === 0) toast.error(mensagemDeErro(e))
    }
  }

  return (
    <form onSubmit={handleSubmit(aoEnviar)} noValidate className="mt-4 space-y-3">
      {cadastro && (
        <Campo rotulo="Nome" erro={errors.nome?.message}>
          <input className="input" autoComplete="name" autoFocus placeholder="Como quer ser chamado" {...register('nome')} />
        </Campo>
      )}
      <Campo rotulo="E-mail" erro={errors.email?.message}>
        <input className="input" type="email" autoComplete="email" autoFocus={!cadastro} placeholder="voce@exemplo.com" {...register('email')} />
      </Campo>
      <Campo rotulo="Senha" erro={errors.senha?.message} dica={cadastro ? 'Pelo menos 8 caracteres.' : undefined}>
        <CampoSenha cadastro={cadastro} {...register('senha')} />
      </Campo>
      <Botao type="submit" className="group w-full" carregando={pendente}>
        {cadastro ? 'Criar conta' : 'Entrar'}
        {!pendente && <ArrowRight aria-hidden className="size-4 transition group-hover:translate-x-0.5" />}
      </Botao>
    </form>
  )
}

const CampoSenha = forwardRef<HTMLInputElement, { cadastro: boolean } & ComponentPropsWithoutRef<'input'>>(
  function CampoSenha({ cadastro, ...props }, ref) {
    const [visivel, setVisivel] = useState(false)
    const Icone = visivel ? EyeOff : Eye
    return (
      <div className="relative">
        <input
          ref={ref}
          className="input pr-11"
          type={visivel ? 'text' : 'password'}
          aria-label="Senha"
          autoComplete={cadastro ? 'new-password' : 'current-password'}
          placeholder="••••••••"
          {...props}
        />
        <button
          type="button"
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visivel}
          onClick={() => setVisivel((v) => !v)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-500 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-brand-500/60"
        >
          <Icone aria-hidden className="size-4" />
        </button>
      </div>
    )
  },
)
