import { useState, useMemo } from 'react'
import { Plus, Trash2, Edit3, TrendingUp } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import Modal from '../ui/Modal'
import EmptyState from '../ui/EmptyState'
import { formatCurrency, formatDate, formatPercent, getTodayISO } from '../../utils/helpers'
import * as sheets from '../../services/sheets'
import type { Investment } from '../../types'

const INVESTMENT_TYPES = [
  'Acciones', 'Bonos', 'Fondos Mutuos', 'ETF', 'Criptomonedas',
  'Bienes Raíces', 'Depósito a Plazo', 'Negocio', 'Otro',
]

export default function InvestmentsPage() {
  const { investments, refreshInvestments } = useApp()

  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<Investment | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState<'Todas' | 'Activa' | 'Vendida' | 'Pausada'>('Todas')

  const [form, setForm] = useState({
    nombre: '', tipo: '', montoInvertido: '', valorActual: '',
    fechaInicio: getTodayISO(), rendimiento: '', estado: 'Activa' as Investment['estado'], notas: '',
  })

  const filteredInvestments = useMemo(() => {
    if (filterStatus === 'Todas') return investments
    return investments.filter((i) => i.estado === filterStatus)
  }, [investments, filterStatus])

  const totalInvertido = investments.filter((i) => i.estado === 'Activa').reduce((s, i) => s + i.montoInvertido, 0)
  const totalActual = investments.filter((i) => i.estado === 'Activa').reduce((s, i) => s + i.valorActual, 0)
  const rendimientoTotal = totalInvertido > 0 ? ((totalActual - totalInvertido) / totalInvertido) * 100 : 0

  const openNew = () => {
    setEditItem(null)
    setForm({ nombre: '', tipo: '', montoInvertido: '', valorActual: '', fechaInicio: getTodayISO(), rendimiento: '0', estado: 'Activa', notas: '' })
    setShowModal(true)
  }

  const openEdit = (inv: Investment) => {
    setEditItem(inv)
    setForm({
      nombre: inv.nombre, tipo: inv.tipo, montoInvertido: String(inv.montoInvertido),
      valorActual: String(inv.valorActual), fechaInicio: inv.fechaInicio,
      rendimiento: String(inv.rendimiento), estado: inv.estado, notas: inv.notas,
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.nombre || !form.montoInvertido) return
    setIsSaving(true)
    try {
      const montoInv = parseFloat(form.montoInvertido) || 0
      const valorAct = parseFloat(form.valorActual) || montoInv
      const rend = montoInv > 0 ? ((valorAct - montoInv) / montoInv) * 100 : 0
      const data = {
        nombre: form.nombre, tipo: form.tipo, montoInvertido: montoInv,
        valorActual: valorAct, fechaInicio: form.fechaInicio,
        rendimiento: parseFloat(rend.toFixed(2)), estado: form.estado, notas: form.notas,
      }
      if (editItem) { await sheets.updateInvestment({ ...editItem, ...data }) }
      else { await sheets.addInvestment(data) }
      await refreshInvestments()
      setShowModal(false)
    } catch (err) { console.error(err) }
    finally { setIsSaving(false) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta inversión?')) return
    try { await sheets.deleteInvestment(id); await refreshInvestments() } catch (err) { console.error(err) }
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Inversiones</h2>
          <p className="text-sm text-text-muted">Portafolio y rendimientos</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors">
          <Plus size={18} />
          Nueva Inversión
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-bg-card border border-border-default rounded-xl p-4">
          <p className="text-xs text-text-muted">Total Invertido</p>
          <p className="text-xl font-bold text-accent mt-1">{formatCurrency(totalInvertido)}</p>
        </div>
        <div className="bg-bg-card border border-border-default rounded-xl p-4">
          <p className="text-xs text-text-muted">Valor Actual</p>
          <p className="text-xl font-bold text-finance-purple mt-1">{formatCurrency(totalActual)}</p>
        </div>
        <div className="bg-bg-card border border-border-default rounded-xl p-4">
          <p className="text-xs text-text-muted">Rendimiento Total</p>
          <p className={`text-xl font-bold mt-1 ${rendimientoTotal >= 0 ? 'text-finance-green' : 'text-finance-red'}`}>
            {formatPercent(rendimientoTotal)}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 p-1 bg-bg-input rounded-lg mb-6">
        {(['Todas', 'Activa', 'Vendida', 'Pausada'] as const).map((f) => (
          <button key={f} onClick={() => setFilterStatus(f)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${filterStatus === f ? 'bg-bg-card text-text-primary shadow-sm' : 'text-text-muted hover:text-text-secondary'}`}>
            {f}
          </button>
        ))}
      </div>

      {/* Cards */}
      {filteredInvestments.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredInvestments.map((inv) => {
            const gain = inv.valorActual - inv.montoInvertido
            const rend = inv.montoInvertido > 0 ? (gain / inv.montoInvertido) * 100 : 0
            return (
              <div key={inv.id} className="bg-bg-card border border-border-default rounded-xl p-5 hover:border-border-focus transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold">{inv.nombre}</h4>
                    <span className="text-xs text-text-muted">{inv.tipo}</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(inv)} className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-input transition-colors"><Edit3 size={14} /></button>
                    <button onClick={() => handleDelete(inv.id)} className="p-1.5 rounded-md text-text-muted hover:text-finance-red hover:bg-finance-red/10 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-text-muted">Invertido</span>
                    <span className="font-medium">{formatCurrency(inv.montoInvertido)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Valor Actual</span>
                    <span className="font-medium">{formatCurrency(inv.valorActual)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-border-default">
                    <span className="text-text-muted">Ganancia/Pérdida</span>
                    <span className={`font-semibold ${gain >= 0 ? 'text-finance-green' : 'text-finance-red'}`}>
                      {gain >= 0 ? '+' : ''}{formatCurrency(gain)} ({formatPercent(rend)})
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-border-default">
                  <span className="text-xs text-text-muted">Desde {formatDate(inv.fechaInicio)}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    inv.estado === 'Activa' ? 'bg-finance-green/15 text-finance-green' :
                    inv.estado === 'Vendida' ? 'bg-finance-blue/15 text-finance-blue' :
                    'bg-text-muted/15 text-text-muted'
                  }`}>{inv.estado}</span>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={<TrendingUp size={48} />} title="Sin inversiones" description="Registra tus inversiones para hacer seguimiento"
          action={<button onClick={openNew} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium"><Plus size={16} />Agregar Inversión</button>}
        />
      )}

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Editar Inversión' : 'Nueva Inversión'}
        footer={<>
          <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-border-default text-sm text-text-secondary transition-colors">Cancelar</button>
          <button onClick={handleSave} disabled={isSaving || !form.nombre || !form.montoInvertido} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium disabled:opacity-50">
            {isSaving ? 'Guardando...' : 'Guardar'}
          </button>
        </>}
      >
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Nombre</label>
          <input type="text" placeholder="Ej: Apple Inc." value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
        </div>
        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Tipo</label>
          <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none">
            <option value="">Seleccionar tipo</option>
            {INVESTMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Monto Invertido (S/)</label>
            <input type="number" step="0.01" min="0" value={form.montoInvertido} onChange={(e) => setForm({ ...form, montoInvertido: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Valor Actual (S/)</label>
            <input type="number" step="0.01" min="0" value={form.valorActual} onChange={(e) => setForm({ ...form, valorActual: e.target.value })}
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
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Estado</label>
            <select value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value as Investment['estado'] })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none">
              <option value="Activa">Activa</option>
              <option value="Vendida">Vendida</option>
              <option value="Pausada">Pausada</option>
            </select>
          </div>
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
