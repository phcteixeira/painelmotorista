'use client'
import { useState, useEffect, useCallback } from 'react'

interface Trip {
  id: string
  date: string
  initialKm: number
  finalKm: number
  kmDriven: number
  earnings: number
  fuelLiters: number
  pricePerLiter: number
  fuelCost: number
  additionalCosts: number
  netProfit: number
  profitPerKm: number
  notes?: string
}

interface FormData {
  date: string
  initialKm: string
  finalKm: string
  earnings: string
  fuelLiters: string
  pricePerLiter: string
  additionalCosts: string
  notes: string
}

const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtDate = (d: string) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' })

const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

const emptyForm: FormData = {
  date: new Date().toISOString().split('T')[0],
  initialKm: '',
  finalKm: '',
  earnings: '',
  fuelLiters: '',
  pricePerLiter: '',
  additionalCosts: '',
  notes: '',
}

export default function ViagensPage() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTrip, setEditTrip] = useState<Trip | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const fetchTrips = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/trips?month=${month}&year=${year}`)
      const data = await res.json()
      setTrips(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }, [month, year])

  useEffect(() => { fetchTrips() }, [fetchTrips])

  const openAdd = () => {
    setEditTrip(null)
    setForm(emptyForm)
    setError('')
    setShowModal(true)
  }

  const openEdit = (trip: Trip) => {
    setEditTrip(trip)
    setForm({
      date: new Date(trip.date).toISOString().split('T')[0],
      initialKm: trip.initialKm.toString(),
      finalKm: trip.finalKm.toString(),
      earnings: trip.earnings.toString(),
      fuelLiters: trip.fuelLiters.toString(),
      pricePerLiter: trip.pricePerLiter.toString(),
      additionalCosts: trip.additionalCosts.toString(),
      notes: trip.notes || '',
    })
    setError('')
    setShowModal(true)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const url = editTrip ? `/api/trips/${editTrip.id}` : '/api/trips'
      const method = editTrip ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const d = await res.json()
        setError(d.error || 'Erro ao salvar')
        return
      }
      setShowModal(false)
      fetchTrips()
    } catch {
      setError('Erro de conexão')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir esta viagem?')) return
    await fetch(`/api/trips/${id}`, { method: 'DELETE' })
    fetchTrips()
  }

  // Computed preview
  const kmDriven = form.finalKm && form.initialKm ? parseFloat(form.finalKm) - parseFloat(form.initialKm) : 0
  const fuelCost = form.fuelLiters && form.pricePerLiter ? parseFloat(form.fuelLiters) * parseFloat(form.pricePerLiter) : 0
  const netProfit = form.earnings ? parseFloat(form.earnings) - fuelCost - parseFloat(form.additionalCosts || '0') : 0
  const profitPerKm = kmDriven > 0 ? netProfit / kmDriven : 0

  // Totals
  const totalEarnings = trips.reduce((s, t) => s + t.earnings, 0)
  const totalCosts = trips.reduce((s, t) => s + t.fuelCost + t.additionalCosts, 0)
  const totalProfit = trips.reduce((s, t) => s + t.netProfit, 0)
  const totalKm = trips.reduce((s, t) => s + t.kmDriven, 0)

  const years = [2024, 2025, 2026, 2027]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">🗺️ Viagens</h1>
        <p className="page-subtitle">Registre e acompanhe todas as suas entregas</p>
      </div>

      <div className="filter-bar">
        <select className="filter-select" value={month} onChange={e => setMonth(+e.target.value)}>
          {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <select className="filter-select" value={year} onChange={e => setYear(+e.target.value)}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <button className="btn-add" onClick={openAdd}>
          ➕ Nova Viagem
        </button>
      </div>

      {/* Summary */}
      {trips.length > 0 && (
        <div className="summary-row">
          <div className="summary-item">
            <div className="summary-item-label">Faturamento</div>
            <div className="summary-item-value" style={{ color: 'var(--accent-blue-light)' }}>{fmt(totalEarnings)}</div>
          </div>
          <div className="summary-item">
            <div className="summary-item-label">Total Custos</div>
            <div className="summary-item-value" style={{ color: 'var(--accent-red-light)' }}>{fmt(totalCosts)}</div>
          </div>
          <div className="summary-item">
            <div className="summary-item-label">Lucro Líquido</div>
            <div className="summary-item-value" style={{ color: 'var(--accent-green-light)' }}>{fmt(totalProfit)}</div>
          </div>
          <div className="summary-item">
            <div className="summary-item-label">Km Rodados</div>
            <div className="summary-item-value" style={{ color: '#a78bfa' }}>{totalKm.toFixed(0)} km</div>
          </div>
          <div className="summary-item">
            <div className="summary-item-label">Qtd. Viagens</div>
            <div className="summary-item-value">{trips.length}</div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="card-title">📋 Registro de Viagens — {months[month - 1]} {year}</div>
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : trips.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🗺️</div>
            <p>Nenhuma viagem em {months[month - 1]} de {year}.</p>
            <button className="btn-add" style={{ margin: '0 auto' }} onClick={openAdd}>➕ Adicionar primeira viagem</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Km Inicial</th>
                  <th>Km Final</th>
                  <th>Km Rodados</th>
                  <th>Ganho</th>
                  <th>Comb. (L)</th>
                  <th>R$/Litro</th>
                  <th>Gasto Comb.</th>
                  <th>Gastos Adic.</th>
                  <th>Lucro Líquido</th>
                  <th>R$/km</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {trips.map(t => (
                  <tr key={t.id}>
                    <td className="highlight">{fmtDate(t.date)}</td>
                    <td>{t.initialKm.toLocaleString('pt-BR')}</td>
                    <td>{t.finalKm.toLocaleString('pt-BR')}</td>
                    <td className="highlight">{t.kmDriven.toFixed(0)}</td>
                    <td className="highlight">{fmt(t.earnings)}</td>
                    <td>{t.fuelLiters}</td>
                    <td>{fmt(t.pricePerLiter)}</td>
                    <td className="negative">{fmt(t.fuelCost)}</td>
                    <td className="negative">{t.additionalCosts > 0 ? fmt(t.additionalCosts) : '—'}</td>
                    <td className={t.netProfit >= 0 ? 'positive' : 'negative'}>{fmt(t.netProfit)}</td>
                    <td className={t.profitPerKm >= 0 ? 'positive' : 'negative'}>{fmt(t.profitPerKm)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn-edit" onClick={() => openEdit(t)}>✏️</button>
                        <button className="btn-danger" onClick={() => handleDelete(t.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-card">
            <div className="modal-header">
              <div className="modal-title">{editTrip ? '✏️ Editar Viagem' : '➕ Nova Viagem'}</div>
              <button className="btn-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            {error && <div className="error-msg">⚠️ {error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Data</label>
                  <input className="form-input" type="date" name="date" value={form.date} onChange={handleChange} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Ganho (R$)</label>
                  <input className="form-input" type="number" step="0.01" name="earnings" placeholder="370.00" value={form.earnings} onChange={handleChange} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Km Inicial</label>
                  <input className="form-input" type="number" step="0.1" name="initialKm" placeholder="164.110" value={form.initialKm} onChange={handleChange} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Km Final</label>
                  <input className="form-input" type="number" step="0.1" name="finalKm" placeholder="164.447" value={form.finalKm} onChange={handleChange} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Combustível Consumido (L)</label>
                  <input className="form-input" type="number" step="0.1" name="fuelLiters" placeholder="22" value={form.fuelLiters} onChange={handleChange} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Valor por Litro (R$)</label>
                  <input className="form-input" type="number" step="0.01" name="pricePerLiter" placeholder="6.22" value={form.pricePerLiter} onChange={handleChange} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Gastos Adicionais (R$)</label>
                  <input className="form-input" type="number" step="0.01" name="additionalCosts" placeholder="0.00" value={form.additionalCosts} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label className="form-label">Observações</label>
                  <input className="form-input" type="text" name="notes" placeholder="Pedágio, alimentação..." value={form.notes} onChange={handleChange} />
                </div>
              </div>

              {/* Computed Preview */}
              {(kmDriven > 0 || fuelCost > 0) && (
                <div className="computed-preview">
                  <div>
                    <div className="computed-item-label">Km Rodados</div>
                    <div className="computed-item-value" style={{ color: '#a78bfa' }}>{kmDriven.toFixed(0)} km</div>
                  </div>
                  <div>
                    <div className="computed-item-label">Custo Combustível</div>
                    <div className="computed-item-value" style={{ color: 'var(--accent-red-light)' }}>{fmt(fuelCost)}</div>
                  </div>
                  <div>
                    <div className="computed-item-label">Lucro Líquido</div>
                    <div className="computed-item-value" style={{ color: netProfit >= 0 ? 'var(--accent-green-light)' : 'var(--accent-red-light)' }}>{fmt(netProfit)}</div>
                  </div>
                  <div>
                    <div className="computed-item-label">Lucro/km</div>
                    <div className="computed-item-value">{fmt(profitPerKm)}</div>
                  </div>
                </div>
              )}

              <div className="form-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn-submit" disabled={submitting}>
                  {submitting ? '⏳ Salvando...' : (editTrip ? '💾 Salvar Alterações' : '✅ Registrar Viagem')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
