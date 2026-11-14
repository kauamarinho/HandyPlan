/** Modelos de código do widget Diagrama (a sintaxe é a do Mermaid, a mais usada para desenhar diagramas com texto). */

export const LIMITE_CODIGO = 10000

export interface ModeloDiagrama {
  id: string
  nome: string
  codigo: string
}

export const MODELOS_DIAGRAMA: ModeloDiagrama[] = [
  {
    id: 'fluxo',
    nome: 'Fluxograma',
    codigo: `flowchart LR
  A[Ideia] --> B{Vale a pena?}
  B -- Sim --> C[Planejar]
  B -- Não --> D[Guardar]
  C --> E[Fazer]
  E --> F((Pronto))`,
  },
  {
    id: 'sequencia',
    nome: 'Sequência',
    codigo: `sequenceDiagram
  participant Voce
  participant Handy
  Voce->>Handy: Marca dentista quinta às 15h
  Handy-->>Voce: Anotado na agenda
  Handy->>Handy: Cria o evento no Google Agenda`,
  },
  {
    id: 'classes',
    nome: 'Classes',
    codigo: `classDiagram
  class Tarefa {
    +String titulo
    +Date inicio
    +concluir()
  }
  class Usuario {
    +String nome
  }
  Usuario "1" --> "*" Tarefa : tem`,
  },
  {
    id: 'tempo',
    nome: 'Linha do tempo',
    codigo: `timeline
  title Meu ano
  Janeiro : Começar o curso
  Junho : Primeiro projeto
  Dezembro : Apresentar o trabalho`,
  },
]

/** O primeiro modelo é o que o widget novo mostra. */
export const CODIGO_PADRAO = MODELOS_DIAGRAMA[0].codigo

/** Pode renderizar? Vazio e acima do limite não vão ao Mermaid. */
export function codigoValido(codigo: string): 'vazio' | 'grande' | 'ok' {
  if (!codigo.trim()) return 'vazio'
  return codigo.length > LIMITE_CODIGO ? 'grande' : 'ok'
}
