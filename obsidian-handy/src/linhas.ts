/** Funções puras do plugin: ler uma linha de nota como tarefa e escrever tarefas como linhas. Sem Obsidian aqui, para testar. */

export interface TarefaDoHandy {
  id: number
  titulo: string
  /** ISO 8601 com fuso, como a API devolve */
  inicio: string
  duracaoMin: number
  status: 'PENDENTE' | 'CONCLUIDA' | 'CANCELADA'
}

export interface NovaTarefa {
  titulo: string
  inicio: Date
  duracaoMin: number
}

const MARCA = /<!--\s*handy:(\d+)\s*-->/

const dois = (n: number) => String(n).padStart(2, '0')

/** Data local com o fuso do computador ("2026-11-14T15:00:00-03:00"), que é o que a API espera. */
export function comFuso(d: Date): string {
  const min = -d.getTimezoneOffset()
  const sinal = min >= 0 ? '+' : '-'
  const abs = Math.abs(min)
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}:00${sinal}${dois(Math.floor(abs / 60))}:${dois(abs % 60)}`
}

/**
 * Lê uma linha como tarefa nova. Aceita "- [ ] Dentista @2026-11-14 15:00 45min": a data (@AAAA-MM-DD), a hora (HH:mm)
 * e a duração (45min, 1h ou 1h30) são opcionais. Sem data vale hoje; sem hora, a próxima hora cheia; sem duração, 60 min.
 * Devolve null se a linha está vazia ou já foi enviada (tem a marca do Handy).
 */
export function lerLinha(linha: string, agora: Date): NovaTarefa | null {
  if (MARCA.test(linha)) return null
  let texto = linha.replace(/^\s*(?:[-*+]\s+)?(?:\[[ xX]\]\s*)?/, '')

  let data: [number, number, number] | null = null
  texto = texto.replace(/@(\d{4})-(\d{2})-(\d{2})/, (_, a, m, d) => {
    data = [Number(a), Number(m), Number(d)]
    return ''
  })
  let hora: [number, number] | null = null
  texto = texto.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/, (_, h, m) => {
    hora = [Number(h), Number(m)]
    return ''
  })
  let duracao = 60
  texto = texto.replace(/\b(?:(\d{1,2})h(?:(\d{1,2}))?|(\d{1,4})\s?min)\b/i, (_, h, m, soMin) => {
    duracao = soMin !== undefined ? Number(soMin) : Number(h) * 60 + (m ? Number(m) : 0)
    return ''
  })

  const titulo = texto.replace(/\s+/g, ' ').trim()
  if (!titulo) return null

  const duracaoMin = Math.min(1440, Math.max(1, duracao))
  if (!data && !hora) {
    // Próxima hora cheia, com a data junto: às 23h30 é 0h de amanhã, não 0h de hoje (que já passou)
    const proxima = new Date(agora)
    proxima.setMinutes(0, 0, 0)
    proxima.setHours(proxima.getHours() + 1)
    return { titulo, inicio: proxima, duracaoMin }
  }
  const base = data ? new Date(data[0], data[1] - 1, data[2]) : new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  if (hora) base.setHours(hora[0], hora[1], 0, 0)
  else base.setHours(9, 0, 0, 0)
  return { titulo, inicio: base, duracaoMin }
}

/** A tarefa como linha de lista de tarefas, com a marca que liga a linha ao Handy. */
export function paraLinha(t: TarefaDoHandy): string {
  const caixa = t.status === 'CONCLUIDA' ? 'x' : ' '
  const hora = t.inicio.slice(11, 16)
  return `- [${caixa}] ${hora} ${t.titulo} (${t.duracaoMin} min) <!-- handy:${t.id} -->`
}

/** Ids das tarefas do Handy que estão com a caixa marcada no texto. */
export function idsMarcados(texto: string): number[] {
  const ids: number[] = []
  for (const linha of texto.split('\n')) {
    const m = MARCA.exec(linha)
    if (m && /^\s*[-*+]\s+\[[xX]\]/.test(linha)) ids.push(Number(m[1]))
  }
  return ids
}
