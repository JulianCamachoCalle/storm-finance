// Tipos globales de la aplicación

export interface Transaction {
  id: string
  fecha: string
  tipo: 'Ingreso' | 'Gasto'
  categoria: string
  descripcion: string
  monto: number
  notas: string
}

export interface Budget {
  id: string
  categoria: string
  limiteMensual: number
  mes: number
  año: number
}

export interface Debt {
  id: string
  nombre: string
  montoTotal: number
  montoPagado: number
  tasaInteres: number
  cuotaMensual: number
  fechaInicio: string
  fechaVencimiento: string
  estado: 'Activa' | 'Pausada' | 'Pagada'
  notas: string
}

export interface Investment {
  id: string
  nombre: string
  tipo: string
  montoInvertido: number
  valorActual: number
  fechaInicio: string
  rendimiento: number
  estado: 'Activa' | 'Vendida' | 'Pausada'
  notas: string
}

export interface SavingsGoal {
  id: string
  nombre: string
  meta: number
  ahorrado: number
  fechaLimite: string
  prioridad: 'Alta' | 'Media' | 'Baja'
  estado: 'Activa' | 'Completada' | 'Pausada'
  notas: string
}

export interface Category {
  nombre: string
  tipo: 'Ingreso' | 'Gasto'
  icono: string
  color: string
}

export interface Bet {
  id: string
  fecha: string
  deporte: string
  evento: string
  seleccion: string
  cuota: number
  montoApostado: number
  ganancia: number
  estado: 'Pendiente' | 'Ganada' | 'Perdida' | 'Nula'
  casa: string
  notas: string
}

export interface UserProfile {
  name: string
  email: string
  imageUrl: string
}

export type PageKey =
  | 'dashboard'
  | 'transactions'
  | 'budgets'
  | 'debts'
  | 'investments'
  | 'savings'
  | 'bets'
