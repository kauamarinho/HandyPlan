import { toast } from 'sonner'
import { Modal } from './ui/Modal'
import { useExcluirTarefa } from '../api/useTarefas'
import { useCoresStore } from '../lib/cores'
import { descreverRecorrencia } from '../lib/datas'
import { mensagemDeErro } from '../lib/erros'
import { useUiStore } from '../stores/uiStore'

/** Aviso antes de remover uma tarefa. Em recorrentes, deixa claro que todas as ocorrências somem. */
export function ConfirmarExclusaoTarefa() {
  const tarefa = useUiStore((s) => s.tarefaExcluindo)
  const fechar = useUiStore((s) => s.fecharExclusaoTarefa)
  const excluir = useExcluirTarefa()

  function confirmar() {
    if (!tarefa) return
    excluir.mutate(tarefa.id, {
      onSuccess: () => {
        useCoresStore.getState().definir(tarefa.id, null)
        toast.success(`Tarefa “${tarefa.titulo}” removida`)
        fechar()
      },
      onError: (e) => toast.error(mensagemDeErro(e)),
    })
  }

  return (
    <Modal aberto={tarefa !== null} titulo="Remover tarefa" onFechar={fechar}>
      <div className="space-y-4">
        <p className="text-sm">
          Remover <strong>“{tarefa?.titulo}”</strong>?
          {tarefa?.recorrencia && (
            <> Ela se repete ({descreverRecorrencia(tarefa.recorrencia)}) e <strong>todas as ocorrências</strong> serão removidas.</>
          )}{' '}
          Isso não pode ser desfeito.
        </p>
        <div className="flex justify-end gap-2">
          <button className="btn-secondary" onClick={fechar}>
            Cancelar
          </button>
          <button className="btn-danger" disabled={excluir.isPending} onClick={confirmar}>
            {excluir.isPending ? 'Removendo…' : 'Remover'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
