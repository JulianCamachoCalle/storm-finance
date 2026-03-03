import {
  LayoutDashboard, ArrowLeftRight, Wallet, CreditCard,
  TrendingUp, Target, LogOut, Dices,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { PageKey } from '../../types'

interface SidebarProps {
  currentPage: PageKey
  onNavigate: (page: PageKey) => void
}

const navSections: { label: string; items: { key: PageKey; label: string; icon: React.ReactNode }[] }[] = [
  {
    label: 'Principal',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    ],
  },
  {
    label: 'Finanzas',
    items: [
      { key: 'transactions', label: 'Transacciones', icon: <ArrowLeftRight size={18} /> },
      { key: 'budgets', label: 'Presupuestos', icon: <Wallet size={18} /> },
      { key: 'debts', label: 'Deudas', icon: <CreditCard size={18} /> },
      { key: 'investments', label: 'Inversiones', icon: <TrendingUp size={18} /> },
      { key: 'savings', label: 'Metas de Ahorro', icon: <Target size={18} /> },
    ],
  },
  {
    label: 'Extras',
    items: [
      { key: 'bets', label: 'Apuestas', icon: <Dices size={18} /> },
    ],
  },
]

export default function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  const { user, signOut } = useApp()

  return (
    <aside className="w-64 h-full flex flex-col bg-bg-secondary border-r border-border-default shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border-default">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #3b82f6)' }}>
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-text-primary">
            Storm<span className="text-accent">Finance</span>
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {navSections.map((section) => (
          <div key={section.label}>
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-text-muted px-3 mb-2">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = currentPage === item.key
                return (
                  <button
                    key={item.key}
                    onClick={() => onNavigate(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[0.8125rem] font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-accent/12 text-accent-hover border border-accent/20'
                        : 'text-text-secondary hover:bg-bg-card hover:text-text-primary border border-transparent'
                    }`}
                  >
                    <span className={isActive ? 'text-accent' : ''}>{item.icon}</span>
                    {item.label}
                    {isActive && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-accent" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User / Sign Out */}
      <div className="p-4 border-t border-border-default">
        <div className="flex items-center gap-3 px-2 mb-3">
          {user?.imageUrl ? (
            <img src={user.imageUrl} alt={user.name} className="w-8 h-8 rounded-full ring-2 ring-border-default" />
          ) : (
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-accent"
              style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(59,130,246,0.2))' }}>
              {user?.name?.[0] || 'U'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate text-text-primary">{user?.name || 'Usuario'}</p>
            <p className="text-[0.6875rem] text-text-muted truncate">{user?.email || ''}</p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-text-muted hover:text-finance-red hover:bg-finance-red/8 transition-colors"
        >
          <LogOut size={16} />
          Cerrar sesion
        </button>
      </div>
    </aside>
  )
}
