import { toast } from 'sonner'
import { apagarDado, buscarDados, classificarFalha, enviarDado, esperaSugerida, LIMITE_DO_VALOR } from '../api/dados'
import { createJSONStorage, type StateStorage } from 'zustand/middleware'
import { DEVICE_ONLY_KEYS, mergeStoredValues } from './deviceOnlyData'

/**
 * Guias, anotações, eventos e cores ficam no navegador (localStorage), mas separados por usuário:
 * a chave vira "handyplan-notas:u12". Sem usuário logado nada é lido nem gravado.
 * Os stores nascem com skipHydration e só carregam depois do login, em usarDadosDoUsuario().
 * As finanças (DEVICE_ONLY_KEYS) nunca sobem ao servidor; uma cópia antiga na conta é trazida para o aparelho e apagada de lá.
 */
let usuario: number | null = null
let geracao = 0

const chave = (nome: string) => `${nome}:u${usuario}`

let avisou = false
function avisarQueNaoSalvou() {
  if (avisou) return
  avisou = true
  toast.error('Não consegui salvar no navegador', {
    description: 'O armazenamento está cheio ou bloqueado: o que você mudar agora se perde ao recarregar. Apague arquivos ou imagens grandes.',
    duration: 12000,
  })
}

function lerLocal(nome: string): string | null {
  try {
    return localStorage.getItem(chave(nome))
  } catch {
    return null
  }
}

function gravarLocal(nome: string, valor: string) {
  try {
    localStorage.setItem(chave(nome), valor)
  } catch {
    avisarQueNaoSalvou()
  }
}

type Marca = 'enviar' | 'apagar' | 'local'

const ATRASO_DO_ENVIO = 800
const ESPERA_MAXIMA = 30000

let servidor: Record<string, string> | null = null
let marcas: Record<string, Marca> = {}
const valores = new Map<string, string>()
const temporizadores = new Map<string, ReturnType<typeof setTimeout>>()
const tentativas = new Map<string, number>()
let temporizadorDaCarga: ReturnType<typeof setTimeout> | undefined
let tentativasDaCarga = 0

const chaveDasMarcas = (id: number | null = usuario) => `pendentes-handyplan:u${id}`

function lerMarcas(id: number | null = usuario): Record<string, Marca> {
  try {
    const bruto = JSON.parse(localStorage.getItem(chaveDasMarcas(id)) ?? '{}') as Record<string, Marca>
    return Object.fromEntries(Object.entries(bruto).filter(([, m]) => m === 'enviar' || m === 'apagar' || m === 'local'))
  } catch {
    return {}
  }
}

function gravarMarcas(id: number | null, doUsuario: Record<string, Marca>) {
  try {
    if (Object.keys(doUsuario).length === 0) localStorage.removeItem(chaveDasMarcas(id))
    else localStorage.setItem(chaveDasMarcas(id), JSON.stringify(doUsuario))
  } catch {
    avisarQueNaoSalvou()
  }
}

const salvarMarcas = () => gravarMarcas(usuario, marcas)

function marcar(nome: string, marca: Marca | null) {
  if (marca === null) delete marcas[nome]
  else marcas[nome] = marca
  salvarMarcas()
}

function cancelarTemporizador(nome: string) {
  const t = temporizadores.get(nome)
  if (t !== undefined) clearTimeout(t)
  temporizadores.delete(nome)
}

let suspenso = false

function agendar(nome: string, atraso = ATRASO_DO_ENVIO) {
  cancelarTemporizador(nome)
  if (suspenso || servidor === null) return
  temporizadores.set(nome, setTimeout(() => void enviar(nome), atraso))
}

export function suspenderEnvios() {
  suspenso = true
  for (const t of temporizadores.values()) clearTimeout(t)
  temporizadores.clear()
  tentativas.clear()
}

export function retomarEnvios() {
  suspenso = false
  enviarPendentesAgora()
}

async function enviar(nome: string) {
  cancelarTemporizador(nome)
  const marca = marcas[nome]
  // Trava final: dado exclusivo do aparelho não sai daqui, mesmo com uma pendência antiga
  if (DEVICE_ONLY_KEYS.has(nome)) return
  if (suspenso || usuario === null || servidor === null || (marca !== 'enviar' && marca !== 'apagar')) return
  const minha = geracao
  const valor = marca === 'enviar' ? (valores.get(nome) ?? lerLocal(nome)) : null
  if (marca === 'enviar' && valor === null) {
    marcar(nome, null)
    return
  }
  try {
    if (valor === null) await apagarDado(nome)
    else await enviarDado(nome, valor)
  } catch (erro) {
    if (minha !== geracao) return
    const falha = classificarFalha(erro)
    if (falha === 'definitiva') {
      console.error(`Não consegui salvar "${nome}" no servidor`, erro)
      marcar(nome, 'local')
    } else if (falha === 'temporaria') {
      const n = tentativas.get(nome) ?? 0
      tentativas.set(nome, n + 1)
      agendar(nome, Math.max(esperaSugerida(erro), Math.min(ESPERA_MAXIMA, 2000 * 2 ** n)))
    }
    return
  }
  if (minha !== geracao || marcas[nome] !== marca) return
  tentativas.delete(nome)
  if (valor === null) {
    if (servidor) delete servidor[nome]
    marcar(nome, null)
    return
  }
  if (valores.get(nome) !== undefined && valores.get(nome) !== valor) return
  if (servidor) servidor[nome] = valor
  valores.delete(nome)
  marcar(nome, null)
}

function agendarCarga() {
  if (temporizadorDaCarga !== undefined) return
  const espera = Math.min(ESPERA_MAXIMA, 2000 * 2 ** tentativasDaCarga)
  tentativasDaCarga++
  temporizadorDaCarga = setTimeout(() => {
    temporizadorDaCarga = undefined
    void recarregarServidor()
  }, espera)
}

function cancelarCarga() {
  clearTimeout(temporizadorDaCarga)
  temporizadorDaCarga = undefined
  tentativasDaCarga = 0
}

async function recarregarServidor() {
  if (usuario === null || servidor !== null) return
  const minha = geracao
  let remoto: Record<string, string>
  try {
    remoto = await buscarDados()
  } catch {
    if (minha === geracao && servidor === null) agendarCarga()
    return
  }
  if (minha !== geracao || servidor !== null) return
  servidor = remoto
  cancelarCarga()
  for (const nome of Object.keys(marcas)) if (marcas[nome] !== 'local') agendar(nome)
  for (const s of stores) {
    const nome = s.persist.getOptions().name
    if (!nome) continue
    const adotou = adotarAntigos && adotarDadosAntigos(nome)
    const trazerDaConta = DEVICE_ONLY_KEYS.has(nome) && remoto[nome] !== undefined
    if (adotou || trazerDaConta || (marcas[nome] === undefined && remoto[nome] !== undefined && remoto[nome] !== lerLocal(nome))) {
      await s.persist.rehydrate()
    }
  }
}

function enviarPendentesAgora() {
  if (usuario === null) return
  for (const nome of Object.keys(marcas)) if (marcas[nome] !== 'local') void enviar(nome)
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void recarregarServidor()
    enviarPendentesAgora()
  })
  window.addEventListener('pagehide', enviarPendentesAgora)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') enviarPendentesAgora()
  })
}

function limparEnvios() {
  for (const t of temporizadores.values()) clearTimeout(t)
  temporizadores.clear()
  tentativas.clear()
  cancelarCarga()
  valores.clear()
  marcas = {}
  servidor = null
}

function enviarOuGuardarLocal(nome: string, valor: string) {
  if (valor.length > LIMITE_DO_VALOR) {
    valores.delete(nome)
    cancelarTemporizador(nome)
    marcar(nome, 'local')
    return
  }
  valores.set(nome, valor)
  if (marcas[nome] !== 'enviar') marcar(nome, 'enviar')
  agendar(nome)
}

async function deleteAccountCopy(nome: string) {
  if (suspenso) return
  const minha = geracao
  try {
    await apagarDado(nome)
  } catch {
    // A cópia continua na conta; a próxima abertura junta os dados e tenta apagar de novo
    return
  }
  if (minha !== geracao) return
  if (servidor) delete servidor[nome]
  marcar(nome, null)
}

/**
 * Lê um dado exclusivo do aparelho. Se a conta ainda tiver uma cópia, traz para o aparelho (juntando quando o aparelho
 * tem alterações próprias) e só apaga a da conta depois de ler de volta o que gravou.
 */
function readDeviceOnly(nome: string): string | null {
  const marca = marcas[nome]
  const guardado = lerLocal(nome)
  const daConta = servidor?.[nome]
  if (daConta === undefined) {
    // Sem resposta do servidor ainda não dá para saber se há cópia: a marca fica
    if (servidor !== null && marca !== undefined) marcar(nome, null)
    return marca === 'apagar' ? null : guardado
  }
  if (marca === 'apagar') {
    void deleteAccountCopy(nome)
    return null
  }
  const valor = guardado === null || marca === undefined ? daConta : mergeStoredValues(guardado, daConta)
  if (valor === null) return guardado
  gravarLocal(nome, valor)
  if (lerLocal(nome) !== valor) return valor
  // Até a cópia da conta sair, o aparelho tem prioridade: se a exclusão falhar, nada do que foi juntado se perde
  marcar(nome, 'local')
  void deleteAccountCopy(nome)
  return valor
}

const local: StateStorage = {
  getItem: (nome) => {
    if (usuario === null) return null
    if (DEVICE_ONLY_KEYS.has(nome)) return readDeviceOnly(nome)
    const marca = marcas[nome]
    if (marca === 'apagar') return null
    const guardado = lerLocal(nome)
    if (marca === 'enviar' || marca === 'local') return guardado
    const doServidor = servidor?.[nome]
    if (doServidor !== undefined) {
      if (doServidor !== guardado) gravarLocal(nome, doServidor)
      return doServidor
    }
    if (guardado !== null && servidor !== null) enviarOuGuardarLocal(nome, guardado)
    return guardado
  },
  setItem: (nome, valor) => {
    if (usuario === null) return
    gravarLocal(nome, valor)
    if (DEVICE_ONLY_KEYS.has(nome)) {
      // Enquanto a conta tiver (ou puder ter) uma cópia, lembra que o aparelho mudou, para juntar em vez de sobrescrever
      if (servidor === null || servidor[nome] !== undefined) marcar(nome, 'local')
      else if (marcas[nome] !== undefined) marcar(nome, null)
      return
    }
    if (marcas[nome] === undefined && servidor?.[nome] === valor) return
    enviarOuGuardarLocal(nome, valor)
  },
  removeItem: (nome) => {
    if (usuario === null) return
    try {
      localStorage.removeItem(chave(nome))
    } catch {
      // idem
    }
    valores.delete(nome)
    marcar(nome, 'apagar')
    if (!DEVICE_ONLY_KEYS.has(nome)) agendar(nome)
    else if (servidor?.[nome] !== undefined) void deleteAccountCopy(nome)
  },
}

export const armazenamentoDoUsuario = createJSONStorage(() => local)

interface StorePersistente {
  getInitialState: () => unknown
  setState: (estado: never, substituir: true) => void
  persist: { rehydrate: () => Promise<void> | void; getOptions: () => { name?: string } }
}

const stores: StorePersistente[] = []

let adotarAntigos = false

/**
 * Registra um store com dados do usuário. Os stores são registrados quando o módulo deles é importado, e
 * boa parte só é importada depois do login (na parte do app carregada sob demanda). Por isso, se já há um
 * usuário ativo, o store carrega os dados dele na hora; senão ficaria vazio e gravaria por cima do que estava salvo.
 */
export function registrarStoreDoUsuario(store: StorePersistente) {
  stores.push(store)
  if (usuario === null) return
  const nome = store.persist.getOptions().name
  if (adotarAntigos && nome) adotarDadosAntigos(nome)
  void store.persist.rehydrate()
}

/** Apaga os dados do usuário deste aparelho (para computador compartilhado). */
export function apagarDadosDoAparelho(id: number, storage: Storage = localStorage): number {
  const chaves: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k?.startsWith('handyplan-') && k.endsWith(`:u${id}`)) chaves.push(k)
  }
  for (const k of chaves) storage.removeItem(k)
  return chaves.length
}

/**
 * Antes do login os dados ficavam numa chave sem usuário ("handyplan-notas").
 * A primeira conta com senha que entrar neste navegador herda esses dados; visitantes não.
 */
function adotarDadosAntigos(nome: string): boolean {
  if (servidor === null) return false
  try {
    const antigo = localStorage.getItem(nome)
    if (antigo !== null && localStorage.getItem(chave(nome)) === null && servidor[nome] === undefined) {
      localStorage.setItem(chave(nome), antigo)
      localStorage.removeItem(nome)
      if (!DEVICE_ONLY_KEYS.has(nome)) {
        marcar(nome, 'enviar')
        agendar(nome)
      }
      return true
    }
  } catch {
    // sem localStorage não há o que migrar
  }
  return false
}

/** Há usuário com dados carregados (nada é lido nem gravado sem ele). */
export const haUsuarioAtivo = () => usuario !== null

/**
 * Apaga o conteúdo guardado por widget (texto, tabela, quadro, código…) dos widgets que deixaram de existir. Os stores
 * guardam esse conteúdo em mapas "id do widget -> conteúdo": tira dos mapas, de todos os stores registrados, as chaves
 * que são ids de widget removidos. Sem isso o armazenamento do navegador, que é pequeno, enche de dados sem dono.
 */
export function removerConteudoDosWidgets(ids: ReadonlySet<string>) {
  if (ids.size === 0) return
  for (const s of stores) {
    const store = s as unknown as { getState: () => Record<string, unknown>; setState: (parcial: Record<string, unknown>) => void }
    const mudou: Record<string, unknown> = {}
    for (const [campo, valor] of Object.entries(store.getState())) {
      if (valor && typeof valor === 'object' && !Array.isArray(valor) && Object.keys(valor).some((chave) => ids.has(chave))) {
        mudou[campo] = Object.fromEntries(Object.entries(valor).filter(([chave]) => !ids.has(chave)))
      }
    }
    if (Object.keys(mudou).length > 0) store.setState(mudou)
  }
}

/** Troca os stores para os dados do usuário (ou zera, com id null, ao sair). */
export async function usarDadosDoUsuario(id: number | null, opcoes: { adotarAntigos?: boolean } = {}) {
  // Zera a memória sem usuário ativo: o persist grava a cada setState, e gravar o estado vazio
  // já na chave do próximo usuário apagaria os dados dele antes de lê-los.
  const minha = ++geracao
  suspenso = false
  usuario = null
  adotarAntigos = false
  limparEnvios()
  for (const s of stores) s.setState(s.getInitialState() as never, true)
  if (id === null) return
  let remoto: Record<string, string> | null = null
  try {
    remoto = await buscarDados()
  } catch {
    remoto = null
  }
  if (minha !== geracao) return
  usuario = id
  servidor = remoto
  marcas = lerMarcas()
  for (const nome of Object.keys(marcas)) if (marcas[nome] !== 'local') agendar(nome)
  if (remoto === null) agendarCarga()
  adotarAntigos = opcoes.adotarAntigos === true
  for (const s of stores) {
    const nome = s.persist.getOptions().name
    if (opcoes.adotarAntigos && nome) adotarDadosAntigos(nome)
    await s.persist.rehydrate()
  }
}
