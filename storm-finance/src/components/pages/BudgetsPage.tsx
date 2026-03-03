import { useState, useMemo } from 'react'
import { Plus, Trash2, Edit3, Wallet } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import Modal from '../ui/Modal'
import EmptyState from '../ui/EmptyState'
import { formatCurrency, getCurrentMonth, getCurrentYear, getMonthName } from '../../utils/helpers'
import * as sheets from '../../services/sheets'
import type { Budget } from '../../types'

export default function BudgetsPage() {
  const { budgets, transactions, categories, refreshBudgets } = useApp()

  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<Budget | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const currentMonth = getCurrentMonth()
  const currentYear = getCurrentYear()

  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [selectedYear, setSelectedYear] = useState(currentYear)

  const [form, setForm] = useState({
    categoria: '',
    limiteMensual: '',
    mes: String(currentMonth),
    año: String(currentYear),
  })

  const monthBudgets = useMemo(() => {
    return budgets.filter((b) => b.mes === selectedMonth && b.año === selectedYear)
  }, [budgets, selectedMonth, selectedYear])

  const budgetWithSpending = useMemo(() => {
    return monthBudgets.map((b) => {
      const gastado = transactions
        .filter((t) => {
          const d = new Date(t.fecha)
          return t.tipo === 'Gasto' && t.categoria === b.categoria &&
            d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear
        })
        .reduce((s, t) => s + t.monto, 0)
      const porcentaje = b.limiteMensual > 0 ? (gastado / b.limiteMensual) * 100 : 0
      return { ...b, gastado, porcentaje }
    })
  }, [monthBudgets, transactions, selectedMonth, selectedYear])

  const totalPresupuesto = budgetWithSpending.reduce((s, b) => s + b.limiteMensual, 0)
  const totalGastado = budgetWithSpending.reduce((s, b) => s + b.gastado, 0)

  const gastoCategories = useMemo(() => categories.filter((c) => c.tipo === 'Gasto'), [categories])

  const openNew = () => {
    setEditItem(null)
    setForm({ categoria: '', limiteMensual: '', mes: String(selectedMonth), año: String(selectedYear) })
    setShowModal(true)
  }

  const openEdit = (b: Budget) => {
    setEditItem(b)
    setForm({
      categoria: b.categoria,
      limiteMensual: String(b.limiteMensual),
      mes: String(b.mes),
      año: String(b.año),
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.categoria || !form.limiteMensual) return
    setIsSaving(true)
    try {
      if (editItem) {
        await sheets.updateBudget({
          ...editItem,
          categoria: form.categoria,
          limiteMensual: parseFloat(form.limiteMensual),
          mes: parseInt(form.mes),
          año: parseInt(form.año),
        })
      } else {
        await sheets.addBudget({
          categoria: form.categoria,
          limiteMensual: parseFloat(form.limiteMensual),
          mes: parseInt(form.mes),
          año: parseInt(form.año),
        })
      }
      await refreshBudgets()
      setShowModal(false)
    } catch (err) {
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este presupuesto?')) return
    try {
      await sheets.deleteBudget(id)
      await refreshBudgets()
    } catch (err) {
      console.error(err)
    }
  }

  const getBarColor = (pct: number) => {
    if (pct >= 100) return 'bg-finance-red'
    if (pct >= 75) return 'bg-finance-yellow'
    return 'bg-finance-green'
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Presupuestos</h2>
          <p className="text-sm text-text-muted">Define límites de gasto por categoría</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors">
          <Plus size={18} />
          Nuevo Presupuesto
        </button>
      </div>

      {/* Month Selector */}
      <div className="flex gap-3 mb-6">
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
          className="px-3 py-2 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
          ))}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          className="px-3 py-2 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none"
        >
          {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Summary */}
      {budgetWithSpending.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-bg-card border border-border-default rounded-xl p-4">
            <p className="text-xs text-text-muted">Total Presupuestado</p>
            <p className="text-xl font-bold text-accent mt-1">{formatCurrency(totalPresupuesto)}</p>
          </div>
          <div className="bg-bg-card border border-border-default rounded-xl p-4">
            <p className="text-xs text-text-muted">Total Gastado</p>
            <p className="text-xl font-bold text-finance-red mt-1">{formatCurrency(totalGastado)}</p>
          </div>
          <div className="bg-bg-card border border-border-default rounded-xl p-4">
            <p className="text-xs text-text-muted">Disponible</p>
            <p className={`text-xl font-bold mt-1 ${totalPresupuesto - totalGastado >= 0 ? 'text-finance-green' : 'text-finance-red'}`}>
              {formatCurrency(totalPresupuesto - totalGastado)}
            </p>
          </div>
        </div>
      )}

      {/* Budget Cards */}
      {budgetWithSpending.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgetWithSpending.map((b) => (
            <div key={b.id} className="bg-bg-card border border-border-default rounded-xl p-5 hover:border-border-focus transition-all">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold">{b.categoria}</h4>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(b)} className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-input transition-colors">
                    <Edit3 size={14} />
                  </button>
                  <button onClick={() => handleDelete(b.id)} className="p-1.5 rounded-md text-text-muted hover:text-finance-red hover:bg-finance-red/10 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="flex justify-between text-sm mb-2">
                <span className="text-text-muted">Gastado: <span className="text-text-primary font-medium">{formatCurrency(b.gastado)}</span></span>
                <span className="text-text-muted">Límite: <span className="text-text-primary font-medium">{formatCurrency(b.limiteMensual)}</span></span>
              </div>

              <div className="h-2.5 bg-bg-input rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${getBarColor(b.porcentaje)}`}
                  style={{ width: `${Math.min(b.porcentaje, 100)}%` }}
                />
              </div>

              <p className={`text-xs mt-2 font-medium ${b.porcentaje >= 100 ? 'text-finance-red' : b.porcentaje >= 75 ? 'text-finance-yellow' : 'text-finance-green'}`}>
                {b.porcentaje.toFixed(0)}% usado
                {b.porcentaje >= 100 && ' — ¡Excedido!'}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Wallet size={48} />}
          title="Sin presupuestos"
          description={`No hay presupuestos configurados para ${getMonthName(selectedMonth)} ${selectedYear}`}
          action={
            <button onClick={openNew} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors">
              <Plus size={16} />
              Configurar Presupuesto
            </button>
          }
        />
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editItem ? 'Editar Presupuesto' : 'Nuevo Presupuesto'}
        footer={
          <>
            <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-border-default text-sm text-text-secondary hover:text-text-primary transition-colors">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={isSaving || !form.categoria || !form.limiteMensual} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium disabled:opacity-50">
              {isSaving ? 'Guardando...' : 'Guardar'}
            </button>
          </>
        }
      >
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Categoría</label>
          <select
            value={form.categoria}
            onChange={(e) => setForm({ ...form, categoria: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none"
          >
            <option value="">Seleccionar categoría</option>
            {gastoCategories.map((c) => (
              <option key={c.nombre} value={c.nombre}>{c.icono} {c.nombre}</option>
            ))}
          </select>
        </div>

        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Límite Mensual (S/)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={form.limiteMensual}
            onChange={(e) => setForm({ ...form, limiteMensual: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Mes</label>
            <select value={form.mes} onChange={(e) => setForm({ ...form, mes: e.target.value })} className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none">
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Año</label>
            <select value={form.año} onChange={(e) => setForm({ ...form, año: e.target.value })} className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none">
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
