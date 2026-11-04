import { isAxiosError } from 'axios'
import type { ApiError } from '../types'

export function mensagemDeErro(err: unknown, padrao = 'Algo deu errado. Tente novamente.'): string {
  if (isAxiosError(err)) {
    if (err.code === 'ECONNABORTED') return 'O servidor demorou demais para responder.'
    if (!err.response) return 'Não foi possível conectar ao servidor.'
    const data = err.response.data as Partial<ApiError> | undefined
    if (data?.mensagem) {
      // Erros de validação: "Dados inválidos (titulo: não deve estar em branco)"
      const detalhes = Object.entries(data.campos ?? {})
        .map(([campo, msg]) => `${campo}: ${msg}`)
        .join('; ')
      return detalhes ? `${data.mensagem} (${detalhes})` : data.mensagem
    }
  }
  return padrao
}

/** Erros de validação por campo vindos da API ({campos: {titulo: "..."}}). */
export function camposDeErro(err: unknown): Record<string, string> {
  if (isAxiosError(err)) {
    const data = err.response?.data as Partial<ApiError> | undefined
    return data?.campos ?? {}
  }
  return {}
}
