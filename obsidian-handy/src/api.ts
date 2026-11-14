import { requestUrl } from 'obsidian'
import { comFuso, type NovaTarefa, type TarefaDoHandy } from './linhas'

export interface Configuracao {
  url: string
  token: string
}

/** A mensagem do corpo do erro, se ele for JSON: um proxy pode devolver HTML, e ler `.json` nesse caso lança. */
function mensagemDoErro(r: { json: unknown }): string | undefined {
  try {
    return (r.json as { mensagem?: string } | undefined)?.mensagem
  } catch {
    return undefined
  }
}

/** Cliente da API do Handy. Usa o requestUrl do Obsidian, que não esbarra em CORS. Só pede o que o token permite: tarefas. */
export class HandyApi {
  constructor(private readonly cfg: () => Configuracao) {}

  private async chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
    const { url, token } = this.cfg()
    if (!url.trim() || !token.trim()) throw new Error('Configure o endereço e o token do Handy nas opções do plugin.')
    const r = await requestUrl({
      url: url.replace(/\/+$/, '') + caminho,
      method: metodo,
      headers: { Authorization: `Bearer ${token.trim()}`, 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      throw: false,
    })
    if (r.status === 401) throw new Error('O Handy recusou o token. Gere outro em Plugins > Obsidian.')
    if (r.status === 429) throw new Error('Muitas tentativas seguidas. Espere um pouco.')
    if (r.status >= 400) {
      throw new Error(mensagemDoErro(r) ?? `O Handy respondeu com erro (${r.status}).`)
    }
    return r.json as T
  }

  hoje(): Promise<TarefaDoHandy[]> {
    return this.chamar('GET', '/api/tarefas/hoje')
  }

  criar(t: NovaTarefa): Promise<TarefaDoHandy> {
    return this.chamar('POST', '/api/tarefas', { titulo: t.titulo, inicio: comFuso(t.inicio), duracaoMin: t.duracaoMin })
  }

  concluir(id: number): Promise<TarefaDoHandy> {
    return this.chamar('PATCH', `/api/tarefas/${id}/status`, { status: 'CONCLUIDA' })
  }
}
