export type ModoTransporte = 'CARRO' | 'TRANSPORTE_PUBLICO' | 'A_PE' | 'BICICLETA'
export type StatusTarefa = 'PENDENTE' | 'CONCLUIDA' | 'CANCELADA'

export interface Usuario {
  id: number
  nome: string
  email: string
  fusoHorario: string
  /** Conta temporária, sem senha (apagada após 24 h) */
  visitante: boolean
}

export interface Local {
  id: number
  apelido: string
  endereco: string
  /** Opcionais na API (podem vir null) */
  latitude: number | null
  longitude: number | null
}
export type LocalInput = Omit<Local, 'id'>

/** Resposta da API. Em tarefas recorrentes, `inicio` é o horário da ocorrência. */
export interface Tarefa {
  id: number
  titulo: string
  descricao: string | null
  /** ISO 8601 */
  inicio: string
  duracaoMin: number
  /** "SEG,QUA,SEX" ou null */
  recorrencia: string | null
  localOrigem: Local | null
  localDestino: Local | null
  modoTransporte: ModoTransporte | null
  folgaMin: number
  status: StatusTarefa
  criadoEm: string
}

/** Corpo enviado em POST/PUT /api/tarefas */
export interface TarefaInput {
  titulo: string
  descricao: string | null
  inicio: string
  duracaoMin: number
  recorrencia: string | null
  localOrigemId: number | null
  localDestinoId: number | null
  modoTransporte: ModoTransporte | null
  folgaMin: number
}

export interface ApiError {
  status: number
  mensagem: string
  campos?: Record<string, string> | null
}

export type PapelMensagem = 'USUARIO' | 'AGENTE'

export interface MensagemAgente {
  id: number
  papel: PapelMensagem
  conteudo: string
  criadoEm: string
}

export interface RespostaAgente {
  mensagem: MensagemAgente
  agendaAlterada: boolean
  /** A tarefa que o Handy acabou de criar: o app oferece "Desfazer" para ela */
  tarefaCriadaId?: number | null
}
