/**
 * Cópia dos dados do usuário. Guias, anotações, finanças e arquivos ficam só no navegador (localStorage, uma chave
 * "handyplan-xxx:u12" por usuário); a cópia é um arquivo JSON para guardar, levar a outro aparelho ou restaurar.
 */
const PREFIXO = 'handyplan-'
const MAX_BYTES = 25 * 1024 * 1024

export interface Copia {
  app: 'handyplan'
  versao: 1
  criadoEm: string
  /** nome do store (sem o sufixo do usuário) -> valor gravado */
  dados: Record<string, string>
}

const sufixo = (id: number) => `:u${id}`

/** As chaves do localStorage que pertencem a este usuário. */
function chavesDe(id: number, storage: Storage): string[] {
  const chaves: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k?.startsWith(PREFIXO) && k.endsWith(sufixo(id))) chaves.push(k)
  }
  return chaves
}

export function criarCopia(id: number, storage: Storage = localStorage): Copia {
  const dados: Record<string, string> = {}
  for (const k of chavesDe(id, storage)) {
    const v = storage.getItem(k)
    if (v !== null) dados[k.slice(0, -sufixo(id).length)] = v
  }
  return { app: 'handyplan', versao: 1, criadoEm: new Date().toISOString(), dados }
}

/** Confere o arquivo antes de tocar em qualquer dado. Lança um Error com mensagem para a pessoa. */
export function lerCopia(texto: string): Copia {
  if (texto.length > MAX_BYTES) throw new Error('O arquivo é grande demais para ser uma cópia do Handy.')
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    throw new Error('Esse arquivo não é uma cópia do Handy.')
  }
  const c = bruto as Partial<Copia> | null
  if (c?.app !== 'handyplan' || c.versao !== 1 || typeof c.dados !== 'object' || c.dados === null) {
    throw new Error('Esse arquivo não é uma cópia do Handy.')
  }
  for (const [nome, valor] of Object.entries(c.dados)) {
    // Só stores do próprio app, e cada valor precisa ser um JSON válido (é como o app os grava)
    if (!nome.startsWith(PREFIXO) || nome.includes(':') || typeof valor !== 'string') throw new Error('A cópia tem dados que o Handy não reconhece.')
    try {
      JSON.parse(valor)
    } catch {
      throw new Error('A cópia está corrompida.')
    }
  }
  return c as Copia
}

/** Substitui os dados do usuário pelos da cópia. Devolve quantos itens foram restaurados. */
export function restaurarCopia(id: number, copia: Copia, storage: Storage = localStorage): number {
  for (const k of chavesDe(id, storage)) storage.removeItem(k)
  const itens = Object.entries(copia.dados)
  for (const [nome, valor] of itens) storage.setItem(nome + sufixo(id), valor)
  return itens.length
}

/** Apaga os dados do usuário deste aparelho (para computador compartilhado). */
export function apagarDadosDoAparelho(id: number, storage: Storage = localStorage): number {
  const chaves = chavesDe(id, storage)
  for (const k of chaves) storage.removeItem(k)
  return chaves.length
}
