import { useState } from 'react'
import { useApp, AppProvider } from './context/AppContext'
import LoginPage from './components/auth/LoginPage'
import Sidebar from './components/layout/Sidebar'
import DashboardPage from './components/pages/DashboardPage'
import TransactionsPage from './components/pages/TransactionsPage'
import BudgetsPage from './components/pages/BudgetsPage'
import DebtsPage from './components/pages/DebtsPage'
import InvestmentsPage from './components/pages/InvestmentsPage'
import SavingsPage from './components/pages/SavingsPage'
import Spinner from './components/ui/Spinner'
import type { PageKey } from './types'
import { Menu, X, AlertCircle } from 'lucide-react'
import BetsPage from './components/pages/BetsPage'

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: 'Dashboard',
  transactions: 'Transacciones',
  budgets: 'Presupuestos',
  debts: 'Deudas y Prestamos',
  investments: 'Inversiones',
  savings: 'Metas de Ahorro',
  bets: 'Apuestas Deportivas',
}

function AppContent() {
  const { isSignedIn, isLoading, dataLoading, error, clearError } = useApp()
  const [currentPage, setCurrentPage] = useState<PageKey>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-bg-primary">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-border-default border-t-accent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-muted text-sm">Cargando Storm Finance...</p>
        </div>
      </div>
    )
  }

  if (!isSignedIn) {
    return <LoginPage />
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <DashboardPage />
      case 'transactions': return <TransactionsPage />
      case 'budgets': return <BudgetsPage />
      case 'debts': return <DebtsPage />
      case 'investments': return <InvestmentsPage />
      case 'savings': return <SavingsPage />
      case 'bets': return <BetsPage />
      default: return <DashboardPage />
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-0 transition-transform duration-300 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        <Sidebar
          currentPage={currentPage}
          onNavigate={(page) => {
            setCurrentPage(page)
            setSidebarOpen(false)
          }}
        />
      </div>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-14 px-4 sm:px-8 border-b border-border-default flex items-center justify-between bg-bg-secondary/80 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-card transition-colors"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <h2 className="text-base font-semibold tracking-tight">{PAGE_TITLES[currentPage]}</h2>
          </div>
          {dataLoading && (
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <div className="w-4 h-4 border-2 border-border-default border-t-accent rounded-full animate-spin" />
              Sincronizando...
            </div>
          )}
        </header>

        {/* Error Banner */}
        {error && (
          <div className="mx-4 sm:mx-8 mt-4 p-3 rounded-lg bg-finance-red/15 text-finance-red text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} />
              {error}
            </div>
            <button onClick={clearError} className="text-finance-red/70 hover:text-finance-red">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          {dataLoading && !error ? <Spinner /> : renderPage()}
        </div>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
