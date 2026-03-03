import { useMemo, useState } from 'react'
import {
  TrendingUp, TrendingDown, DollarSign, CreditCard, PiggyBank, RefreshCw,
  Calendar, Dices,
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts'
import { useApp } from '../../context/AppContext'
import StatCard from '../ui/StatCard'
import { formatCurrency, getMonthName } from '../../utils/helpers'

const CHART_COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#ef4444', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899']

function getMonthOptions() {
  const months: { label: string; value: number }[] = []
  for (let i = 1; i <= 12; i++) {
    months.push({ label: getMonthName(i), value: i })
  }
  return months
}

function getYearOptions() {
  const currentYear = new Date().getFullYear()
  const years: number[] = []
  for (let y = currentYear - 3; y <= currentYear + 1; y++) years.push(y)
  return years
}

export default function DashboardPage() {
  const {
    transactions, budgets, debts, investments, savingsGoals, bets,
    refreshAll, dataLoading,
  } = useApp()

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  const stats = useMemo(() => {
    const monthTransactions = transactions.filter((t) => {
      const d = new Date(t.fecha)
      return d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear
    })

    const ingresos = monthTransactions
      .filter((t) => t.tipo === 'Ingreso')
      .reduce((sum, t) => sum + t.monto, 0)

    const gastos = monthTransactions
      .filter((t) => t.tipo === 'Gasto')
      .reduce((sum, t) => sum + t.monto, 0)

    const balance = ingresos - gastos

    const totalDeuda = debts
      .filter((d) => d.estado === 'Activa')
      .reduce((sum, d) => sum + d.montoTotal - d.montoPagado, 0)

    const totalInversiones = investments
      .filter((i) => i.estado === 'Activa')
      .reduce((sum, i) => sum + i.valorActual, 0)

    const totalAhorrado = savingsGoals
      .filter((g) => g.estado === 'Activa')
      .reduce((sum, g) => sum + g.ahorrado, 0)

    const totalMetaAhorro = savingsGoals
      .filter((g) => g.estado === 'Activa')
      .reduce((sum, g) => sum + g.meta, 0)

    const betsProfit = bets
      .filter((b) => b.estado === 'Ganada')
      .reduce((s, b) => s + b.ganancia, 0) -
      bets
      .filter((b) => b.estado === 'Perdida')
      .reduce((s, b) => s + b.montoApostado, 0)

    return { ingresos, gastos, balance, totalDeuda, totalInversiones, totalAhorrado, totalMetaAhorro, betsProfit }
  }, [transactions, debts, investments, savingsGoals, bets, selectedMonth, selectedYear])

  // Chart: Gastos por categoria
  const gastosPorCategoria = useMemo(() => {
    const monthGastos = transactions.filter((t) => {
      const d = new Date(t.fecha)
      return t.tipo === 'Gasto' && d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear
    })
    const grouped: Record<string, number> = {}
    monthGastos.forEach((t) => {
      grouped[t.categoria] = (grouped[t.categoria] || 0) + t.monto
    })
    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  }, [transactions, selectedMonth, selectedYear])

  // Chart: Tendencia ultimos 6 meses
  const tendencia = useMemo(() => {
    const months: { name: string; ingresos: number; gastos: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date(selectedYear, selectedMonth - 1 - i, 1)
      const m = date.getMonth() + 1
      const y = date.getFullYear()
      const monthTrans = transactions.filter((t) => {
        const d = new Date(t.fecha)
        return d.getMonth() + 1 === m && d.getFullYear() === y
      })
      months.push({
        name: getMonthName(m).substring(0, 3),
        ingresos: monthTrans.filter((t) => t.tipo === 'Ingreso').reduce((s, t) => s + t.monto, 0),
        gastos: monthTrans.filter((t) => t.tipo === 'Gasto').reduce((s, t) => s + t.monto, 0),
      })
    }
    return months
  }, [transactions, selectedMonth, selectedYear])

  // Chart: Presupuesto vs Gasto real
  const presupuestoComparison = useMemo(() => {
    const monthBudgets = budgets.filter((b) => b.mes === selectedMonth && b.año === selectedYear)
    return monthBudgets.map((b) => {
      const gasto = transactions
        .filter((t) => {
          const d = new Date(t.fecha)
          return t.tipo === 'Gasto' && t.categoria === b.categoria &&
            d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear
        })
        .reduce((s, t) => s + t.monto, 0)
      return {
        name: b.categoria.length > 12 ? b.categoria.substring(0, 12) + '..' : b.categoria,
        presupuesto: b.limiteMensual,
        gasto,
      }
    })
  }, [budgets, transactions, selectedMonth, selectedYear])

  // Recent transactions
  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
      .slice(0, 6)
  }, [transactions])

  const tooltipStyle = {
    background: '#111631',
    border: '1px solid #1a2248',
    borderRadius: '10px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  }

  return (
    <div>
      {/* Header + Date Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-sm text-text-muted">
            Resumen de {getMonthName(selectedMonth)} {selectedYear}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Date Filters */}
          <div className="flex items-center gap-2 p-1 bg-bg-input rounded-lg border border-border-default">
            <Calendar size={14} className="text-text-muted ml-2" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-transparent border-none text-sm text-text-primary outline-none cursor-pointer pr-6"
            >
              {getMonthOptions().map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-transparent border-none text-sm text-text-primary outline-none cursor-pointer pr-6"
            >
              {getYearOptions().map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button
            onClick={refreshAll}
            disabled={dataLoading}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-card border border-border-default text-sm text-text-secondary hover:text-text-primary hover:border-accent/30 transition-all disabled:opacity-50"
          >
            <RefreshCw size={14} className={dataLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard
          icon={<TrendingUp size={20} />}
          label="Ingresos"
          value={formatCurrency(stats.ingresos)}
          colorClass="green"
        />
        <StatCard
          icon={<TrendingDown size={20} />}
          label="Gastos"
          value={formatCurrency(stats.gastos)}
          colorClass="red"
        />
        <StatCard
          icon={<DollarSign size={20} />}
          label="Balance"
          value={formatCurrency(stats.balance)}
          changeType={stats.balance >= 0 ? 'positive' : 'negative'}
          change={stats.balance >= 0 ? 'Superavit' : 'Deficit'}
          colorClass={stats.balance >= 0 ? 'blue' : 'red'}
        />
        <StatCard
          icon={<CreditCard size={20} />}
          label="Deuda Activa"
          value={formatCurrency(stats.totalDeuda)}
          colorClass="yellow"
        />
        <StatCard
          icon={<TrendingUp size={20} />}
          label="Inversiones"
          value={formatCurrency(stats.totalInversiones)}
          colorClass="purple"
        />
        <StatCard
          icon={<PiggyBank size={20} />}
          label="Ahorros"
          value={formatCurrency(stats.totalAhorrado)}
          change={stats.totalMetaAhorro > 0 ? `${((stats.totalAhorrado / stats.totalMetaAhorro) * 100).toFixed(0)}% de la meta` : undefined}
          changeType="positive"
          colorClass="cyan"
        />
        <StatCard
          icon={<Dices size={20} />}
          label="P/L Apuestas"
          value={formatCurrency(stats.betsProfit)}
          changeType={stats.betsProfit >= 0 ? 'positive' : 'negative'}
          colorClass={stats.betsProfit >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Trend Chart */}
        <div className="glass-card rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4 text-text-secondary">Tendencia (6 meses)</h3>
          {tendencia.some((m) => m.ingresos > 0 || m.gastos > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={tendencia}>
                <defs>
                  <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorGastos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2248" />
                <XAxis dataKey="name" stroke="#4b5280" fontSize={11} />
                <YAxis stroke="#4b5280" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#eef0ff' }} />
                <Area type="monotone" dataKey="ingresos" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorIngresos)" />
                <Area type="monotone" dataKey="gastos" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorGastos)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-55 text-text-muted text-sm">
              Sin datos suficientes
            </div>
          )}
        </div>

        {/* Pie Chart */}
        <div className="glass-card rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4 text-text-secondary">Gastos por Categoria</h3>
          {gastosPorCategoria.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={220}>
                <PieChart>
                  <Pie
                    data={gastosPorCategoria}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={45}
                    dataKey="value"
                    stroke="#111631"
                    strokeWidth={2}
                  >
                    {gastosPorCategoria.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number | undefined) => value !== undefined ? formatCurrency(value) : ''} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {gastosPorCategoria.slice(0, 6).map((item, i) => (
                  <div key={item.name} className="flex items-center gap-2 text-xs">
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                    />
                    <span className="text-text-secondary truncate flex-1">{item.name}</span>
                    <span className="font-medium font-mono text-[0.6875rem]">{formatCurrency(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-55 text-text-muted text-sm">
              Sin gastos este mes
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Budget vs Actual */}
        <div className="glass-card rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4 text-text-secondary">Presupuesto vs Real</h3>
          {presupuestoComparison.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={presupuestoComparison} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2248" />
                <XAxis type="number" stroke="#4b5280" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#4b5280" fontSize={11} width={80} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number | undefined) => value !== undefined ? formatCurrency(value) : ''} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="presupuesto" fill="#7c3aed" radius={[0, 4, 4, 0]} />
                <Bar dataKey="gasto" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-55 text-text-muted text-sm">
              Configura presupuestos para ver la comparacion
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="glass-card rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4 text-text-secondary">Ultimas Transacciones</h3>
          {recentTransactions.length > 0 ? (
            <div className="space-y-2">
              {recentTransactions.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2 border-b border-border-default/50 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{t.descripcion || t.categoria}</p>
                    <p className="text-[0.6875rem] text-text-muted">{t.categoria} / {t.fecha}</p>
                  </div>
                  <span className={`text-sm font-semibold font-mono ${
                    t.tipo === 'Ingreso' ? 'text-finance-green' : 'text-finance-red'
                  }`}>
                    {t.tipo === 'Ingreso' ? '+' : '-'}{formatCurrency(t.monto)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-55 text-text-muted text-sm">
              Sin transacciones registradas
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
