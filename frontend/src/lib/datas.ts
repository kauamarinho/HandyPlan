import type { Tarefa } from '../types'

export const DIAS = [
  { sigla: 'DOM', curto: 'Dom', longo: 'Domingo' },
  { sigla: 'SEG', curto: 'Seg', longo: 'Segunda' },
  { sigla: 'TER', curto: 'Ter', longo: 'Terça' },
  { sigla: 'QUA', curto: 'Qua', longo: 'Quarta' },
  { sigla: 'QUI', curto: 'Qui', longo: 'Quinta' },
  { sigla: 'SEX', curto: 'Sex', longo: 'Sexta' },
  { sigla: 'SAB', curto: 'Sáb', longo: 'Sábado' },
] as const

const pad = (n: number) => String(n).padStart(2, '0')

/** YYYY-MM-DD no fuso local */
export function paraISODia(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** YYYY-MM-DDTHH:mm, valor de <input type="datetime-local"> */
export function paraInputLocal(d: Date): string {
  return `${paraISODia(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function inicioDoDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function somarDias(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

/** Semana começando na segunda-feira. */
export function inicioDaSemana(d: Date): Date {
  return somarDias(inicioDoDia(d), -((d.getDay() + 6) % 7))
}

export function mesmoDia(a: Date, b: Date): boolean {
  return paraISODia(a) === paraISODia(b)
}

export const formatarHora = (d: Date | string) =>
  new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

export const formatarDataCurta = (d: Date | string) =>
  new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

export const formatarDataLonga = (d: Date | string) =>
  new Date(d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

export function formatarDuracao(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export function diasDaRecorrencia(rec: string | null): string[] {
  return rec
    ? rec
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : []
}

export function descreverRecorrencia(rec: string | null): string {
  const dias = diasDaRecorrencia(rec)
  if (!dias.length) return ''
  return dias.map((s) => DIAS.find((d) => d.sigla === s)?.curto ?? s).join(', ')
}

/** Tarefas (já expandidas pelo servidor) cujo início cai no dia informado, em ordem de horário. */
export function tarefasDoDia(tarefas: Tarefa[], dia: Date): Tarefa[] {
  return tarefas
    .filter((t) => mesmoDia(new Date(t.inicio), dia))
    .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime())
}

/** Chave única de uma ocorrência (a mesma tarefa recorrente repete o id). */
export const chaveOcorrencia = (t: Tarefa) => `${t.id}-${t.inicio}`

/** Tempo restante/decorrido em texto curto: "12 min", "2h14". */
export function formatarTempo(ms: number): string {
  const min = Math.max(0, Math.round(Math.abs(ms) / 60000))
  if (min < 60) return `${min} min`
  return `${Math.floor(min / 60)}h${pad(min % 60)}`
}

export const fimDaTarefa = (t: Tarefa) => new Date(new Date(t.inicio).getTime() + t.duracaoMin * 60000)

export const formatarDiaSemanaCurto = (d: Date | string) =>
  new Date(d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
