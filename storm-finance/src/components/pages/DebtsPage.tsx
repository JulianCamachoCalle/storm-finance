import { useState, useMemo } from 'react'
import { Plus, Trash2, Edit3, CreditCard } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import Modal from '../ui/Modal'
import EmptyState from '../ui/EmptyState'
import { formatCurrency, formatDate, getTodayISO } from '../../utils/helpers'
import * as sheets from '../../services/sheets'
import type { Debt } from '../../types'

export default function DebtsPage() {
  const { debts, refreshDebts } = useApp()

  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<Debt | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState<'Todas' | 'Activa' | 'Pagada' | 'Pausada'>('Todas')

  const [form, setForm] = useState({
    nombre: '', montoTotal: '', montoPagado: '', tasaInteres: '',
    cuotaMensual: '', fechaInicio: getTodayISO(), fechaVencimiento: '',
    estado: 'Activa' as Debt['estado'], notas: '',
  })

  const filteredDebts = useMemo(() => {
    if (filterStatus === 'Todas') return debts
    return debts.filter((d) => d.estado === filterStatus)
  }, [debts, filterStatus])

  const totalDeuda = debts.filter((d) => d.estado === 'Activa').reduce((s, d) => s + d.montoTotal, 0)
  const totalPagado = debts.filter((d) => d.estado === 'Activa').reduce((s, d) => s + d.montoPagado, 0)
  const cuotaMensualTotal = debts.filter((d) => d.estado === 'Activa').reduce((s, d) => s + d.cuotaMensual, 0)

  const openNew = () => {
    setEditItem(null)
    setForm({ nombre: '', montoTotal: '', montoPagado: '0', tasaInteres: '', cuotaMensual: '', fechaInicio: getTodayISO(), fechaVencimiento: '', estado: 'Activa', notas: '' })
    setShowModal(true)
  }

  const openEdit = (d: Debt) => {
    setEditItem(d)
    setForm({
      nombre: d.nombre, montoTotal: String(d.montoTotal), montoPagado: String(d.montoPagado),
      tasaInteres: String(d.tasaInteres), cuotaMensual: String(d.cuotaMensual),
      fechaInicio: d.fechaInicio, fechaVencimiento: d.fechaVencimiento,
      estado: d.estado, notas: d.notas,
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.nombre || !form.montoTotal) return
    setIsSaving(true)
    try {
      const data = {
        nombre: form.nombre, montoTotal: parseFloat(form.montoTotal) || 0,
        montoPagado: parseFloat(form.montoPagado) || 0, tasaInteres: parseFloat(form.tasaInteres) || 0,
        cuotaMensual: parseFloat(form.cuotaMensual) || 0, fechaInicio: form.fechaInicio,
        fechaVencimiento: form.fechaVencimiento, estado: form.estado, notas: form.notas,
      }
      if (editItem) {
        await sheets.updateDebt({ ...editItem, ...data })
      } else {
        await sheets.addDebt(data)
      }
      await refreshDebts()
      setShowModal(false)
    } catch (err) { console.error(err) }
    finally { setIsSaving(false) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta deuda?')) return
    try { await sheets.deleteDebt(id); await refreshDebts() } catch (err) { console.error(err) }
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Deudas y Préstamos</h2>
          <p className="text-sm text-text-muted">Controla tus obligaciones financieras</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors">
          <Plus size={18} />
          Nueva Deuda
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-bg-card border border-border-default rounded-xl p-4">
          <p className="text-xs text-text-muted">Deuda Total</p>
          <p className="text-xl font-bold text-finance-red mt-1">{formatCurrency(totalDeuda)}</p>
        </div>
        <div className="bg-bg-card border border-border-default rounded-xl p-4">
          <p className="text-xs text-text-muted">Total Pagado</p>
          <p className="text-xl font-bold text-finance-green mt-1">{formatCurrency(totalPagado)}</p>
        </div>
        <div className="bg-bg-card border border-border-default rounded-xl p-4">
          <p className="text-xs text-text-muted">Cuota Mensual Total</p>
          <p className="text-xl font-bold text-finance-yellow mt-1">{formatCurrency(cuotaMensualTotal)}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 p-1 bg-bg-input rounded-lg mb-6">
        {(['Todas', 'Activa', 'Pagada', 'Pausada'] as const).map((f) => (
          <button key={f} onClick={() => setFilterStatus(f)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${filterStatus === f ? 'bg-bg-card text-text-primary shadow-sm' : 'text-text-muted hover:text-text-secondary'}`}>
            {f}
          </button>
        ))}
      </div>

      {/* Debt Cards */}
      {filteredDebts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDebts.map((d) => {
            const pct = d.montoTotal > 0 ? (d.montoPagado / d.montoTotal) * 100 : 0
            return (
              <div key={d.id} className="bg-bg-card border border-border-default rounded-xl p-5 hover:border-border-focus transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">{d.nombre}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      d.estado === 'Activa' ? 'bg-finance-yellow/15 text-finance-yellow' :
                      d.estado === 'Pagada' ? 'bg-finance-green/15 text-finance-green' :
                      'bg-text-muted/15 text-text-muted'
                    }`}>{d.estado}</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(d)} className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-input transition-colors"><Edit3 size={14} /></button>
                    <button onClick={() => handleDelete(d.id)} className="p-1.5 rounded-md text-text-muted hover:text-finance-red hover:bg-finance-red/10 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-y-2 text-sm mb-3">
                  <div><span className="text-text-muted">Monto: </span><span className="font-medium">{formatCurrency(d.montoTotal)}</span></div>
                  <div><span className="text-text-muted">Pagado: </span><span className="font-medium text-finance-green">{formatCurrency(d.montoPagado)}</span></div>
                  <div><span className="text-text-muted">Cuota: </span><span className="font-medium">{formatCurrency(d.cuotaMensual)}</span></div>
                  <div><span className="text-text-muted">Tasa: </span><span className="font-medium">{d.tasaInteres}%</span></div>
                  {d.fechaVencimiento && <div className="col-span-2"><span className="text-text-muted">Vence: </span><span className="font-medium">{formatDate(d.fechaVencimiento)}</span></div>}
                </div>

                <div className="h-2 bg-bg-input rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-finance-green transition-all duration-500" style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                <p className="text-xs text-text-muted mt-1.5">{pct.toFixed(0)}% pagado — Pendiente: {formatCurrency(d.montoTotal - d.montoPagado)}</p>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={<CreditCard size={48} />} title="Sin deudas" description="¡Excelente! No tienes deudas registradas"
          action={<button onClick={openNew} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium"><Plus size={16} />Agregar Deuda</button>}
        />
      )}

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Editar Deuda' : 'Nueva Deuda'}
        footer={<>
          <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-border-default text-sm text-text-secondary hover:text-text-primary transition-colors">Cancelar</button>
          <button onClick={handleSave} disabled={isSaving || !form.nombre || !form.montoTotal} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium disabled:opacity-50">
            {isSaving ? 'Guardando...' : 'Guardar'}
          </button>
        </>}
      >
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Nombre</label>
          <input type="text" placeholder="Ej: Préstamo bancario" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Monto Total (S/)</label>
            <input type="number" step="0.01" min="0" value={form.montoTotal} onChange={(e) => setForm({ ...form, montoTotal: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Monto Pagado (S/)</label>
            <input type="number" step="0.01" min="0" value={form.montoPagado} onChange={(e) => setForm({ ...form, montoPagado: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Tasa Interés (%)</label>
            <input type="number" step="0.01" min="0" value={form.tasaInteres} onChange={(e) => setForm({ ...form, tasaInteres: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Cuota Mensual (S/)</label>
            <input type="number" step="0.01" min="0" value={form.cuotaMensual} onChange={(e) => setForm({ ...form, cuotaMensual: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Fecha Inicio</label>
            <input type="date" value={form.fechaInicio} onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Fecha Vencimiento</label>
            <input type="date" value={form.fechaVencimiento} onChange={(e) => setForm({ ...form, fechaVencimiento: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
        </div>
        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Estado</label>
          <select value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value as Debt['estado'] })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none">
            <option value="Activa">Activa</option>
            <option value="Pausada">Pausada</option>
            <option value="Pagada">Pagada</option>
          </select>
        </div>
        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Notas</label>
          <textarea rows={2} value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} placeholder="Notas adicionales..."
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none resize-none" />
        </div>
      </Modal>
    </div>
  )
}
