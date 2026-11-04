import { useState } from 'react'
import { toast } from 'sonner'
import { useExcluirLocal, useLocais } from '../api/useLocais'
import { FormLocal } from '../components/FormLocal'
import { CabecalhoPagina, Carregando, Erro, Vazio } from '../components/ui/Estados'
import { mensagemDeErro } from '../lib/erros'
import type { Local } from '../types'

export default function Locais() {
  const { data: locais, isLoading, isError, refetch } = useLocais()
  const excluir = useExcluirLocal()
  // undefined = fechado, null = novo
  const [emEdicao, setEmEdicao] = useState<Local | null | undefined>(undefined)

  function aoExcluir(l: Local) {
    if (!window.confirm(`Excluir o local "${l.apelido}"?`)) return
    excluir.mutate(l.id, {
      onSuccess: () => toast.success('Local excluído'),
      onError: (e) => toast.error(mensagemDeErro(e, 'Não foi possível excluir o local')),
    })
  }

  const novo = (
    <button className="btn-primary" onClick={() => setEmEdicao(null)}>
      + Novo local
    </button>
  )

  return (
    <>
      <CabecalhoPagina titulo="Locais" subtitulo="Endereços usados como origem e destino" acao={novo} />

      {isLoading && <Carregando texto="Carregando locais…" />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && locais?.length === 0 && (
        <Vazio
          icone="📍"
          titulo="Nenhum local salvo"
          texto="Cadastre casa, trabalho e outros lugares para usar nas suas tarefas."
          acao={novo}
        />
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {locais?.map((l) => (
          <li key={l.id} className="card flex items-start gap-3 p-4">
            <span className="text-2xl" aria-hidden>
              📍
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{l.apelido}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{l.endereco}</p>
              <p className="mt-1 text-xs text-slate-500">
                {l.latitude?.toFixed(5)}, {l.longitude?.toFixed(5)}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button className="btn-ghost" onClick={() => setEmEdicao(l)} aria-label={`Editar ${l.apelido}`}>
                ✏️
              </button>
              <button className="btn-ghost" onClick={() => aoExcluir(l)} aria-label={`Excluir ${l.apelido}`}>
                🗑️
              </button>
            </div>
          </li>
        ))}
      </ul>

      <FormLocal
        aberto={emEdicao !== undefined}
        local={emEdicao ?? null}
        onFechar={() => setEmEdicao(undefined)}
      />
    </>
  )
}
