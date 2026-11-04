import { toast } from 'sonner'
import { useAlterarStatus } from './useTarefas'
import { mensagemDeErro } from '../lib/erros'
import type { Tarefa } from '../types'

/** Conclui/reabre uma tarefa com toast de sucesso/erro. */
export function useAlternarConclusao() {
  const alterar = useAlterarStatus()
  return {
    pendente: alterar.isPending,
    alternar: (t: Tarefa) => {
      const novo = t.status === 'CONCLUIDA' ? 'PENDENTE' : 'CONCLUIDA'
      alterar.mutate(
        { id: t.id, status: novo },
        {
          onSuccess: () => toast.success(novo === 'CONCLUIDA' ? 'Tarefa concluída 🎉' : 'Tarefa reaberta'),
          onError: (e) => toast.error(mensagemDeErro(e)),
        },
      )
    },
  }
}
