import { Check, Copy, KeyRound, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useSessao } from '../../api/useAuth'
import { useCriarToken, useRevogarToken, useTokens } from '../../api/useTokens'
import { mensagemDeErro } from '../../lib/erros'
import { CARTAO, Secao } from './Base'

const quando = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })

/**
 * Tokens de acesso para o plugin do Obsidian (pasta obsidian-handy/ do projeto). O token vale só para as tarefas,
 * aparece uma vez e pode ser revogado aqui.
 */
export function SecaoObsidian() {
  const { data: sessao } = useSessao()
  const { data: tokens = [] } = useTokens()
  const criar = useCriarToken()
  const revogar = useRevogarToken()
  const [nome, setNome] = useState('Obsidian')
  const [novo, setNovo] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const erro = (e: unknown) => toast.error(mensagemDeErro(e))

  return (
    <Secao id="obsidian" titulo="Obsidian" resumo="Veja as tarefas de hoje dentro das suas notas e crie tarefas escrevendo uma linha. O plugin fala com o Handy por um token só seu, que vale apenas para as tarefas.">
      <div className={`${CARTAO} space-y-5 p-6`}>
        {sessao?.visitante ? (
          <p className="text-sm text-slate-600">Crie uma conta para gerar um token de acesso.</p>
        ) : (
          <>
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                criar.mutate(nome.trim(), { onSuccess: (t) => (setNovo(t.token), setCopiado(false)), onError: erro })
              }}
            >
              <label className="sr-only" htmlFor="token-nome">
                Nome do token
              </label>
              <input id="token-nome" value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} placeholder="Nome (ex.: Obsidian do notebook)" className="input h-10 min-w-0 flex-1" />
              <button type="submit" disabled={criar.isPending || !nome.trim()} className="btn-primary h-10">
                <KeyRound aria-hidden className="size-4" /> Gerar token
              </button>
            </form>

            {novo && (
              <div className="space-y-2 rounded-2xl bg-amber-500/10 p-4">
                <p className="text-sm font-semibold text-slate-900">Copie agora: este token não aparece de novo.</p>
                <div className="flex gap-2">
                  <code className="min-w-0 flex-1 break-all rounded-lg bg-slate-900/5 px-3 py-2 font-mono text-xs text-slate-900">{novo}</code>
                  <button
                    type="button"
                    aria-label="Copiar o token"
                    onClick={() => navigator.clipboard.writeText(novo).then(() => setCopiado(true), () => toast.error('Não consegui copiar. Selecione e copie à mão.'))}
                    className="btn-secondary h-auto shrink-0 bg-transparent px-3"
                  >
                    {copiado ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
                  </button>
                </div>
                <button type="button" onClick={() => setNovo(null)} className="text-xs font-medium text-slate-600 underline-offset-2 hover:underline">
                  Já copiei
                </button>
              </div>
            )}

            {tokens.length > 0 && (
              <ul className="divide-y divide-slate-200 text-sm">
                {tokens.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-900">{t.nome}</span>
                      <span className="block text-xs text-slate-500">
                        {t.prefixo}… · criado em {quando(t.criadoEm)} · {t.ultimoUso ? `usado em ${quando(t.ultimoUso)}` : 'ainda não usado'}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Revogar o token ${t.nome}`}
                      title="Revogar"
                      disabled={revogar.isPending}
                      onClick={() => revogar.mutate(t.id, { onSuccess: () => toast.success('Token revogado'), onError: erro })}
                      className="flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-500/10 hover:text-red-600"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className="text-xs leading-5 text-slate-500">
          O plugin está na pasta <code className="rounded bg-slate-900/5 px-1">obsidian-handy/</code> do projeto, com o passo a passo de instalação no README.
        </p>
      </div>
    </Secao>
  )
}
