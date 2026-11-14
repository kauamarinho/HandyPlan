import { toast } from 'sonner'
import { createJSONStorage, type StateStorage } from 'zustand/middleware'

/**
 * Guias, anotações, eventos e cores ficam no navegador (localStorage), mas separados por usuário:
 * a chave vira "handyplan-notas:u12". Sem usuário logado nada é lido nem gravado.
 * Os stores nascem com skipHydration e só carregam depois do login, em usarDadosDoUsuario().
 */
let usuario: number | null = null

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

const local: StateStorage = {
  getItem: (nome) => {
    if (usuario === null) return null
    try {
      return localStorage.getItem(chave(nome))
    } catch {
      return null
    }
  },
  setItem: (nome, valor) => {
    if (usuario === null) return
    try {
      localStorage.setItem(chave(nome), valor)
    } catch {
      // armazenamento cheio ou bloqueado: o app segue só em memória, e a pessoa precisa saber que não está salvando
      avisarQueNaoSalvou()
    }
  },
  removeItem: (nome) => {
    try {
      localStorage.removeItem(chave(nome))
    } catch {
      // idem
    }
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

/**
 * Antes do login os dados ficavam numa chave sem usuário ("handyplan-notas").
 * A primeira conta com senha que entrar neste navegador herda esses dados; visitantes não.
 */
function adotarDadosAntigos(nome: string) {
  try {
    const antigo = localStorage.getItem(nome)
    if (antigo !== null && localStorage.getItem(chave(nome)) === null) {
      localStorage.setItem(chave(nome), antigo)
      localStorage.removeItem(nome)
    }
  } catch {
    // sem localStorage não há o que migrar
  }
}

/** Troca os stores para os dados do usuário (ou zera, com id null, ao sair). */
export async function usarDadosDoUsuario(id: number | null, opcoes: { adotarAntigos?: boolean } = {}) {
  // Zera a memória sem usuário ativo: o persist grava a cada setState, e gravar o estado vazio
  // já na chave do próximo usuário apagaria os dados dele antes de lê-los.
  usuario = null
  adotarAntigos = false
  for (const s of stores) s.setState(s.getInitialState() as never, true)
  if (id === null) return
  usuario = id
  adotarAntigos = opcoes.adotarAntigos === true
  for (const s of stores) {
    const nome = s.persist.getOptions().name
    if (opcoes.adotarAntigos && nome) adotarDadosAntigos(nome)
    await s.persist.rehydrate()
  }
}
