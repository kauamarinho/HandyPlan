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
import { mensagemDeErro } from '../../lib/erros'
import { ChavePlugin, ORDEM_PLUGINS, PLUGINS, SituacaoPlugin } from '../plugins/comum'
import { CARTAO, Pagina, Secao } from './Base'

/** Página Plugins: onde se conecta e configura Google Agenda, Telegram e e-mail. O ícone do cabeçalho só liga e desliga. */
export function PaginaPlugins() {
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
    <Pagina
      titulo="Plugins"
      resumo="Leve o Handy para onde você já está: as tarefas no Google Agenda, a agenda pelo Telegram e o resumo do dia por e-mail. Conecte aqui; depois, liga e desliga também pelo ícone ao lado do seu perfil."
      numeros={[
        { valor: plugins.filter((p) => p.conectado).length, rotulo: 'conectados' },
        { valor: plugins.filter((p) => p.conectado && p.ativo).length, rotulo: 'ligados' },
        { valor: '7h', rotulo: 'resumo do dia' },
      ]}
      secoes={ORDEM_PLUGINS.map((t) => ({ id: t, rotulo: PLUGINS[t].nome }))}
    >
      {isLoading && <p className="pt-10 text-slate-500">Carregando os plugins…</p>}
      {isError && <p className="pt-10 text-red-600">Não foi possível carregar os plugins. Recarregue a página.</p>}
      {ORDEM_PLUGINS.map((tipo) => {
        const p = plugins.find((x) => x.tipo === tipo)
        return p ? <SecaoPlugin key={tipo} p={p} aoAguardarTelegram={() => setAguardandoTelegram(true)} /> : null
      })}
    </Pagina>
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
  const [destino, setDestino] = useState(p.destino ?? '')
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
    <div className="flex flex-col justify-center gap-3 rounded-2xl bg-slate-900/[0.03] p-5">
      {p.tipo === 'email' && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            definir.mutate({ tipo: 'email', ativo: destino.trim() !== '', destino: destino.trim() }, { onSuccess: () => toast.success('E-mail salvo'), onError: erro })
          }}
        >
          <label htmlFor="plugin-email" className="block text-sm font-medium text-slate-700">
            E-mail que recebe o resumo
          </label>
          <div className="flex gap-2">
            <input id="plugin-email" type="email" value={destino} placeholder="voce@exemplo.com" onChange={(e) => setDestino(e.target.value)} className="input h-10 min-w-0 flex-1" />
            <button type="submit" disabled={definir.isPending} className="btn-secondary h-10 bg-transparent">
              Salvar
            </button>
          </div>
        </form>
      )}

      {p.tipo === 'telegram' && !p.conectado && (
        <button
          type="button"
          disabled={vincular.isPending}
          onClick={() =>
            vincular.mutate(undefined, {
              onSuccess: (link) => {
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
          onClick={() => google.mutate(undefined, { onSuccess: (url) => window.location.assign(url), onError: erro })}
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
