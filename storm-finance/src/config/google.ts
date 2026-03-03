// ===== Configuración de Google Sheets API =====
//
// SETUP:
// 1. Ve a https://console.cloud.google.com/
// 2. Crea un proyecto nuevo
// 3. Habilita "Google Sheets API" en APIs & Services > Library
// 4. Crea credenciales OAuth 2.0:
//    - APIs & Services > Credentials > Create Credentials > OAuth Client ID
//    - Type: Web application
//    - Authorized JS origins: http://localhost:5173 (y tu dominio en prod)
//    - Authorized redirect URIs: http://localhost:5173
// 5. También crea una API Key (sin restricciones para dev)
// 6. Crea una Google Sheet y copia el ID de la URL
//    (https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}/edit)
// 7. Copia los valores al archivo .env

const { VITE_GOOGLE_CLIENT_ID, VITE_GOOGLE_API_KEY, VITE_SPREADSHEET_ID } = import.meta.env

export const GOOGLE_CONFIG = {
  CLIENT_ID: VITE_GOOGLE_CLIENT_ID || '',
  API_KEY: VITE_GOOGLE_API_KEY || '',
  SPREADSHEET_ID: VITE_SPREADSHEET_ID || '',
  SCOPES: 'https://www.googleapis.com/auth/spreadsheets openid email profile',
  DISCOVERY_DOCS: ['https://sheets.googleapis.com/$discovery/rest?version=v4'],
}

export const SHEET_NAMES = {
  TRANSACTIONS: 'Transacciones',
  BUDGETS: 'Presupuestos',
  DEBTS: 'Deudas',
  INVESTMENTS: 'Inversiones',
  SAVINGS: 'Metas de Ahorro',
  CATEGORIES: 'Categorías',  BETS: 'Apuestas',} as const

export const SHEET_HEADERS: Record<string, string[]> = {
  [SHEET_NAMES.TRANSACTIONS]: [
    'ID', 'Fecha', 'Tipo', 'Categoría', 'Descripción', 'Monto', 'Notas',
  ],
  [SHEET_NAMES.BUDGETS]: [
    'ID', 'Categoría', 'Límite Mensual', 'Mes', 'Año',
  ],
  [SHEET_NAMES.DEBTS]: [
    'ID', 'Nombre', 'Monto Total', 'Monto Pagado', 'Tasa Interés',
    'Cuota Mensual', 'Fecha Inicio', 'Fecha Vencimiento', 'Estado', 'Notas',
  ],
  [SHEET_NAMES.INVESTMENTS]: [
    'ID', 'Nombre', 'Tipo', 'Monto Invertido', 'Valor Actual',
    'Fecha Inicio', 'Rendimiento %', 'Estado', 'Notas',
  ],
  [SHEET_NAMES.SAVINGS]: [
    'ID', 'Nombre', 'Meta', 'Ahorrado', 'Fecha Límite',
    'Prioridad', 'Estado', 'Notas',
  ],
  [SHEET_NAMES.CATEGORIES]: [
    'Nombre', 'Tipo', 'Icono', 'Color',
  ],
  [SHEET_NAMES.BETS]: [
    'ID', 'Fecha', 'Deporte', 'Evento', 'Seleccion', 'Cuota',
    'Monto Apostado', 'Ganancia', 'Estado', 'Casa', 'Notas',
  ],
}

export const DEFAULT_CATEGORIES = [
  ['Salario', 'Ingreso', 'SAL', '#10b981'],
  ['Freelance', 'Ingreso', 'FRL', '#10b981'],
  ['Inversiones', 'Ingreso', 'INV', '#10b981'],
  ['Otros Ingresos', 'Ingreso', 'OTR', '#10b981'],
  ['Alimentacion', 'Gasto', 'ALI', '#ef4444'],
  ['Transporte', 'Gasto', 'TRA', '#ef4444'],
  ['Vivienda', 'Gasto', 'VIV', '#ef4444'],
  ['Servicios', 'Gasto', 'SRV', '#ef4444'],
  ['Salud', 'Gasto', 'SAL', '#ef4444'],
  ['Educacion', 'Gasto', 'EDU', '#ef4444'],
  ['Entretenimiento', 'Gasto', 'ENT', '#ef4444'],
  ['Ropa', 'Gasto', 'ROP', '#ef4444'],
  ['Tecnologia', 'Gasto', 'TEC', '#ef4444'],
  ['Suscripciones', 'Gasto', 'SUS', '#ef4444'],
  ['Otros Gastos', 'Gasto', 'OTR', '#ef4444'],
]

export const CURRENCY = {
  symbol: 'S/',
  code: 'PEN',
  locale: 'es-PE',
}
