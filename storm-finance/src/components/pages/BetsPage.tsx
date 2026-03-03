import { useState, useMemo } from 'react'
import {
  Plus, Trash2, Edit3, Dices, Search,
  TrendingUp, TrendingDown, Clock, Ban,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import Modal from '../ui/Modal'
import EmptyState from '../ui/EmptyState'
import { formatCurrency, formatDate, getTodayISO } from '../../utils/helpers'
import * as sheets from '../../services/sheets'
import type { Bet } from '../../types'

const DEPORTES = [
  'Futbol', 'Basquetbol', 'Tenis', 'Beisbol', 'MMA/UFC',
  'Boxeo', 'eSports', 'Futbol Americano', 'Hockey', 'Otro',
]

const CASAS = [
  'Betano', 'Bet365', '1xBet', 'Betsson', 'William Hill',
  'Pinnacle', 'Stake', 'Otro',
]

const ESTADO_CONFIG: Record<Bet['estado'], { color: string; icon: React.ReactNode }> = {
  Pendiente: { color: 'text-finance-yellow bg-finance-yellow/12', icon: <Clock size={14} /> },
  Ganada: { color: 'text-finance-green bg-finance-green/12', icon: <TrendingUp size={14} /> },
  Perdida: { color: 'text-finance-red bg-finance-red/12', icon: <TrendingDown size={14} /> },
  Nula: { color: 'text-text-muted bg-bg-input', icon: <Ban size={14} /> },
}

export default function BetsPage() {
  const { bets, refreshBets } = useApp()

  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<Bet | null>(null)
  const [search, setSearch] = useState('')
  const [filterEstado, setFilterEstado] = useState<'Todos' | Bet['estado']>('Todos')
  const [isSaving, setIsSaving] = useState(false)

  const [form, setForm] = useState({
    fecha: getTodayISO(),
    deporte: '',
    evento: '',
    seleccion: '',
    cuota: '',
    montoApostado: '',
    ganancia: '0',
    estado: 'Pendiente' as Bet['estado'],
    casa: '',
    notas: '',
  })

  const filtered = useMemo(() => {
    return bets
      .filter((b) => {
        if (filterEstado !== 'Todos' && b.estado !== filterEstado) return false
        if (search) {
          const q = search.toLowerCase()
          return (
            b.evento.toLowerCase().includes(q) ||
            b.deporte.toLowerCase().includes(q) ||
            b.seleccion.toLowerCase().includes(q) ||
            b.casa.toLowerCase().includes(q)
          )
        }
        return true
      })
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
  }, [bets, filterEstado, search])

  const stats = useMemo(() => {
    const totalApostado = bets.reduce((s, b) => s + b.montoApostado, 0)
    const totalGanancia = bets
      .filter((b) => b.estado === 'Ganada')
      .reduce((s, b) => s + b.ganancia, 0)
    const totalPerdido = bets
      .filter((b) => b.estado === 'Perdida')
      .reduce((s, b) => s + b.montoApostado, 0)
    const pendientes = bets.filter((b) => b.estado === 'Pendiente').length
    const ganadas = bets.filter((b) => b.estado === 'Ganada').length
    const perdidas = bets.filter((b) => b.estado === 'Perdida').length
    const totalResueltas = ganadas + perdidas
    const winRate = totalResueltas > 0 ? ((ganadas / totalResueltas) * 100) : 0
    const roi = totalApostado > 0
      ? (((totalGanancia - totalPerdido) / totalApostado) * 100)
      : 0

    return { totalApostado, totalGanancia, totalPerdido, pendientes, ganadas, perdidas, winRate, roi }
  }, [bets])

  const openNew = () => {
    setEditItem(null)
    setForm({
      fecha: getTodayISO(),
      deporte: '',
      evento: '',
      seleccion: '',
      cuota: '',
      montoApostado: '',
      ganancia: '0',
      estado: 'Pendiente',
      casa: '',
      notas: '',
    })
    setShowModal(true)
  }

  const openEdit = (b: Bet) => {
    setEditItem(b)
    setForm({
      fecha: b.fecha,
      deporte: b.deporte,
      evento: b.evento,
      seleccion: b.seleccion,
      cuota: String(b.cuota),
      montoApostado: String(b.montoApostado),
      ganancia: String(b.ganancia),
      estado: b.estado,
      casa: b.casa,
      notas: b.notas,
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.fecha || !form.evento || !form.cuota || !form.montoApostado) return
    setIsSaving(true)
    try {
      const data = {
        ...form,
        cuota: parseFloat(form.cuota),
        montoApostado: parseFloat(form.montoApostado),
        ganancia: parseFloat(form.ganancia),
      }
      if (editItem) {
        await sheets.updateBet({ ...editItem, ...data })
      } else {
        await sheets.addBet(data)
      }
      await refreshBets()
      setShowModal(false)
    } catch (err) {
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminar esta apuesta?')) return
    try {
      await sheets.deleteBet(id)
      await refreshBets()
    } catch (err) {
      console.error(err)
    }
  }

  // Auto-calculate potential gain when cuota / montoApostado changes
  const potentialGain = useMemo(() => {
    const cuota = parseFloat(form.cuota) || 0
    const monto = parseFloat(form.montoApostado) || 0
    return cuota * monto
  }, [form.cuota, form.montoApostado])

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Apuestas Deportivas</h2>
          <p className="text-sm text-text-muted">Seguimiento y analisis de apuestas</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-white text-sm font-medium transition-all"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #3b82f6)' }}
        >
          <Plus size={18} />
          Nueva Apuesta
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="glass-card rounded-xl p-4 stat-card-shine">
          <p className="text-[0.6875rem] text-text-muted font-medium mb-1">Total Apostado</p>
          <p className="text-xl font-bold">{formatCurrency(stats.totalApostado)}</p>
        </div>
        <div className="glass-card rounded-xl p-4 stat-card-shine">
          <p className="text-[0.6875rem] text-text-muted font-medium mb-1">Ganancias</p>
          <p className="text-xl font-bold text-finance-green">{formatCurrency(stats.totalGanancia)}</p>
        </div>
        <div className="glass-card rounded-xl p-4 stat-card-shine">
          <p className="text-[0.6875rem] text-text-muted font-medium mb-1">Win Rate</p>
          <p className="text-xl font-bold">{stats.winRate.toFixed(1)}%</p>
          <p className="text-[0.625rem] text-text-muted">{stats.ganadas}W - {stats.perdidas}L</p>
        </div>
        <div className="glass-card rounded-xl p-4 stat-card-shine">
          <p className="text-[0.6875rem] text-text-muted font-medium mb-1">ROI</p>
          <p className={`text-xl font-bold ${stats.roi >= 0 ? 'text-finance-green' : 'text-finance-red'}`}>
            {stats.roi >= 0 ? '+' : ''}{stats.roi.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Buscar eventos, deportes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus outline-none transition-colors"
          />
        </div>
        <div className="flex gap-1 p-1 bg-bg-input rounded-lg">
          {(['Todos', 'Pendiente', 'Ganada', 'Perdida', 'Nula'] as const).map((est) => (
            <button
              key={est}
              onClick={() => setFilterEstado(est)}
              className={`px-3 py-2 rounded-md text-xs font-medium transition-all ${
                filterEstado === est
                  ? 'bg-bg-card text-text-primary shadow-sm'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {est}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length > 0 ? (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border-default">
                  <th className="text-left px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Fecha</th>
                  <th className="text-left px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Deporte</th>
                  <th className="text-left px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Evento</th>
                  <th className="text-left px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Seleccion</th>
                  <th className="text-right px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Cuota</th>
                  <th className="text-right px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Apostado</th>
                  <th className="text-right px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Ganancia</th>
                  <th className="text-center px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Estado</th>
                  <th className="text-right px-4 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => {
                  const cfg = ESTADO_CONFIG[b.estado]
                  return (
                    <tr key={b.id} className="hover:bg-bg-card-hover transition-colors border-b border-border-default/50 last:border-0">
                      <td className="px-4 py-3 text-sm">{formatDate(b.fecha)}</td>
                      <td className="px-4 py-3 text-sm text-text-secondary">{b.deporte}</td>
                      <td className="px-4 py-3 text-sm font-medium max-w-50 truncate">{b.evento}</td>
                      <td className="px-4 py-3 text-sm text-text-secondary">{b.seleccion}</td>
                      <td className="px-4 py-3 text-sm text-right font-mono font-medium text-accent">{b.cuota.toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm text-right">{formatCurrency(b.montoApostado)}</td>
                      <td className={`px-4 py-3 text-sm text-right font-semibold ${
                        b.estado === 'Ganada' ? 'text-finance-green' :
                        b.estado === 'Perdida' ? 'text-finance-red' : 'text-text-secondary'
                      }`}>
                        {b.estado === 'Ganada' ? '+' : ''}{formatCurrency(b.ganancia)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
                          {cfg.icon}
                          {b.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(b)}
                            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-input transition-colors"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(b.id)}
                            className="p-2 rounded-lg text-text-muted hover:text-finance-red hover:bg-finance-red/10 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<Dices size={48} />}
          title="Sin apuestas registradas"
          description="Agrega tu primera apuesta para comenzar el seguimiento"
          action={
            <button
              onClick={openNew}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #3b82f6)' }}
            >
              <Plus size={16} />
              Agregar Apuesta
            </button>
          }
        />
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editItem ? 'Editar Apuesta' : 'Nueva Apuesta'}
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
              disabled={isSaving || !form.evento || !form.cuota || !form.montoApostado}
              className="px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #3b82f6)' }}
            >
              {isSaving ? 'Guardando...' : editItem ? 'Actualizar' : 'Guardar'}
            </button>
          </>
        }
      >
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
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Deporte</label>
            <select
              value={form.deporte}
              onChange={(e) => setForm({ ...form, deporte: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            >
              <option value="">Seleccionar</option>
              {DEPORTES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Evento</label>
          <input
            type="text"
            placeholder="Ej: Real Madrid vs Barcelona"
            value={form.evento}
            onChange={(e) => setForm({ ...form, evento: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus outline-none transition-colors"
          />
        </div>

        <div className="mt-3">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Seleccion</label>
          <input
            type="text"
            placeholder="Ej: Over 2.5 goles"
            value={form.seleccion}
            onChange={(e) => setForm({ ...form, seleccion: e.target.value })}
            className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:border-border-focus outline-none transition-colors"
          />
        </div>

        <div className="grid grid-cols-3 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Cuota</label>
            <input
              type="number"
              step="0.01"
              min="1"
              placeholder="1.85"
              value={form.cuota}
              onChange={(e) => setForm({ ...form, cuota: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Monto (S/)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="50.00"
              value={form.montoApostado}
              onChange={(e) => setForm({ ...form, montoApostado: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Ganancia pot.</label>
            <div className="px-3 py-2.5 bg-bg-input/50 border border-border-default rounded-lg text-sm text-accent font-mono font-medium">
              {formatCurrency(potentialGain)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Casa de Apuestas</label>
            <select
              value={form.casa}
              onChange={(e) => setForm({ ...form, casa: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            >
              <option value="">Seleccionar</option>
              {CASAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Estado</label>
            <select
              value={form.estado}
              onChange={(e) => setForm({ ...form, estado: e.target.value as Bet['estado'] })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            >
              <option value="Pendiente">Pendiente</option>
              <option value="Ganada">Ganada</option>
              <option value="Perdida">Perdida</option>
              <option value="Nula">Nula</option>
            </select>
          </div>
        </div>

        {form.estado === 'Ganada' && (
          <div className="mt-3">
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Ganancia real (S/)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.ganancia}
              onChange={(e) => setForm({ ...form, ganancia: e.target.value })}
              className="w-full px-3 py-2.5 bg-bg-input border border-border-default rounded-lg text-sm text-text-primary focus:border-border-focus outline-none transition-colors"
            />
          </div>
        )}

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
