import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  type Plugin,
  useConectarGoogle,
  useDefinirPlugin,
  useDesconectarPlugin,
  usePlugins,
  useTestarPlugin,
  useVincularTelegram,
} from '../../api/useIntegracoes'
import { useSessao } from '../../api/useAuth'
import { mensagemDeErro } from '../../lib/erros'
import { ChavePlugin, ORDEM_PLUGINS, PLUGINS, SituacaoPlugin } from '../plugins/comum'
import { CARTAO, Secao } from './Base'
import { SecaoObsidian } from './SecaoObsidian'

/**
 * Os plugins (Google Agenda, Telegram, e-mail e o token do Obsidian): são seções da página Geral. O ícone de plugins
 * do cabeçalho saiu; ligar, desligar, conectar e configurar é aqui.
 */
export function SecoesPlugins() {
  // Enquanto o Telegram espera o "Começar" no bot, a página confere a cada 3 s
  const [aguardandoTelegram, setAguardandoTelegram] = useState(false)
  const { data, isLoading, isError } = usePlugins(aguardandoTelegram)
  const plugins = data ?? []

  useEffect(() => {
    if (aguardandoTelegram && plugins.find((p) => p.tipo === 'telegram')?.conectado) {
      setAguardandoTelegram(false)
      toast.success('Telegram conectado')
    }
  }, [aguardandoTelegram, plugins])

  return (
    <>
      <Secao
        id="plugins"
        titulo="Plugins"
        resumo={`Leve o Handy para onde você já está: as tarefas no Google Agenda, a agenda pelo Telegram e o resumo do dia por e-mail. ${plugins.filter((p) => p.conectado).length} conectados, ${plugins.filter((p) => p.conectado && p.ativo).length} ligados.`}
      >
        {isLoading && <p className="text-slate-500">Carregando os plugins…</p>}
        {isError && <p className="text-red-600">Não foi possível carregar os plugins. Recarregue a página.</p>}
      </Secao>
      {ORDEM_PLUGINS.map((tipo) => {
        const p = plugins.find((x) => x.tipo === tipo)
        return p ? <SecaoPlugin key={tipo} p={p} aoAguardarTelegram={() => setAguardandoTelegram(true)} /> : null
      })}
      <SecaoObsidian />
    </>
  )
}

function SecaoPlugin({ p, aoAguardarTelegram }: { p: Plugin; aoAguardarTelegram: () => void }) {
  const info = PLUGINS[p.tipo]
  return (
    <Secao id={p.tipo} titulo={info.nome} resumo={info.texto}>
      <div className={`${CARTAO} grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
        <div>
          <div className="flex items-center gap-3">
            {info.icone('size-11')}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">{info.nome}</p>
              <SituacaoPlugin p={p} />
            </div>
            <ChavePlugin p={p} />
          </div>
          <ol className="mt-5 space-y-3">
            {info.passos.map((passo, i) => (
              <li key={passo} className="flex gap-3 text-sm leading-6 text-slate-600">
                <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-600/10 text-xs font-semibold tabular-nums text-brand-700">
                  {i + 1}
                </span>
                {passo}
              </li>
            ))}
          </ol>
        </div>
        <Acoes p={p} aoAguardarTelegram={aoAguardarTelegram} />
      </div>
    </Secao>
  )
}

/** O que dá para fazer agora: conectar, informar o e-mail, testar ou desconectar. */
function Acoes({ p, aoAguardarTelegram }: { p: Plugin; aoAguardarTelegram: () => void }) {
  const info = PLUGINS[p.tipo]
  const definir = useDefinirPlugin()
  const desconectar = useDesconectarPlugin()
  const testar = useTestarPlugin()
  const vincular = useVincularTelegram()
  const google = useConectarGoogle()
  const { data: sessao } = useSessao()
  const erro = (e: unknown) => toast.error(mensagemDeErro(e))

  if (!p.disponivel) {
    return (
      <div className="rounded-2xl bg-amber-500/10 p-5 text-sm leading-6 text-slate-700">
        <p className="font-semibold text-slate-900">Falta configurar no servidor</p>
        <p className="mt-1">
          Quem cuida do servidor do Handy precisa preencher estas variáveis no <code className="rounded bg-slate-900/5 px-1">.env</code> e reiniciar:
        </p>
        <p className="mt-2 break-words font-mono text-[13px] text-slate-900">{p.falta}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col justify-center gap-3 self-center rounded-2xl bg-slate-900/[0.03] p-5">
      {p.tipo === 'email' && !p.conectado && (
        <div className="space-y-2">
          <p className="text-sm text-slate-700">
            {sessao?.visitante
              ? 'Crie uma conta para receber o resumo por e-mail.'
              : `O resumo do dia chega no e-mail da sua conta: ${sessao?.email ?? ''}.`}
          </p>
          {!sessao?.visitante && (
            <button
              type="button"
              disabled={definir.isPending}
              onClick={() => definir.mutate({ tipo: 'email', ativo: true }, { onSuccess: () => toast.success('E-mail ativado'), onError: erro })}
              className="btn-primary h-11"
            >
              Ativar o e-mail
            </button>
          )}
        </div>
      )}

      {p.tipo === 'telegram' && !p.conectado && (
        <button
          type="button"
          disabled={vincular.isPending}
          onClick={() =>
            vincular.mutate(undefined, {
              onSuccess: (link) => {
                if (!link.startsWith('https://t.me/')) return erro(new Error('Link inesperado do servidor'))
                window.open(link, '_blank', 'noopener')
                aoAguardarTelegram()
                toast.message('Abra o bot no Telegram e toque em “Começar”', { description: 'A conexão aparece aqui sozinha.' })
              },
              onError: erro,
            })
          }
          className="btn-primary h-11"
        >
          Conectar no Telegram
        </button>
      )}

      {p.tipo === 'google' && !p.conectado && (
        <button
          type="button"
          disabled={google.isPending}
          onClick={() => google.mutate(undefined, { onSuccess: (url) => (url.startsWith('https://accounts.google.com/') ? window.location.assign(url) : erro(new Error('Link inesperado do servidor'))), onError: erro })}
          className="btn-primary h-11"
        >
          Conectar com o Google
        </button>
      )}

      {p.conectado ? (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">
            {p.tipo === 'email' ? `Enviando para ${p.destino}.` : p.tipo === 'telegram' ? 'Conversa com o bot conectada.' : 'Conta Google conectada.'}
            {!p.ativo && ' Está desligado: ligue na chave ao lado.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={testar.isPending} onClick={() => testar.mutate(p.tipo, { onSuccess: () => toast.success('Enviado'), onError: erro })} className="btn-secondary h-10 bg-transparent">
              {testar.isPending ? 'Enviando…' : info.teste}
            </button>
            {p.tipo !== 'email' && (
              <button
                type="button"
                disabled={desconectar.isPending}
                onClick={() => desconectar.mutate(p.tipo, { onSuccess: () => toast.success(`${info.nome} desconectado`), onError: erro })}
                className="h-10 rounded-xl px-3 text-sm font-medium text-slate-500 hover:bg-red-500/10 hover:text-red-600"
              >
                Desconectar
              </button>
            )}
          </div>
        </div>
      ) : (
        p.tipo !== 'email' && <p className="text-sm text-slate-500">Ainda não conectado.</p>
      )}
    </div>
  )
}
