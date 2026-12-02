/**
 * Quanto da espera até a próxima tarefa já passou (0 a 1). A espera começa quando a tarefa anterior terminou;
 * sem tarefa anterior, no começo do dia. Assim a barra enche aos poucos e chega cheia na hora da tarefa.
 */
export function progressoDaEspera(agora: number, inicioDaEspera: number, inicioDaTarefa: number): number {
  const total = inicioDaTarefa - inicioDaEspera
  if (total <= 0) return 1
  return Math.min(1, Math.max(0, (agora - inicioDaEspera) / total))
}

/** Meia-noite (horário local) do dia de {@code ms}. */
export function comecoDoDia(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
