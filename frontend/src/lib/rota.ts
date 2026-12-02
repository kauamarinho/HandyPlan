import { useMemo, useSyncExternalStore } from 'react'

/**
 * Telas do app. "painel" é a guia aberta (com os widgets); "handy" é a conversa em tela cheia;
 * as outras são páginas de leitura. "componentes" e "graficos" levam um parâmetro (#/componentes/calendario).
 */
export type NomeRota = 'painel' | 'inicio' | 'novidades' | 'roadmap' | 'handy' | 'aparencia' | 'componentes' | 'graficos' | 'aceleradev' | 'seguranca'

export interface Rota {
  nome: NomeRota
  /** Tipo do componente ou seção dos gráficos */
  param?: string
}

const NOMES: NomeRota[] = ['painel', 'inicio', 'novidades', 'roadmap', 'handy', 'aparencia', 'componentes', 'graficos', 'aceleradev', 'seguranca']

export function ler(hash: string): Rota {
  const [lido, param] = hash.replace(/^#\/?/, '').split('/')
  // Páginas que deixaram de existir: Cores foi juntada à Aparência e Primeiros passos ao Início
  // Plugins agora é uma seção da página Geral (a volta do login no Google ainda chega em #/plugins)
  if (lido === 'plugins') return { nome: 'aparencia', param: 'plugins' }
  const nome = lido === 'cores' ? 'aparencia' : lido === 'primeiros-passos' ? 'inicio' : lido
  return (NOMES as string[]).includes(nome) ? { nome: nome as NomeRota, param: param || undefined } : { nome: 'painel' }
}

/** Navega pelo hash (#/novidades): funciona com o botão voltar e não precisa de servidor. */
export function irPara(nome: NomeRota, param?: string) {
  const novo = nome === 'painel' ? '#/' : `#/${nome}${param ? `/${param}` : ''}`
  if (location.hash !== novo) location.hash = novo
}

export function useRota(): Rota {
  const hash = useSyncExternalStore(
    (avisar) => {
      window.addEventListener('hashchange', avisar)
      return () => window.removeEventListener('hashchange', avisar)
    },
    () => location.hash,
    () => '',
  )
  return useMemo(() => ler(hash), [hash])
}
