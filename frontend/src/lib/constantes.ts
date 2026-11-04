import type { ModoTransporte, StatusTarefa } from '../types'

export const MODOS: { valor: ModoTransporte; rotulo: string; icone: string }[] = [
  { valor: 'CARRO', rotulo: 'Carro', icone: '🚗' },
  { valor: 'TRANSPORTE_PUBLICO', rotulo: 'Transporte público', icone: '🚌' },
  { valor: 'A_PE', rotulo: 'A pé', icone: '🚶' },
  { valor: 'BICICLETA', rotulo: 'Bicicleta', icone: '🚲' },
]

export const STATUS: { valor: StatusTarefa; rotulo: string }[] = [
  { valor: 'PENDENTE', rotulo: 'Pendentes' },
  { valor: 'CONCLUIDA', rotulo: 'Concluídas' },
  { valor: 'CANCELADA', rotulo: 'Canceladas' },
]
