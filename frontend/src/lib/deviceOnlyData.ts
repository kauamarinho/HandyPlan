/** Dados de finanças ficam só neste aparelho: estas chaves nunca são enviadas ao servidor (que também as recusa). */
export const DEVICE_ONLY_KEYS: ReadonlySet<string> = new Set(['handyplan-financas', 'handyplan-fixas'])

interface StoredValue {
  state: Record<string, unknown>
  version?: number
}

function parseStored(value: string): StoredValue | null {
  try {
    const parsed = JSON.parse(value) as StoredValue | null
    return parsed && typeof parsed.state === 'object' && parsed.state !== null ? parsed : null
  } catch {
    return null
  }
}

const idOf = (item: unknown) => (item as { id?: unknown } | null)?.id

/**
 * Junta a cópia do aparelho com a cópia antiga da conta: as listas são unidas pelo id e, em caso de repetição, vale
 * o item do aparelho. Um item excluído só no aparelho pode voltar; é melhor que perder um lançamento.
 * Devolve null quando a cópia da conta não pode ser lida (e então não deve ser apagada).
 */
export function mergeStoredValues(device: string, account: string): string | null {
  const fromAccount = parseStored(account)
  if (!fromAccount) return null
  const fromDevice = parseStored(device)
  if (!fromDevice) return account

  const state: Record<string, unknown> = { ...fromAccount.state, ...fromDevice.state }
  for (const [field, accountItems] of Object.entries(fromAccount.state)) {
    const deviceItems = fromDevice.state[field]
    if (!Array.isArray(accountItems) || !Array.isArray(deviceItems)) continue
    const known = new Set(deviceItems.map(idOf))
    state[field] = [...deviceItems, ...accountItems.filter((item) => !known.has(idOf(item)))]
  }
  return JSON.stringify({ ...fromDevice, state })
}
