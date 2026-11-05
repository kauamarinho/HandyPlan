import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CalendarCheck, Sparkles, UserRound, Wand2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useCadastrar, useEntrar, useEntrarComoVisitante } from '../api/useAuth'
import { camposDeErro, mensagemDeErro } from '../lib/erros'
import { cssDoFundo, useAparenciaStore } from '../lib/aparencia'
import { Botao } from './ui/Botao'
import { Campo } from './ui/Campo'
import { Segmentado } from './ui/Segmentado'

// WebGL só carrega se a tela tiver espaço para o painel do Handy.
const Handy3D = lazy(() => import('./Handy3D').then((m) => ({ default: m.Handy3D })))

type Modo = 'entrar' | 'cadastro'

const esquemaEntrar = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail').email('E-mail inválido'),
  senha: z.string().min(1, 'Informe a senha'),
})
const esquemaCadastro = esquemaEntrar.extend({
  nome: z.string().trim().min(1, 'Informe seu nome').max(120, 'Máximo de 120 caracteres'),
  senha: z.string().min(8, 'Use pelo menos 8 caracteres').max(72, 'Máximo de 72 caracteres'),
})
type ValoresCadastro = z.infer<typeof esquemaCadastro>

const DESTAQUES = [
  { icone: <CalendarCheck />, texto: 'Semana, tarefas e eventos num painel que você monta' },
  { icone: <Sparkles />, texto: 'O Handy organiza a agenda conversando com você' },
  { icone: <Wand2 />, texto: 'Anotações em blocos, no estilo Notion' },
]

/** Tela de entrada: login, cadastro ou visitante. A página inteira é o cenário do Handy; o login é um cartão compacto. */
export function TelaLogin() {
  const [modo, setModo] = useState<Modo>('entrar')
  const visitante = useEntrarComoVisitante()
  const fundo = useAparenciaStore((s) => cssDoFundo(s.handy, s.paleta))

  return (
    <div className="relative flex min-h-dvh overflow-hidden text-[#ffffff]" style={{ background: fundo }}>
      {/* O render cobre a tela toda (telas largas): o fundo é um só, o mesmo do 3D */}
      <div className="absolute inset-0 hidden lg:block">
        <Suspense fallback={null}>
          <Handy3D estado="parado" zoom={1.5} camX={1.55} camY={-0.32} className="absolute inset-0 size-full" />
        </Suspense>
      </div>

      <div className="pointer-events-none relative z-10 hidden flex-1 flex-col justify-end space-y-5 p-12 lg:flex">
        <h1 className="text-4xl font-bold leading-tight tracking-tight">
          Planeje a semana
          <br />
          com uma mãozinha.
        </h1>
        <ul className="space-y-2.5">
          {DESTAQUES.map((d, i) => (
            <motion.li
              key={d.texto}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.1, duration: 0.4, ease: 'easeOut' }}
              className="flex items-center gap-3 text-sm opacity-90"
            >
              <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-white/15 [&>svg]:size-4">
                {d.icone}
              </span>
              {d.texto}
            </motion.li>
          ))}
        </ul>
      </div>

      {/* Cartão de login */}
      <main className="relative z-10 flex w-full items-center justify-center p-4 lg:w-auto lg:pr-16">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          className="w-full max-w-[22rem] rounded-3xl bg-white p-7 text-slate-900 shadow-2xl shadow-black/25"
        >
          <p className="text-2xl font-bold tracking-tight">
            Handy<span className="text-brand-600">Plan</span>
          </p>
          <h2 className="mt-5 text-lg font-semibold tracking-tight">{modo === 'entrar' ? 'Bem-vindo de volta' : 'Crie sua conta'}</h2>
          <p className="text-xs text-slate-500">{modo === 'entrar' ? 'Entre para ver seu planejamento.' : 'Leva menos de um minuto.'}</p>

          <Segmentado
            rotulo="Entrar ou criar conta"
            tamanho="m"
            valor={modo}
            onChange={setModo}
            opcoes={[
              { valor: 'entrar', rotulo: 'Entrar' },
              { valor: 'cadastro', rotulo: 'Criar conta' },
            ]}
            className="mt-4 [&>div]:grid [&>div]:grid-cols-2"
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={modo}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <Formulario modo={modo} />
            </motion.div>
          </AnimatePresence>

          <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> ou <span className="h-px flex-1 bg-slate-200" />
          </div>

          <Botao
            variante="secundario"
            className="w-full"
            icone={<UserRound />}
            carregando={visitante.isPending}
            onClick={() => visitante.mutate(undefined, { onError: (e) => toast.error(mensagemDeErro(e)) })}
          >
            Entrar como visitante
          </Botao>
          <p className="mt-2 text-center text-[11px] text-slate-500">Sem cadastro. Os dados de visitante são apagados em 24 horas.</p>
        </motion.div>
      </main>
    </div>
  )
}

function Formulario({ modo }: { modo: Modo }) {
  const entrar = useEntrar()
  const cadastrar = useCadastrar()
  const cadastro = modo === 'cadastro'
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ValoresCadastro>({
    // No modo "entrar" o nome não existe: valida só e-mail e senha.
    resolver: zodResolver(cadastro ? esquemaCadastro : (esquemaEntrar as unknown as typeof esquemaCadastro)),
    defaultValues: { nome: '', email: '', senha: '' },
  })
  const pendente = entrar.isPending || cadastrar.isPending

  async function aoEnviar(v: ValoresCadastro) {
    try {
      if (cadastro) await cadastrar.mutateAsync({ nome: v.nome.trim(), email: v.email.trim(), senha: v.senha })
      else await entrar.mutateAsync({ email: v.email.trim(), senha: v.senha })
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
        <input
          className="input"
          type="password"
          autoComplete={cadastro ? 'new-password' : 'current-password'}
          placeholder="••••••••"
          {...register('senha')}
        />
      </Campo>
      <Botao type="submit" className="group w-full" carregando={pendente}>
        {cadastro ? 'Criar conta' : 'Entrar'}
        {!pendente && <ArrowRight aria-hidden className="size-4 transition group-hover:translate-x-0.5" />}
      </Botao>
    </form>
  )
}
