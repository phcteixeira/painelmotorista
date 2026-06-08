'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line
} from 'recharts'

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

const fmt = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const months = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'
]

export default function DashboardPage() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)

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

  const totalEarnings = trips.reduce((s, t) => s + t.earnings, 0)
  const totalFuelCost = trips.reduce((s, t) => s + t.fuelCost, 0)
  const totalAdditional = trips.reduce((s, t) => s + t.additionalCosts, 0)
  const totalCosts = totalFuelCost + totalAdditional
  const totalProfit = trips.reduce((s, t) => s + t.netProfit, 0)
  const totalKm = trips.reduce((s, t) => s + t.kmDriven, 0)
  const avgProfitPerKm = totalKm > 0 ? totalProfit / totalKm : 0

  // Chart data: group by day
  const chartData = trips
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(t => ({
      dia: new Date(t.date).getDate() + '/' + (new Date(t.date).getMonth() + 1),
      Faturamento: parseFloat(t.earnings.toFixed(2)),
      Custos: parseFloat((t.fuelCost + t.additionalCosts).toFixed(2)),
      'Lucro Líquido': parseFloat(t.netProfit.toFixed(2)),
    }))

  const years = [2024, 2025, 2026, 2027]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">📊 Dashboard</h1>
        <p className="page-subtitle">Visão geral das suas viagens e resultados financeiros</p>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <select className="filter-select" value={month} onChange={e => setMonth(+e.target.value)}>
          {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <select className="filter-select" value={year} onChange={e => setYear(+e.target.value)}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="stats-grid">
            <div className="stat-card blue">
              <div className="stat-icon">💰</div>
              <div className="stat-label">Faturamento</div>
              <div className="stat-value blue">{fmt(totalEarnings)}</div>
              <div className="stat-change">{trips.length} viagens no mês</div>
            </div>
            <div className="stat-card red">
              <div className="stat-icon">⛽</div>
              <div className="stat-label">Custo Combustível</div>
              <div className="stat-value red">{fmt(totalFuelCost)}</div>
              <div className="stat-change">{((totalFuelCost / totalEarnings) * 100 || 0).toFixed(1)}% do faturamento</div>
            </div>
            <div className="stat-card yellow">
              <div className="stat-icon">📋</div>
              <div className="stat-label">Custos Adicionais</div>
              <div className="stat-value yellow">{fmt(totalAdditional)}</div>
              <div className="stat-change">Pedágio, alimentação, etc.</div>
            </div>
            <div className="stat-card red">
              <div className="stat-icon">💸</div>
              <div className="stat-label">Total de Custos</div>
              <div className="stat-value red">{fmt(totalCosts)}</div>
              <div className="stat-change">{((totalCosts / totalEarnings) * 100 || 0).toFixed(1)}% do faturamento</div>
            </div>
            <div className="stat-card green">
              <div className="stat-icon">🏆</div>
              <div className="stat-label">Lucro Líquido</div>
              <div className="stat-value green">{fmt(totalProfit)}</div>
              <div className="stat-change">Margem: {((totalProfit / totalEarnings) * 100 || 0).toFixed(1)}%</div>
            </div>
            <div className="stat-card purple">
              <div className="stat-icon">🛣️</div>
              <div className="stat-label">Km Rodados</div>
              <div className="stat-value purple">{totalKm.toFixed(0)} km</div>
              <div className="stat-change">{fmt(avgProfitPerKm)}/km de lucro</div>
            </div>
          </div>

          {/* Charts */}
          {chartData.length > 0 ? (
            <div className="card">
              <div className="card-title">📈 Resultado por Dia</div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
                  <XAxis dataKey="dia" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => `R$${v}`} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: 8 }}
                    labelStyle={{ color: '#f1f5f9' }}
                    formatter={(v: number) => fmt(v)}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                  <Bar dataKey="Faturamento" fill="#3b82f6" radius={[4,4,0,0]} />
                  <Bar dataKey="Custos" fill="#ef4444" radius={[4,4,0,0]} />
                  <Bar dataKey="Lucro Líquido" fill="#10b981" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : null}

          {/* Profit per km chart */}
          {chartData.length > 0 ? (
            <div className="card">
              <div className="card-title">🛣️ Lucro Líquido por Dia</div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={trips.slice().sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(t => ({
                  dia: new Date(t.date).getDate() + '/' + (new Date(t.date).getMonth()+1),
                  'Lucro': parseFloat(t.netProfit.toFixed(2)),
                  'R$/km': parseFloat(t.profitPerKm.toFixed(2)),
                }))} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
                  <XAxis dataKey="dia" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: 8 }}
                    formatter={(v: number) => fmt(v)}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                  <Line type="monotone" dataKey="Lucro" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981' }} />
                  <Line type="monotone" dataKey="R$/km" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: '#8b5cf6' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : null}

          {trips.length === 0 && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon">🗺️</div>
                <p>Nenhuma viagem registrada em {months[month - 1]} de {year}.</p>
                <p style={{ fontSize: '0.8rem' }}>Acesse <strong>Viagens</strong> para adicionar sua primeira viagem.</p>
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}
