// Servicio para interactuar con Google Sheets API
import { GOOGLE_CONFIG, SHEET_NAMES, SHEET_HEADERS, DEFAULT_CATEGORIES } from '../config/google'
import type {
  Transaction, Budget, Debt, Investment, SavingsGoal, Category, Bet,
} from '../types'

declare global {
  interface Window {
    gapi: any
    google: any
  }
}

// ===== Inicialización =====

let gapiInited = false
let gisInited = false
let tokenClient: any = null

export function initGapiClient(): Promise<void> {
  return new Promise((resolve, reject) => {
    window.gapi.load('client', async () => {
      try {
        await window.gapi.client.init({
          apiKey: GOOGLE_CONFIG.API_KEY,
          discoveryDocs: GOOGLE_CONFIG.DISCOVERY_DOCS,
        })
        gapiInited = true
        resolve()
      } catch (err) {
        reject(err)
      }
    })
  })
}

export function initTokenClient(
  onSuccess: (resp: any) => void,
  onError: (err: any) => void,
): void {
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CONFIG.CLIENT_ID,
    scope: GOOGLE_CONFIG.SCOPES,
    callback: (resp: any) => {
      if (resp.error) {
        onError(resp)
      } else {
        onSuccess(resp)
      }
    },
  })
  gisInited = true
}

export function requestAccessToken(): void {
  if (!tokenClient) return
  if (window.gapi.client.getToken() === null) {
    tokenClient.requestAccessToken({ prompt: 'consent' })
  } else {
    tokenClient.requestAccessToken({ prompt: '' })
  }
}

export function revokeToken(): void {
  const token = window.gapi.client.getToken()
  if (token !== null) {
    window.google.accounts.oauth2.revoke(token.access_token)
    window.gapi.client.setToken(null)
  }
}

export function isReady(): boolean {
  return gapiInited && gisInited
}

// ===== Helpers genéricos =====

async function getSheetData(sheetName: string): Promise<string[][]> {
  const response = await window.gapi.client.sheets.spreadsheets.values.get({
    spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
    range: sheetName,
  })
  return response.result.values || []
}

async function appendRows(sheetName: string, values: string[][]): Promise<any> {
  return window.gapi.client.sheets.spreadsheets.values.append({
    spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
    range: sheetName,
    valueInputOption: 'USER_ENTERED',
    resource: { values },
  })
}

async function updateRow(sheetName: string, rowIndex: number, values: string[]): Promise<any> {
  const range = `${sheetName}!A${rowIndex}:${String.fromCharCode(64 + values.length)}${rowIndex}`
  return window.gapi.client.sheets.spreadsheets.values.update({
    spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
    range,
    valueInputOption: 'USER_ENTERED',
    resource: { values: [values] },
  })
}

async function deleteRow(rowIndex: number, sheetId: number): Promise<any> {
  return window.gapi.client.sheets.spreadsheets.batchUpdate({
    spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
    resource: {
      requests: [{
        deleteDimension: {
          range: {
            sheetId,
            dimension: 'ROWS',
            startIndex: rowIndex - 1,
            endIndex: rowIndex,
          },
        },
      }],
    },
  })
}

async function getSheetId(sheetName: string): Promise<number> {
  const response = await window.gapi.client.sheets.spreadsheets.get({
    spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
  })
  const sheet = response.result.sheets?.find(
    (s: any) => s.properties.title === sheetName,
  )
  return sheet?.properties?.sheetId ?? 0
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

// ===== Inicialización de hojas =====

export async function initializeSpreadsheet(): Promise<void> {
  try {
    // Obtener info del spreadsheet
    const response = await window.gapi.client.sheets.spreadsheets.get({
      spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
    })
    const existingSheets = response.result.sheets?.map(
      (s: any) => s.properties.title,
    ) || []

    // Crear hojas faltantes
    const requests: any[] = []
    const sheetsToCreate: string[] = []

    for (const name of Object.values(SHEET_NAMES)) {
      if (!existingSheets.includes(name)) {
        requests.push({
          addSheet: { properties: { title: name } },
        })
        sheetsToCreate.push(name)
      }
    }

    if (requests.length > 0) {
      await window.gapi.client.sheets.spreadsheets.batchUpdate({
        spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
        resource: { requests },
      })
    }

    // Agregar headers a hojas nuevas
    for (const name of sheetsToCreate) {
      const headers = SHEET_HEADERS[name]
      if (headers) {
        await appendRows(name, [headers])
      }
    }

    // Agregar categorías por defecto si la hoja está vacía
    if (sheetsToCreate.includes(SHEET_NAMES.CATEGORIES)) {
      await appendRows(SHEET_NAMES.CATEGORIES, DEFAULT_CATEGORIES)
    }
  } catch (error) {
    console.error('Error inicializando spreadsheet:', error)
    throw error
  }
}

// ===== TRANSACCIONES =====

export async function getTransactions(): Promise<Transaction[]> {
  const data = await getSheetData(SHEET_NAMES.TRANSACTIONS)
  if (data.length <= 1) return []
  return data.slice(1).map((row) => ({
    id: row[0] || '',
    fecha: row[1] || '',
    tipo: (row[2] as 'Ingreso' | 'Gasto') || 'Gasto',
    categoria: row[3] || '',
    descripcion: row[4] || '',
    monto: parseFloat(row[5]) || 0,
    notas: row[6] || '',
  }))
}

export async function addTransaction(t: Omit<Transaction, 'id'>): Promise<void> {
  const id = generateId()
  await appendRows(SHEET_NAMES.TRANSACTIONS, [
    [id, t.fecha, t.tipo, t.categoria, t.descripcion, String(t.monto), t.notas],
  ])
}

export async function updateTransaction(t: Transaction): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.TRANSACTIONS)
  const rowIndex = data.findIndex((row) => row[0] === t.id)
  if (rowIndex === -1) throw new Error('Transacción no encontrada')
  await updateRow(SHEET_NAMES.TRANSACTIONS, rowIndex + 1, [
    t.id, t.fecha, t.tipo, t.categoria, t.descripcion, String(t.monto), t.notas,
  ])
}

export async function deleteTransaction(id: string): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.TRANSACTIONS)
  const rowIndex = data.findIndex((row) => row[0] === id)
  if (rowIndex === -1) throw new Error('Transacción no encontrada')
  const sheetId = await getSheetId(SHEET_NAMES.TRANSACTIONS)
  await deleteRow(rowIndex + 1, sheetId)
}

// ===== PRESUPUESTOS =====

export async function getBudgets(): Promise<Budget[]> {
  const data = await getSheetData(SHEET_NAMES.BUDGETS)
  if (data.length <= 1) return []
  return data.slice(1).map((row) => ({
    id: row[0] || '',
    categoria: row[1] || '',
    limiteMensual: parseFloat(row[2]) || 0,
    mes: parseInt(row[3]) || new Date().getMonth() + 1,
    año: parseInt(row[4]) || new Date().getFullYear(),
  }))
}

export async function addBudget(b: Omit<Budget, 'id'>): Promise<void> {
  const id = generateId()
  await appendRows(SHEET_NAMES.BUDGETS, [
    [id, b.categoria, String(b.limiteMensual), String(b.mes), String(b.año)],
  ])
}

export async function updateBudget(b: Budget): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.BUDGETS)
  const rowIndex = data.findIndex((row) => row[0] === b.id)
  if (rowIndex === -1) throw new Error('Presupuesto no encontrado')
  await updateRow(SHEET_NAMES.BUDGETS, rowIndex + 1, [
    b.id, b.categoria, String(b.limiteMensual), String(b.mes), String(b.año),
  ])
}

export async function deleteBudget(id: string): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.BUDGETS)
  const rowIndex = data.findIndex((row) => row[0] === id)
  if (rowIndex === -1) throw new Error('Presupuesto no encontrado')
  const sheetId = await getSheetId(SHEET_NAMES.BUDGETS)
  await deleteRow(rowIndex + 1, sheetId)
}

// ===== DEUDAS =====

export async function getDebts(): Promise<Debt[]> {
  const data = await getSheetData(SHEET_NAMES.DEBTS)
  if (data.length <= 1) return []
  return data.slice(1).map((row) => ({
    id: row[0] || '',
    nombre: row[1] || '',
    montoTotal: parseFloat(row[2]) || 0,
    montoPagado: parseFloat(row[3]) || 0,
    tasaInteres: parseFloat(row[4]) || 0,
    cuotaMensual: parseFloat(row[5]) || 0,
    fechaInicio: row[6] || '',
    fechaVencimiento: row[7] || '',
    estado: (row[8] as Debt['estado']) || 'Activa',
    notas: row[9] || '',
  }))
}

export async function addDebt(d: Omit<Debt, 'id'>): Promise<void> {
  const id = generateId()
  await appendRows(SHEET_NAMES.DEBTS, [[
    id, d.nombre, String(d.montoTotal), String(d.montoPagado),
    String(d.tasaInteres), String(d.cuotaMensual), d.fechaInicio,
    d.fechaVencimiento, d.estado, d.notas,
  ]])
}

export async function updateDebt(d: Debt): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.DEBTS)
  const rowIndex = data.findIndex((row) => row[0] === d.id)
  if (rowIndex === -1) throw new Error('Deuda no encontrada')
  await updateRow(SHEET_NAMES.DEBTS, rowIndex + 1, [
    d.id, d.nombre, String(d.montoTotal), String(d.montoPagado),
    String(d.tasaInteres), String(d.cuotaMensual), d.fechaInicio,
    d.fechaVencimiento, d.estado, d.notas,
  ])
}

export async function deleteDebt(id: string): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.DEBTS)
  const rowIndex = data.findIndex((row) => row[0] === id)
  if (rowIndex === -1) throw new Error('Deuda no encontrada')
  const sheetId = await getSheetId(SHEET_NAMES.DEBTS)
  await deleteRow(rowIndex + 1, sheetId)
}

// ===== INVERSIONES =====

export async function getInvestments(): Promise<Investment[]> {
  const data = await getSheetData(SHEET_NAMES.INVESTMENTS)
  if (data.length <= 1) return []
  return data.slice(1).map((row) => ({
    id: row[0] || '',
    nombre: row[1] || '',
    tipo: row[2] || '',
    montoInvertido: parseFloat(row[3]) || 0,
    valorActual: parseFloat(row[4]) || 0,
    fechaInicio: row[5] || '',
    rendimiento: parseFloat(row[6]) || 0,
    estado: (row[7] as Investment['estado']) || 'Activa',
    notas: row[8] || '',
  }))
}

export async function addInvestment(inv: Omit<Investment, 'id'>): Promise<void> {
  const id = generateId()
  await appendRows(SHEET_NAMES.INVESTMENTS, [[
    id, inv.nombre, inv.tipo, String(inv.montoInvertido),
    String(inv.valorActual), inv.fechaInicio,
    String(inv.rendimiento), inv.estado, inv.notas,
  ]])
}

export async function updateInvestment(inv: Investment): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.INVESTMENTS)
  const rowIndex = data.findIndex((row) => row[0] === inv.id)
  if (rowIndex === -1) throw new Error('Inversión no encontrada')
  await updateRow(SHEET_NAMES.INVESTMENTS, rowIndex + 1, [
    inv.id, inv.nombre, inv.tipo, String(inv.montoInvertido),
    String(inv.valorActual), inv.fechaInicio,
    String(inv.rendimiento), inv.estado, inv.notas,
  ])
}

export async function deleteInvestment(id: string): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.INVESTMENTS)
  const rowIndex = data.findIndex((row) => row[0] === id)
  if (rowIndex === -1) throw new Error('Inversión no encontrada')
  const sheetId = await getSheetId(SHEET_NAMES.INVESTMENTS)
  await deleteRow(rowIndex + 1, sheetId)
}

// ===== METAS DE AHORRO =====

export async function getSavingsGoals(): Promise<SavingsGoal[]> {
  const data = await getSheetData(SHEET_NAMES.SAVINGS)
  if (data.length <= 1) return []
  return data.slice(1).map((row) => ({
    id: row[0] || '',
    nombre: row[1] || '',
    meta: parseFloat(row[2]) || 0,
    ahorrado: parseFloat(row[3]) || 0,
    fechaLimite: row[4] || '',
    prioridad: (row[5] as SavingsGoal['prioridad']) || 'Media',
    estado: (row[6] as SavingsGoal['estado']) || 'Activa',
    notas: row[7] || '',
  }))
}

export async function addSavingsGoal(g: Omit<SavingsGoal, 'id'>): Promise<void> {
  const id = generateId()
  await appendRows(SHEET_NAMES.SAVINGS, [[
    id, g.nombre, String(g.meta), String(g.ahorrado),
    g.fechaLimite, g.prioridad, g.estado, g.notas,
  ]])
}

export async function updateSavingsGoal(g: SavingsGoal): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.SAVINGS)
  const rowIndex = data.findIndex((row) => row[0] === g.id)
  if (rowIndex === -1) throw new Error('Meta no encontrada')
  await updateRow(SHEET_NAMES.SAVINGS, rowIndex + 1, [
    g.id, g.nombre, String(g.meta), String(g.ahorrado),
    g.fechaLimite, g.prioridad, g.estado, g.notas,
  ])
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.SAVINGS)
  const rowIndex = data.findIndex((row) => row[0] === id)
  if (rowIndex === -1) throw new Error('Meta no encontrada')
  const sheetId = await getSheetId(SHEET_NAMES.SAVINGS)
  await deleteRow(rowIndex + 1, sheetId)
}

// ===== CATEGORÍAS =====

export async function getCategories(): Promise<Category[]> {
  const data = await getSheetData(SHEET_NAMES.CATEGORIES)
  if (data.length <= 1) return []
  return data.slice(1).map((row) => ({
    nombre: row[0] || '',
    tipo: (row[1] as 'Ingreso' | 'Gasto') || 'Gasto',
    icono: row[2] || '',
    color: row[3] || '#4b5280',
  }))
}

// ===== APUESTAS =====

export async function getBets(): Promise<Bet[]> {
  const data = await getSheetData(SHEET_NAMES.BETS)
  if (data.length <= 1) return []
  return data.slice(1).map((row) => ({
    id: row[0] || '',
    fecha: row[1] || '',
    deporte: row[2] || '',
    evento: row[3] || '',
    seleccion: row[4] || '',
    cuota: parseFloat(row[5]) || 0,
    montoApostado: parseFloat(row[6]) || 0,
    ganancia: parseFloat(row[7]) || 0,
    estado: (row[8] as Bet['estado']) || 'Pendiente',
    casa: row[9] || '',
    notas: row[10] || '',
  }))
}

export async function addBet(b: Omit<Bet, 'id'>): Promise<void> {
  const id = generateId()
  await appendRows(SHEET_NAMES.BETS, [[
    id, b.fecha, b.deporte, b.evento, b.seleccion,
    String(b.cuota), String(b.montoApostado), String(b.ganancia),
    b.estado, b.casa, b.notas,
  ]])
}

export async function updateBet(b: Bet): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.BETS)
  const rowIndex = data.findIndex((row) => row[0] === b.id)
  if (rowIndex === -1) throw new Error('Apuesta no encontrada')
  await updateRow(SHEET_NAMES.BETS, rowIndex + 1, [
    b.id, b.fecha, b.deporte, b.evento, b.seleccion,
    String(b.cuota), String(b.montoApostado), String(b.ganancia),
    b.estado, b.casa, b.notas,
  ])
}

export async function deleteBet(id: string): Promise<void> {
  const data = await getSheetData(SHEET_NAMES.BETS)
  const rowIndex = data.findIndex((row) => row[0] === id)
  if (rowIndex === -1) throw new Error('Apuesta no encontrada')
  const sheetId = await getSheetId(SHEET_NAMES.BETS)
  await deleteRow(rowIndex + 1, sheetId)
}
