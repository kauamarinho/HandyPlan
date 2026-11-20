/**
 * Cópia dos dados do usuário. Guias, anotações, finanças e arquivos ficam no navegador (localStorage, uma chave
 * "handyplan-xxx:u12" por usuário); a cópia é um arquivo JSON para guardar, levar a outro aparelho ou restaurar.
 */
import { marcarParaEnviar } from './armazenamentoUsuario'

const PREFIXO = 'handyplan-'
const MAX_BYTES = 25 * 1024 * 1024

/**
 * Os stores que uma cópia pode trazer (os que guardam dados do usuário no navegador). O que não está aqui é ignorado ao
 * restaurar: uma cópia antiga ou mexida à mão não grava chaves que o app não conhece.
 */
export const STORES_DA_COPIA: ReadonlySet<string> = new Set(
  [
    'blocos', 'calendario', 'codigos', 'contatos', 'cores', 'diagramas', 'eventos', 'financas', 'fixas', 'graficos-widget',
    'guias', 'imagens', 'kanban', 'matriz', 'periodos-widget', 'tabelas', 'textos',
  ].map((n) => PREFIXO + n),
)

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
  const dados: Record<string, string> = {}
  for (const [nome, valor] of Object.entries(c.dados)) {
    if (!nome.startsWith(PREFIXO) || nome.includes(':') || typeof valor !== 'string') throw new Error('A cópia tem dados que o Handy não reconhece.')
    let guardado: unknown
    try {
      guardado = JSON.parse(valor)
    } catch {
      throw new Error('A cópia está corrompida.')
    }
    if (!STORES_DA_COPIA.has(nome)) continue
    // Cada store é gravado como { state, version }: sem isso o app não consegue ler de volta
    const estado = (guardado as { state?: unknown } | null)?.state
    if (typeof estado !== 'object' || estado === null) throw new Error('A cópia tem dados que o Handy não reconhece.')
    dados[nome] = valor
  }
  return { ...(c as Copia), dados }
}

/**
 * Substitui os dados do usuário pelos da cópia. Devolve quantos itens foram restaurados. Se o armazenamento do
 * navegador não comportar a cópia, tudo volta ao que era antes e o erro avisa (nada se perde pela metade).
 */
export function restaurarCopia(id: number, copia: Copia, storage: Storage = localStorage): number {
  const antigos = chavesDe(id, storage).map((k) => [k, storage.getItem(k)] as const)
  const novos = Object.entries(copia.dados).map(([nome, valor]) => [nome + sufixo(id), valor] as const)
  try {
    for (const [k] of antigos) storage.removeItem(k)
    for (const [k, v] of novos) storage.setItem(k, v)
  } catch {
    try {
      for (const [k] of novos) storage.removeItem(k)
      for (const [k, v] of antigos) if (v !== null) storage.setItem(k, v)
    } catch {
      // se nem a volta couber, não há mais o que fazer aqui
    }
    throw new Error('A cópia não coube no armazenamento do navegador. Seus dados continuam como estavam.')
  }
  const restaurados = Object.keys(copia.dados)
  marcarParaEnviar(
    id,
    restaurados,
    [...STORES_DA_COPIA].filter((nome) => !restaurados.includes(nome)),
  )
  return novos.length
}

/** Apaga os dados do usuário deste aparelho (para computador compartilhado). */
export function apagarDadosDoAparelho(id: number, storage: Storage = localStorage): number {
  const chaves = chavesDe(id, storage)
  for (const k of chaves) storage.removeItem(k)
  return chaves.length
}
