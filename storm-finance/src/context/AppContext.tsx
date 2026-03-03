import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import type {
  Transaction, Budget, Debt, Investment, SavingsGoal, Category, UserProfile, Bet,
} from '../types'
import * as sheets from '../services/sheets'

interface AppContextType {
  // Auth
  user: UserProfile | null
  isSignedIn: boolean
  isLoading: boolean
  signIn: () => void
  signOut: () => void

  // Data
  transactions: Transaction[]
  budgets: Budget[]
  debts: Debt[]
  investments: Investment[]
  savingsGoals: SavingsGoal[]
  categories: Category[]
  bets: Bet[]

  // Actions
  refreshAll: () => Promise<void>
  refreshTransactions: () => Promise<void>
  refreshBudgets: () => Promise<void>
  refreshDebts: () => Promise<void>
  refreshInvestments: () => Promise<void>
  refreshSavingsGoals: () => Promise<void>
  refreshBets: () => Promise<void>

  // Status
  dataLoading: boolean
  error: string | null
  clearError: () => void
}

const AppContext = createContext<AppContextType | null>(null)

export function useApp(): AppContextType {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider')
  return ctx
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isSignedIn, setIsSignedIn] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [debts, setDebts] = useState<Debt[]>([])
  const [investments, setInvestments] = useState<Investment[]>([])
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [bets, setBets] = useState<Bet[]>([])

  // Initialize Google APIs
  useEffect(() => {
    const waitForGapi = setInterval(() => {
      if (window.gapi && window.google) {
        clearInterval(waitForGapi)

        sheets.initGapiClient().then(() => {
          sheets.initTokenClient(
              async (_tokenResponse: any) => {
                // Token received — get user info
              try {
                const token = window.gapi.client.getToken()
                if (token?.access_token) {
                  const resp = await fetch(
                    'https://www.googleapis.com/oauth2/v3/userinfo',
                    {
                      headers: {
                        Authorization: `Bearer ${token.access_token}`,
                      },
                    },
                  )
                  if (resp.ok) {
                    const info = await resp.json()
                    setUser({
                      name: info.name || 'Usuario',
                      email: info.email || '',
                      imageUrl: info.picture || '',
                    })
                  } else {
                    setUser({ name: 'Usuario', email: '', imageUrl: '' })
                  }
                } else {
                  setUser({ name: 'Usuario', email: '', imageUrl: '' })
                }
                setIsSignedIn(true)

                // Init spreadsheet structure
                await sheets.initializeSpreadsheet()
              } catch (err) {
                console.error('Error during auth callback:', err)
                setError('Error al inicializar. Verifica tu configuración.')
              }
            },
            (err: any) => {
              console.error('Token error:', err)
              setError('Error de autenticación con Google')
            },
          )
          setIsLoading(false)
        }).catch((err) => {
          console.error('Error init GAPI:', err)
          setError('Error cargando Google API. Verifica tu API Key.')
          setIsLoading(false)
        })
      }
    }, 100)

    return () => clearInterval(waitForGapi)
  }, [])

  // Load all data when signed in
  useEffect(() => {
    if (isSignedIn) {
      refreshAll()
    }
  }, [isSignedIn])

  const refreshTransactions = useCallback(async () => {
    try {
      const data = await sheets.getTransactions()
      setTransactions(data)
    } catch (err) {
      console.error('Error loading transactions:', err)
    }
  }, [])

  const refreshBudgets = useCallback(async () => {
    try {
      const data = await sheets.getBudgets()
      setBudgets(data)
    } catch (err) {
      console.error('Error loading budgets:', err)
    }
  }, [])

  const refreshDebts = useCallback(async () => {
    try {
      const data = await sheets.getDebts()
      setDebts(data)
    } catch (err) {
      console.error('Error loading debts:', err)
    }
  }, [])

  const refreshInvestments = useCallback(async () => {
    try {
      const data = await sheets.getInvestments()
      setInvestments(data)
    } catch (err) {
      console.error('Error loading investments:', err)
    }
  }, [])

  const refreshSavingsGoals = useCallback(async () => {
    try {
      const data = await sheets.getSavingsGoals()
      setSavingsGoals(data)
    } catch (err) {
      console.error('Error loading savings goals:', err)
    }
  }, [])

  const refreshBets = useCallback(async () => {
    try {
      const data = await sheets.getBets()
      setBets(data)
    } catch (err) {
      console.error('Error loading bets:', err)
    }
  }, [])

  const refreshAll = useCallback(async () => {
    setDataLoading(true)
    try {
      const [trans, budg, deb, inv, sav, cats, betsData] = await Promise.all([
        sheets.getTransactions(),
        sheets.getBudgets(),
        sheets.getDebts(),
        sheets.getInvestments(),
        sheets.getSavingsGoals(),
        sheets.getCategories(),
        sheets.getBets(),
      ])
      setTransactions(trans)
      setBudgets(budg)
      setDebts(deb)
      setInvestments(inv)
      setSavingsGoals(sav)
      setCategories(cats)
      setBets(betsData)
    } catch (err) {
      console.error('Error loading data:', err)
      setError('Error cargando datos. Verifica permisos de la hoja.')
    } finally {
      setDataLoading(false)
    }
  }, [])

  const signIn = useCallback(() => {
    sheets.requestAccessToken()
  }, [])

  const signOut = useCallback(() => {
    sheets.revokeToken()
    setUser(null)
    setIsSignedIn(false)
    setTransactions([])
    setBudgets([])
    setDebts([])
    setInvestments([])
    setSavingsGoals([])
    setCategories([])
    setBets([])
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return (
    <AppContext.Provider
      value={{
        user,
        isSignedIn,
        isLoading,
        signIn,
        signOut,
        transactions,
        budgets,
        debts,
        investments,
        savingsGoals,
        categories,
        bets,
        refreshAll,
        refreshTransactions,
        refreshBudgets,
        refreshDebts,
        refreshInvestments,
        refreshSavingsGoals,
        refreshBets,
        dataLoading,
        error,
        clearError,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
