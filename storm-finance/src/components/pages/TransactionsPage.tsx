import { useState, useMemo } from 'react'
import { Plus, Search, Trash2, Edit3, ArrowUpCircle, ArrowDownCircle, FileSpreadsheet } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import Modal from '../ui/Modal'
import EmptyState from '../ui/EmptyState'
import { formatCurrency, formatDate, getTodayISO } from '../../utils/helpers'
import * as sheets from '../../services/sheets'
import type { Transaction } from '../../types'

export default function TransactionsPage() {
  const { transactions, categories, refreshTransactions } = useApp()

  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<Transaction | null>(null)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<'Todos' | 'Ingreso' | 'Gasto'>('Todos')
  const [isSaving, setIsSaving] = useState(false)

  // Form state
  const [form, setForm] = useState({
    fecha: getTodayISO(),
    tipo: 'Gasto' as 'Ingreso' | 'Gasto',
    categoria: '',
    descripcion: '',
    monto: '',
    notas: '',
  })

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((t) => {
        if (filterType !== 'Todos' && t.tipo !== filterType) return false
        if (search) {
          const q = search.toLowerCase()
          return (
            t.descripcion.toLowerCase().includes(q) ||
            t.categoria.toLowerCase().includes(q) ||
            t.notas.toLowerCase().includes(q)
          )
        }
        return true
      })
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
  }, [transactions, filterType, search])

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => c.tipo === form.tipo)
  }, [categories, form.tipo])

  const openNew = () => {
    setEditItem(null)
    setForm({
      fecha: getTodayISO(),
      tipo: 'Gasto',
      categoria: '',
      descripcion: '',
      monto: '',
      notas: '',
    })
    setShowModal(true)
  }

  const openEdit = (t: Transaction) => {
    setEditItem(t)
    setForm({
      fecha: t.fecha,
      tipo: t.tipo,
      categoria: t.categoria,
      descripcion: t.descripcion,
      monto: String(t.monto),
      notas: t.notas,
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.fecha || !form.categoria || !form.monto) return
    setIsSaving(true)
    try {
      if (editItem) {
        await sheets.updateTransaction({
          ...editItem,
          ...form,
          monto: parseFloat(form.monto),
        })
      } else {
        await sheets.addTransaction({
          ...form,
          monto: parseFloat(form.monto),
        })
      }
      await refreshTransactions()
      setShowModal(false)
    } catch (err) {
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta transacción?')) return
    try {
      await sheets.deleteTransaction(id)
      await refreshTransactions()
    } catch (err) {
      console.error(err)
    }
  }

  const totalIngresos = filteredTransactions
    .filter((t) => t.tipo === 'Ingreso')
    .reduce((s, t) => s + t.monto, 0)

  const totalGastos = filteredTransactions
    .filter((t) => t.tipo === 'Gasto')
    .reduce((s, t) => s + t.monto, 0)

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Transacciones</h2>
          <p className="text-sm text-text-muted">Registro de ingresos y gastos</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors"
        >
          <Plus size={18} />
          Nueva Transacción
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-bg-card border border-border-default rounded-xl p-4 flex items-center gap-3">
          <ArrowUpCircle size={20} className="text-finance-green" />
          <div>
            <p className="text-xs text-text-muted">Total Ingresos</p>
            <p className="text-lg font-bold text-finance-green">{formatCurrency(totalIngresos)}</p>
          </div>
        </div>
        <div className="bg-bg-card border border-border-default rounded-xl p-4 flex items-center gap-3">
          <ArrowDownCircle size={20} className="text-finance-red" />
          <div>
            <p className="text-xs text-text-muted">Total Gastos</p>
            <p className="text-lg font-bold text-finance-red">{formatCurrency(totalGastos)}</p>
          </div>
        </div>
        <div className="bg-bg-card border border-border-default rounded-xl p-4 flex items-center gap-3">
          <FileSpreadsheet size={20} className="text-accent" />
          <div>
            <p className="text-xs text-text-muted">Transacciones</p>
            <p className="text-lg font-bold">{filteredTransactions.length}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Buscar transacciones..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus outline-none transition-colors"
          />
        </div>
        <div className="flex gap-1 p-1 bg-bg-input rounded-lg">
          {(['Todos', 'Ingreso', 'Gasto'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                filterType === type
                  ? 'bg-bg-card text-text-primary shadow-sm'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filteredTransactions.length > 0 ? (
        <div className="bg-bg-card border border-border-default rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-border-default">
                    Fecha
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-border-default">
                    Tipo
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-border-default">
                    Categoría
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-border-default">
                    Descripción
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-border-default">
                    Monto
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-border-default">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-bg-card-hover transition-colors">
                    <td className="px-4 py-3.5 text-sm">{formatDate(t.fecha)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        t.tipo === 'Ingreso'
                          ? 'bg-finance-green/15 text-finance-green'
                          : 'bg-finance-red/15 text-finance-red'
                      }`}>
                        {t.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm">{t.categoria}</td>
                    <td className="px-4 py-3.5 text-sm text-text-secondary">{t.descripcion}</td>
                    <td className={`px-4 py-3.5 text-sm font-semibold text-right ${
                      t.tipo === 'Ingreso' ? 'text-finance-green' : 'text-finance-red'
                    }`}>
                      {t.tipo === 'Ingreso' ? '+' : '-'}{formatCurrency(t.monto)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(t)}
                          className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-input transition-colors"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(t.id)}
                          className="p-2 rounded-lg text-text-muted hover:text-finance-red hover:bg-finance-red/10 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<FileSpreadsheet size={48} />}
          title="Sin transacciones"
          description="Registra tu primer ingreso o gasto para empezar a rastrear tus finanzas"
          action={
            <button
              onClick={openNew}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors"
            >
              <Plus size={16} />
              Agregar Transacción
            </button>
          }
        />
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editItem ? 'Editar Transacción' : 'Nueva Transacción'}
        footer={
          <>
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 rounded-lg border border-border-default text-sm text-text-secondary hover:text-text-primary hover:bg-bg-card transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || !form.fecha || !form.categoria || !form.monto}
              className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isSaving ? 'Guardando...' : editItem ? 'Actualizar' : 'Guardar'}
            </button>
          </>
        }
      >
        {/* Type Toggle */}
        <div className="flex gap-1 p-1 bg-bg-input rounded-lg mb-4">
          {(['Ingreso', 'Gasto'] as const).map((tipo) => (
            <button
              key={tipo}
              onClick={() => setForm({ ...form, tipo, categoria: '' })}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                form.tipo === tipo
                  ? tipo === 'Ingreso'
                    ? 'bg-finance-green/20 text-finance-green shadow-sm'
                    : 'bg-finance-red/20 text-finance-red shadow-sm'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {tipo}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Fecha</label>
            <input
              type="date"
              value={form.fecha}
              onChange={(e) => setForm({ ...form, fecha: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Monto (S/)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={form.monto}
              onChange={(e) => setForm({ ...form, monto: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Categoría</label>
          <select
            value={form.categoria}
            onChange={(e) => setForm({ ...form, categoria: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
          >
            <option value="">Seleccionar categoría</option>
            {filteredCategories.map((c) => (
              <option key={c.nombre} value={c.nombre}>
                {c.icono} {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Descripción</label>
          <input
            type="text"
            placeholder="Ej: Almuerzo en restaurante"
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus outline-none transition-colors"
          />
        </div>

        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Notas (opcional)</label>
          <textarea
            rows={2}
            placeholder="Notas adicionales..."
            value={form.notas}
            onChange={(e) => setForm({ ...form, notas: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus outline-none transition-colors resize-none"
          />
        </div>
      </Modal>
    </div>
  )
}
