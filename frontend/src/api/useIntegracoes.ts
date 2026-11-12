import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export type TipoPlugin = 'google' | 'telegram' | 'email'

export interface Plugin {
  tipo: TipoPlugin
  /** O servidor tem as credenciais; senão, `falta` diz quais variáveis configurar */
  disponivel: boolean
  ativo: boolean
  /** Pronto para receber: e-mail com destino, Telegram vinculado, conta Google conectada */
  conectado: boolean
  destino: string | null
  falta: string | null
}

const CHAVE = ['integracoes']

/** Situação dos plugins. Com o menu aberto e um plugin esperando conexão, confere de novo a cada 3 s. */
export const usePlugins = (aguardando = false) =>
  useQuery({
    queryKey: CHAVE,
    queryFn: async () => (await api.get<Plugin[]>('/api/integracoes')).data,
    refetchInterval: aguardando ? 3000 : false,
  })

function useAtualizar() {
  const qc = useQueryClient()
  return (p: Plugin) => qc.setQueryData<Plugin[]>(CHAVE, (lista) => lista?.map((x) => (x.tipo === p.tipo ? p : x)))
}

export function useDefinirPlugin() {
  const atualizar = useAtualizar()
  return useMutation({
    mutationFn: async ({ tipo, ativo, destino }: { tipo: TipoPlugin; ativo: boolean; destino?: string }) =>
      (await api.put<Plugin>(`/api/integracoes/${tipo}`, { ativo, destino })).data,
    onSuccess: atualizar,
  })
}

export function useDesconectarPlugin() {
  const atualizar = useAtualizar()
  return useMutation({
    mutationFn: async (tipo: TipoPlugin) => (await api.delete<Plugin>(`/api/integracoes/${tipo}/conexao`)).data,
    onSuccess: atualizar,
  })
}

export const useTestarPlugin = () =>
  useMutation({ mutationFn: async (tipo: TipoPlugin) => api.post(`/api/integracoes/${tipo}/teste`, null, { timeout: 30000 }) })

/** Link do bot com o código de vínculo: abrir no Telegram e tocar em "Começar". */
export const useVincularTelegram = () =>
  useMutation({ mutationFn: async () => (await api.post<{ link: string }>('/api/integracoes/telegram/vinculo')).data.link })

/** URL de consentimento do Google: o navegador vai para lá e volta para o app. */
export const useConectarGoogle = () =>
  useMutation({ mutationFn: async () => (await api.post<{ url: string }>('/api/integracoes/google/conexao')).data.url })
