import { useState, useMemo } from 'react'
import { Plus, Trash2, Edit3, Target, PiggyBank } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import Modal from '../ui/Modal'
import EmptyState from '../ui/EmptyState'
import { formatCurrency, formatDate } from '../../utils/helpers'
import * as sheets from '../../services/sheets'
import type { SavingsGoal } from '../../types'

export default function SavingsPage() {
  const { savingsGoals, refreshSavingsGoals } = useApp()

  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<SavingsGoal | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [form, setForm] = useState({
    nombre: '', meta: '', ahorrado: '0', fechaLimite: '',
    prioridad: 'Media' as SavingsGoal['prioridad'],
    estado: 'Activa' as SavingsGoal['estado'], notas: '',
  })

  const activeGoals = useMemo(() => savingsGoals.filter((g) => g.estado === 'Activa'), [savingsGoals])
  const completedGoals = useMemo(() => savingsGoals.filter((g) => g.estado === 'Completada'), [savingsGoals])

  const totalMeta = activeGoals.reduce((s, g) => s + g.meta, 0)
  const totalAhorrado = activeGoals.reduce((s, g) => s + g.ahorrado, 0)
  const pctTotal = totalMeta > 0 ? (totalAhorrado / totalMeta) * 100 : 0

  const openNew = () => {
    setEditItem(null)
    setForm({ nombre: '', meta: '', ahorrado: '0', fechaLimite: '', prioridad: 'Media', estado: 'Activa', notas: '' })
    setShowModal(true)
  }

  const openEdit = (g: SavingsGoal) => {
    setEditItem(g)
    setForm({
      nombre: g.nombre, meta: String(g.meta), ahorrado: String(g.ahorrado),
      fechaLimite: g.fechaLimite, prioridad: g.prioridad, estado: g.estado, notas: g.notas,
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.nombre || !form.meta) return
    setIsSaving(true)
    try {
      const data = {
        nombre: form.nombre, meta: parseFloat(form.meta) || 0, ahorrado: parseFloat(form.ahorrado) || 0,
        fechaLimite: form.fechaLimite, prioridad: form.prioridad, estado: form.estado, notas: form.notas,
      }
      if (editItem) { await sheets.updateSavingsGoal({ ...editItem, ...data }) }
      else { await sheets.addSavingsGoal(data) }
      await refreshSavingsGoals()
      setShowModal(false)
    } catch (err) { console.error(err) }
    finally { setIsSaving(false) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta meta?')) return
    try { await sheets.deleteSavingsGoal(id); await refreshSavingsGoals() } catch (err) { console.error(err) }
  }

  const priorityColor = (p: string) => {
    if (p === 'Alta') return 'bg-finance-red/15 text-finance-red'
    if (p === 'Media') return 'bg-finance-yellow/15 text-finance-yellow'
    return 'bg-finance-blue/15 text-finance-blue'
  }

  const progressColor = (pct: number) => {
    if (pct >= 100) return 'bg-finance-green'
    if (pct >= 60) return 'bg-finance-blue'
    if (pct >= 30) return 'bg-finance-yellow'
    return 'bg-accent'
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Metas de Ahorro</h2>
          <p className="text-sm text-text-muted">Sigue tu progreso hacia tus objetivos</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors">
          <Plus size={18} />
          Nueva Meta
        </button>
      </div>

      {/* Summary */}
      <div className="bg-bg-card border border-border-default rounded-xl p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-sm text-text-muted">Progreso General</p>
            <p className="text-2xl font-bold">{formatCurrency(totalAhorrado)} <span className="text-base font-normal text-text-muted">de {formatCurrency(totalMeta)}</span></p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-accent">{pctTotal.toFixed(0)}%</p>
            <p className="text-xs text-text-muted">{activeGoals.length} metas activas</p>
          </div>
        </div>
        <div className="h-3 bg-bg-input rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${Math.min(pctTotal, 100)}%` }} />
        </div>
      </div>

      {/* Active Goals */}
      {activeGoals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {activeGoals.sort((a, b) => {
            const order = { 'Alta': 0, 'Media': 1, 'Baja': 2 }
            return order[a.prioridad] - order[b.prioridad]
          }).map((g) => {
            const pct = g.meta > 0 ? (g.ahorrado / g.meta) * 100 : 0
            return (
              <div key={g.id} className="bg-bg-card border border-border-default rounded-xl p-5 hover:border-border-focus transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <PiggyBank size={18} className="text-accent" />
                    <h4 className="font-semibold">{g.nombre}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priorityColor(g.prioridad)}`}>
                      {g.prioridad}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(g)} className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-input transition-colors"><Edit3 size={14} /></button>
                    <button onClick={() => handleDelete(g.id)} className="p-1.5 rounded-md text-text-muted hover:text-finance-red hover:bg-finance-red/10 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>

                <div className="flex justify-between text-sm mb-2">
                  <span className="text-text-muted">Ahorrado: <span className="text-text-primary font-medium">{formatCurrency(g.ahorrado)}</span></span>
                  <span className="text-text-muted">Meta: <span className="text-text-primary font-medium">{formatCurrency(g.meta)}</span></span>
                </div>

                <div className="h-2.5 bg-bg-input rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${progressColor(pct)}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>

                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs font-medium text-accent">{pct.toFixed(0)}% completado</p>
                  {g.fechaLimite && (
                    <p className="text-xs text-text-muted">Fecha límite: {formatDate(g.fechaLimite)}</p>
                  )}
                </div>

                {g.notas && <p className="text-xs text-text-muted mt-2 italic">{g.notas}</p>}
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={<Target size={48} />} title="Sin metas activas" description="Crea una meta de ahorro para empezar a rastrear tu progreso"
          action={<button onClick={openNew} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium"><Plus size={16} />Crear Meta</button>}
        />
      )}

      {/* Completed Goals */}
      {completedGoals.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 text-finance-green">✅ Metas Completadas ({completedGoals.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedGoals.map((g) => (
              <div key={g.id} className="bg-bg-card border border-finance-green/20 rounded-xl p-4 opacity-80">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-finance-green">{g.nombre}</h4>
                  <button onClick={() => handleDelete(g.id)} className="p-1.5 rounded-md text-text-muted hover:text-finance-red hover:bg-finance-red/10 transition-colors"><Trash2 size={14} /></button>
                </div>
                <p className="text-sm text-text-muted mt-1">Meta: {formatCurrency(g.meta)} — Ahorrado: {formatCurrency(g.ahorrado)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Editar Meta' : 'Nueva Meta de Ahorro'}
        footer={<>
          <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-border-default text-sm text-text-secondary transition-colors">Cancelar</button>
          <button onClick={handleSave} disabled={isSaving || !form.nombre || !form.meta} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium disabled:opacity-50">
            {isSaving ? 'Guardando...' : 'Guardar'}
          </button>
        </>}
      >
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Nombre de la Meta</label>
          <input type="text" placeholder="Ej: Viaje a Europa" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Meta (S/)</label>
            <input type="number" step="0.01" min="0" value={form.meta} onChange={(e) => setForm({ ...form, meta: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Ahorrado (S/)</label>
            <input type="number" step="0.01" min="0" value={form.ahorrado} onChange={(e) => setForm({ ...form, ahorrado: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Fecha Límite</label>
            <input type="date" value={form.fechaLimite} onChange={(e) => setForm({ ...form, fechaLimite: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Prioridad</label>
            <select value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value as SavingsGoal['prioridad'] })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none">
              <option value="Alta">Alta</option>
              <option value="Media">Media</option>
              <option value="Baja">Baja</option>
            </select>
          </div>
        </div>
        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Estado</label>
          <select value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value as SavingsGoal['estado'] })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none">
            <option value="Activa">Activa</option>
            <option value="Completada">Completada</option>
            <option value="Pausada">Pausada</option>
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
