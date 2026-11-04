import { useState } from 'react'
import { toast } from 'sonner'
import { Widget, BotaoAdicionar, BotaoIcone } from '../components/Widget'
import { FormLocal } from '../components/FormLocal'
import { Carregando, Erro, Vazio } from '../components/ui/Estados'
import { useExcluirLocal, useLocais } from '../api/useLocais'
import { mensagemDeErro } from '../lib/erros'
import type { Local } from '../types'

export function LocaisWidget({ className = 'min-h-56' }: { className?: string }) {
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

  return (
    <Widget
      icone="📍"
      titulo="Locais"
      subtitulo="Origem e destino das tarefas"
      className={className}
      acao={
        <BotaoIcone rotulo="Novo local" onClick={() => setEmEdicao(null)}>
          +
        </BotaoIcone>
      }
      rodape={<BotaoAdicionar rotulo="Adicionar local" onClick={() => setEmEdicao(null)} />}
    >
      {isLoading && <Carregando />}
      {isError && <Erro onTentar={() => refetch()} />}
      {!isLoading && !isError && locais?.length === 0 && (
        <Vazio icone="📍" titulo="Nenhum local salvo" texto="Cadastre casa, trabalho e outros lugares." />
      )}
      <ul className="space-y-1">
        {locais?.map((l) => (
          <li key={l.id} className="flex items-start gap-2 rounded-lg px-1 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{l.apelido}</p>
              <p className="truncate text-xs text-slate-500">{l.endereco}</p>
              {l.latitude != null && l.longitude != null && (
                <p className="text-[10px] text-slate-500">
                  {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}
                </p>
              )}
            </div>
            <BotaoIcone rotulo={`Editar ${l.apelido}`} onClick={() => setEmEdicao(l)}>
              ✏️
            </BotaoIcone>
            <BotaoIcone rotulo={`Excluir ${l.apelido}`} onClick={() => aoExcluir(l)}>
              🗑️
            </BotaoIcone>
          </li>
        ))}
      </ul>

      <FormLocal aberto={emEdicao !== undefined} local={emEdicao ?? null} onFechar={() => setEmEdicao(undefined)} />
    </Widget>
  )
}
