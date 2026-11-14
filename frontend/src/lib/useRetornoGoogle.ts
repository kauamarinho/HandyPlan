import { useEffect } from 'react'
import { toast } from 'sonner'

/**
 * Volta do login no Google: o backend redireciona com ?google=conectado|erro. Fica no layout porque ele está sempre
 * na tela, qualquer que seja a página para onde o navegador volta.
 */
export function useRetornoGoogle() {
  useEffect(() => {
    const url = new URL(window.location.href)
    const google = url.searchParams.get('google')
    if (!google) return
    if (google === 'conectado') toast.success('Google Agenda conectado: as tarefas novas vão para lá em azul')
    else toast.error('Não foi possível conectar o Google Agenda')
    url.searchParams.delete('google')
    window.history.replaceState(null, '', url.toString())
  }, [])
}
