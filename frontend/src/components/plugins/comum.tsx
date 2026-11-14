import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { type Plugin, type TipoPlugin, useDefinirPlugin } from '../../api/useIntegracoes'
import { mensagemDeErro } from '../../lib/erros'
import { irPara } from '../../lib/rota'
import { Mail } from 'lucide-react'
import { IconeGoogleAgenda, IconeTelegram } from '../IconesMarcas'

/** O que cada plugin é e faz, igual no menu do cabeçalho e na página Plugins. */
export const PLUGINS: Record<TipoPlugin, { nome: string; icone: (classe: string) => ReactNode; texto: string; teste: string; passos: string[] }> = {
  google: {
    nome: 'Google Agenda',
    icone: (c) => <IconeGoogleAgenda className={c} />,
    texto: 'Cada tarefa nova vira um evento azul no seu Google Agenda.',
    teste: 'Criar evento de teste',
    passos: [
      'Toque em “Conectar com o Google” e escolha a sua conta.',
      'Permita que o Handy crie eventos. Ele não lê nem muda o resto da sua agenda.',
      'Pronto: tarefas novas, do app, do Handy ou do Telegram, aparecem em azul no Google Agenda.',
    ],
  },
  telegram: {
    nome: 'Telegram',
    icone: (c) => <IconeTelegram className={c} />,
    texto: 'Mande “dentista quinta às 15h” ao Handy e a tarefa entra na agenda. Resumo do dia às 7h.',
    teste: 'Mandar o resumo agora',
    passos: [
      'Toque em “Conectar no Telegram”: o bot do Handy abre no Telegram.',
      'Toque em “Começar” no bot. A conexão aparece aqui sozinha.',
      'Mande as tarefas como falaria, por exemplo “marca academia amanhã às 7h”. /hoje mostra o seu dia.',
    ],
  },
  email: {
    nome: 'E-mail',
    // O e-mail não é de uma plataforma só: fica o envelope simples, como no começo
    icone: (c) => (
      <span className={`${c} flex items-center justify-center rounded-lg bg-slate-900/5 text-slate-600`}>
        <Mail aria-hidden className="size-1/2" />
      </span>
    ),
    texto: 'O resumo do seu dia toda manhã, às 7h, com a cara do Handy.',
    teste: 'Enviar e-mail de teste',
    passos: ['Ative: o resumo vai para o e-mail da sua conta.', 'Envie um teste para conferir se chegou (veja também o spam).', 'A partir de amanhã, o resumo chega às 7h.'],
  },
}

export const ORDEM_PLUGINS: TipoPlugin[] = ['google', 'telegram', 'email']

export function SituacaoPlugin({ p }: { p: Plugin }) {
  const [texto, classe] = !p.disponivel
    ? ['Falta configurar', 'bg-amber-500/15 text-amber-700']
    : p.conectado
      ? p.ativo
        ? ['Ligado', 'bg-emerald-500/15 text-emerald-700']
        : ['Desligado', 'bg-slate-900/5 text-slate-500']
      : ['Não conectado', 'bg-slate-900/5 text-slate-500']
  return <span className={`rounded-full px-1.5 py-px text-[10px] font-medium ${classe}`}>{texto}</span>
}

/**
 * Liga e desliga um plugin já conectado. Sem conexão, leva para a página Plugins, onde se conecta:
 * a chave nunca finge que ligou algo que ainda não funciona.
 */
export function ChavePlugin({ p, aoIrConectar }: { p: Plugin; aoIrConectar?: () => void }) {
  const definir = useDefinirPlugin()
  const ligado = p.ativo && p.conectado
  const nome = PLUGINS[p.tipo].nome
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={p.conectado ? `${ligado ? 'Desligar' : 'Ligar'} ${nome}` : `Conectar ${nome}`}
      title={p.conectado ? undefined : 'Conecte na página Plugins'}
      disabled={definir.isPending}
      onClick={() => {
        if (!p.conectado || !p.disponivel) {
          aoIrConectar?.()
          irPara('aparencia', 'plugins')
          return
        }
        definir.mutate({ tipo: p.tipo, ativo: !p.ativo }, { onError: (e) => toast.error(mensagemDeErro(e)) })
      }}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${ligado ? 'bg-brand-600' : 'bg-slate-300'}`}
    >
      <span aria-hidden className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow transition-transform ${ligado ? 'translate-x-4' : ''}`} />
    </button>
  )
}
