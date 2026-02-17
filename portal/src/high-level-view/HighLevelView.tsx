import { useState, useEffect, useCallback } from 'react'
import AskAI from '../components/AskAI'
import LifecycleNodeDiagram from '../components/LifecycleNodeDiagram'
import { fetchClosedLoops, type ClosedLoopItem, type KpiTarget } from '../api/closedLoops'

const AGGREGATION_API = import.meta.env.VITE_AGGREGATION_API_URL || 'http://localhost:8006'
const POLL_INTERVAL_MS = 5000

function formatKpiTarget(t: KpiTarget): string {
  if (t.target_value && t.unit) return `${t.kpi_id} ≤ ${t.target_value} ${t.unit}`
  if (t.target_value) return `${t.kpi_id} ≤ ${t.target_value}`
  if (t.unit) return `${t.kpi_id} (${t.unit})`
  return t.kpi_id
}

type AggregationData = {
  closed_loops: unknown[]
  alerts: unknown[]
  tickets: unknown[]
  updated_at: string
}

export default function HighLevelView() {
  const [loops, setLoops] = useState<ClosedLoopItem[]>([])
  const [aggregation, setAggregation] = useState<AggregationData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const loadLoops = useCallback(async () => {
    try {
      const list = await fetchClosedLoops()
      setLoops(list)
    } catch {
      setLoops([])
    }
  }, [])

  const loadAggregation = useCallback(async () => {
    try {
      const r = await fetch(`${AGGREGATION_API}/api/v1/high-level-view`)
      if (r.ok) {
        const d = await r.json()
        setAggregation(d)
      }
    } catch {
      setAggregation(null)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      await Promise.all([loadLoops(), loadAggregation()])
      if (!cancelled) setLoading(false)
    }
    load()
    const t = setInterval(() => { loadLoops(); loadAggregation() }, POLL_INTERVAL_MS)
    return () => { cancelled = true; clearInterval(t) }
  }, [loadLoops, loadAggregation])

  useEffect(() => {
    if (loops.length === 0 && aggregation === null && !loading) {
      setError('Could not load data. Ensure closed-loop-api (8000) and aggregation-service (8006) are running.')
    } else {
      setError('')
    }
  }, [loops.length, aggregation, loading])

  const alerts = aggregation?.alerts ?? []
  const tickets = aggregation?.tickets ?? []
  const alertCount = Array.isArray(alerts) ? alerts.length : 0
  const ticketCount = Array.isArray(tickets) ? tickets.length : 0

  return (
    <>
      <div className="section-header">
        <h1>High-Level View</h1>
        <AskAI sectionId="high-level-view" sectionTitle="High-Level View" />
      </div>
      <p>Single pane: closed-loop status, intent lifecycle, observability alerts, and ticketing. Auto-refreshes every 5s.</p>

      {error && <div className="animate-fade-in" style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</div>}
      {loading && loops.length === 0 && !aggregation && <div className="animate-fade-in" style={{ color: '#6b7280' }}>Loading…</div>}

      <div className="animate-fade-in" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#9ca3af' }}>Lifecycle (node diagram)</h3>
        <LifecycleNodeDiagram loops={loops} showLoopNodes />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        <div className="animate-slide-in" style={{ background: '#1a1d23', padding: '1rem', borderRadius: 8, border: '1px solid #3d4149' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>Closed loops</h3>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e2e4e9' }}>{loops.length}</div>
          <div style={{ fontSize: '0.85rem', color: '#9ca3af' }}>from closed-loop-api</div>
        </div>
        <div className="animate-slide-in" style={{ background: '#1a1d23', padding: '1rem', borderRadius: 8, border: '1px solid #3d4149' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>Alerts</h3>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e2e4e9' }}>{alertCount}</div>
          <div style={{ fontSize: '0.85rem', color: '#9ca3af' }}>active (aggregation)</div>
        </div>
        <div className="animate-slide-in" style={{ background: '#1a1d23', padding: '1rem', borderRadius: 8, border: '1px solid #3d4149' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>Tickets</h3>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e2e4e9' }}>{ticketCount}</div>
          <div style={{ fontSize: '0.85rem', color: '#9ca3af' }}>open (aggregation)</div>
        </div>
      </div>

      {loops.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem' }}>Loops</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {loops.map((loop) => (
              <div
                key={loop.id}
                className="high-level-loop-card"
                style={{
                  background: '#1a1d23',
                  border: '1px solid #3d4149',
                  borderRadius: 8,
                  padding: '0.75rem 1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <span style={{ fontWeight: 600 }}>{loop.name}</span>
                  <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: '#6b7280' }}>({loop.loop_type})</span>
                  {loop.kpi_targets && loop.kpi_targets.length > 0 && (
                    <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#6ee7b7' }}>
                      {loop.kpi_targets.map(formatKpiTarget).join(', ')}
                    </div>
                  )}
                </div>
                <span className={`state-badge ${loop.state === 'active' || loop.state === 'executing' ? 'state-active' : loop.state === 'failed' ? 'state-failed' : 'state-default'}`}>{loop.state}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
