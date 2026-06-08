'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend
} from 'recharts'

interface Trip {
  id: string
  date: string
  earnings: number
  fuelCost: number
  additionalCosts: number
  netProfit: number
  kmDriven: number
  profitPerKm: number
}

const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
const COLORS = ['#3b82f6','#ef4444','#f59e0b','#10b981']

export default function RelatoriosPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [allTrips, setAllTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const promises = months.map((_, i) =>
        fetch(`/api/trips?month=${i + 1}&year=${year}`).then(r => r.json())
      )
      const results = await Promise.all(promises)
      const flat = results.flat().filter((t: unknown) => t && typeof t === 'object' && 'id' in (t as object))
      setAllTrips(flat)
    } finally {
      setLoading(false)
    }
  }, [year])

  useEffect(() => { fetchAll() }, [fetchAll])

  // Monthly aggregation
  const monthlyData = months.map((m, i) => {
    const monthTrips = allTrips.filter(t => new Date(t.date).getMonth() === i)
    return {
      mes: m,
      Faturamento: parseFloat(monthTrips.reduce((s, t) => s + t.earnings, 0).toFixed(2)),
      Custos: parseFloat(monthTrips.reduce((s, t) => s + t.fuelCost + t.additionalCosts, 0).toFixed(2)),
      Lucro: parseFloat(monthTrips.reduce((s, t) => s + t.netProfit, 0).toFixed(2)),
      viagens: monthTrips.length,
    }
  }).filter(m => m.viagens > 0)

  const totalEarnings = allTrips.reduce((s, t) => s + t.earnings, 0)
  const totalFuel = allTrips.reduce((s, t) => s + t.fuelCost, 0)
  const totalAdditional = allTrips.reduce((s, t) => s + t.additionalCosts, 0)
  const totalProfit = allTrips.reduce((s, t) => s + t.netProfit, 0)
  const totalKm = allTrips.reduce((s, t) => s + t.kmDriven, 0)

  const pieData = [
    { name: 'Lucro Líquido', value: parseFloat(totalProfit.toFixed(2)) },
    { name: 'Combustível', value: parseFloat(totalFuel.toFixed(2)) },
    { name: 'Gastos Adicionais', value: parseFloat(totalAdditional.toFixed(2)) },
  ].filter(d => d.value > 0)

  // Best month
  const best = monthlyData.reduce((best, m) => m.Lucro > best.Lucro ? m : best, { mes: '—', Lucro: 0 })

  const years = [2024, 2025, 2026, 2027]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">📈 Relatórios Anuais</h1>
        <p className="page-subtitle">Visão consolidada do seu desempenho ao longo do ano</p>
      </div>

      <div className="filter-bar">
        <select className="filter-select" value={year} onChange={e => setYear(+e.target.value)}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : (
        <>
          {/* Annual KPIs */}
          <div className="stats-grid">
            <div className="stat-card blue">
              <div className="stat-icon">💰</div>
              <div className="stat-label">Faturamento Anual</div>
              <div className="stat-value blue">{fmt(totalEarnings)}</div>
              <div className="stat-change">{allTrips.length} viagens em {year}</div>
            </div>
            <div className="stat-card red">
              <div className="stat-icon">⛽</div>
              <div className="stat-label">Gasto Combustível</div>
              <div className="stat-value red">{fmt(totalFuel)}</div>
              <div className="stat-change">{((totalFuel / totalEarnings) * 100 || 0).toFixed(1)}% do fat.</div>
            </div>
            <div className="stat-card yellow">
              <div className="stat-icon">📋</div>
              <div className="stat-label">Gastos Adicionais</div>
              <div className="stat-value yellow">{fmt(totalAdditional)}</div>
              <div className="stat-change">Pedágio, alimentação, etc.</div>
            </div>
            <div className="stat-card green">
              <div className="stat-icon">🏆</div>
              <div className="stat-label">Lucro Anual</div>
              <div className="stat-value green">{fmt(totalProfit)}</div>
              <div className="stat-change">Margem: {((totalProfit / totalEarnings) * 100 || 0).toFixed(1)}%</div>
            </div>
            <div className="stat-card purple">
              <div className="stat-icon">🛣️</div>
              <div className="stat-label">Total Km Rodados</div>
              <div className="stat-value purple">{totalKm.toFixed(0)} km</div>
              <div className="stat-change">Média: {allTrips.length > 0 ? (totalKm / allTrips.length).toFixed(0) : 0} km/viagem</div>
            </div>
            <div className="stat-card green">
              <div className="stat-icon">📅</div>
              <div className="stat-label">Melhor Mês</div>
              <div className="stat-value green" style={{ fontSize: '1.2rem' }}>{best.mes}</div>
              <div className="stat-change">{fmt(best.Lucro)} de lucro</div>
            </div>
          </div>

          {/* Monthly Bar Chart */}
          {monthlyData.length > 0 && (
            <div className="card">
              <div className="card-title">📊 Resultado Mensal — {year}</div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
                  <XAxis dataKey="mes" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: 8 }}
                    formatter={(v: number) => fmt(v)}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                  <Bar dataKey="Faturamento" fill="#3b82f6" radius={[4,4,0,0]} />
                  <Bar dataKey="Custos" fill="#ef4444" radius={[4,4,0,0]} />
                  <Bar dataKey="Lucro" fill="#10b981" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Pie + Monthly Table */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {pieData.length > 0 && (
              <div className="card">
                <div className="card-title">🥧 Distribuição de Receita</div>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: 8 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {monthlyData.length > 0 && (
              <div className="card">
                <div className="card-title">📋 Resumo por Mês</div>
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Mês</th>
                        <th>Viagens</th>
                        <th>Fat.</th>
                        <th>Lucro</th>
                        <th>Margem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyData.map(m => (
                        <tr key={m.mes}>
                          <td className="highlight">{m.mes}</td>
                          <td>{m.viagens}</td>
                          <td>{fmt(m.Faturamento)}</td>
                          <td className={m.Lucro >= 0 ? 'positive' : 'negative'}>{fmt(m.Lucro)}</td>
                          <td>
                            <span className={`badge ${m.Lucro >= 0 ? 'badge-green' : 'badge-red'}`}>
                              {m.Faturamento > 0 ? ((m.Lucro / m.Faturamento) * 100).toFixed(1) : 0}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {allTrips.length === 0 && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon">📈</div>
                <p>Nenhuma viagem registrada em {year}.</p>
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}
