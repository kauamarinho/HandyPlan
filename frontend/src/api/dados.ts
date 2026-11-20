import { isAxiosError } from 'axios'
import { api } from './client'

export const LIMITE_DO_VALOR = 5_000_000

export type FalhaDeEnvio = 'definitiva' | 'sessao' | 'temporaria'

export async function buscarDados(): Promise<Record<string, string>> {
  const { data } = await api.get<Record<string, string>>('/api/dados')
  return data
}

export async function enviarDado(chave: string, valor: string): Promise<void> {
  await api.put(`/api/dados/${chave}`, { valor })
}

export async function apagarDado(chave: string): Promise<void> {
  await api.delete(`/api/dados/${chave}`)
}

export function classificarFalha(erro: unknown): FalhaDeEnvio {
  if (!isAxiosError(erro) || !erro.response) return 'temporaria'
  const status = erro.response.status
  if (status === 401 || status === 403) return 'sessao'
  if (status === 408 || status === 409 || status === 429 || status >= 500) return 'temporaria'
  return status >= 400 ? 'definitiva' : 'temporaria'
}

export function esperaSugerida(erro: unknown): number {
  if (!isAxiosError(erro)) return 0
  const segundos = Number(erro.response?.headers?.['retry-after'])
  return Number.isFinite(segundos) && segundos > 0 ? segundos * 1000 : 0
}
