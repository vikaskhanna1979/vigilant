import { useState, useEffect, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import AskAI from '../components/AskAI'
import LifecycleNodeDiagram from '../components/LifecycleNodeDiagram'
import { fetchClosedLoops, type ClosedLoopItem, type KpiTarget } from '../api/closedLoops'
import { fetchAgents, triggerRun, type AgentCard } from '../api/orchestrator'
import { INTENT_DOMAIN_LABELS } from '../data/intentTemplates'

const AGGREGATION_API = import.meta.env.VITE_AGGREGATION_API_URL || 'http://localhost:8006'
const POLL_INTERVAL_MS = 5000

const PHASES = [
  { id: 'design', label: 'Design', description: 'Intent and policies, closed-loop design, templates, AI assistant', paths: [{ to: '/intent-canvas', label: 'Intent & KPI Canvas' }, { to: '/designer', label: 'Closed-Loop Designer' }, { to: '/templates', label: 'Templates' }, { to: '/ai-chat', label: 'Intent AI Assistant' }], phaseClass: 'phase-design' },
  { id: 'fulfill', label: 'Fulfill', description: 'Provisioning and activation', paths: [{ to: '/templates', label: 'Templates (fulfillment)' }], phaseClass: 'phase-fulfill' },
  { id: 'assure', label: 'Assure', description: 'SLA and quality assurance', paths: [{ to: '/intent-canvas', label: 'Intent Canvas (assurance)' }], phaseClass: 'phase-assure' },
  { id: 'remediate', label: 'Remediate', description: 'Fault and healing', paths: [{ to: '/intent-canvas', label: 'Intent Canvas (fault)' }], phaseClass: 'phase-remediate' },
  { id: 'operate', label: 'Operate', description: 'Dashboard and high-level view', paths: [{ to: '/dashboard', label: 'Status Dashboard' }, { to: '/dashboard', label: 'High-Level View' }], phaseClass: 'phase-operate' },
] as const

type AggregationData = { closed_loops: unknown[]; alerts: unknown[]; tickets: unknown[]; updated_at: string }

function formatKpiTarget(t: KpiTarget): string {
  if (t.target_value && t.unit) return `${t.kpi_id} ≤ ${t.target_value} ${t.unit}`
  if (t.target_value) return `${t.kpi_id} ≤ ${t.target_value}`
  if (t.unit) return `${t.kpi_id} (${t.unit})`
  return t.kpi_id
}

function formatDate(iso: string): string {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return d.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
  } catch {
    return iso
  }
}

function StateBadge({ state }: { state: string }) {
  const c = state === 'active' || state === 'executing' ? 'state-active' : state === 'failed' ? 'state-failed' : state === 'succeeded' ? 'state-ok' : 'state-default'
  return <span className={`state-badge ${c}`}>{state}</span>
}

type DashboardTab = 'closed-loops' | 'alerts' | 'tickets'

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('closed-loops')
  const rowRefs = useRef<Record<DashboardTab, HTMLDivElement | null>>({ 'closed-loops': null, alerts: null, tickets: null })
  const [loops, setLoops] = useState<ClosedLoopItem[]>([])
  const [aggregation, setAggregation] = useState<AggregationData | null>(null)
  const [agents, setAgents] = useState<AgentCard[]>([])
  const [triggering, setTriggering] = useState(false)
  const [triggerMessage, setTriggerMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
      if (r.ok) setAggregation(await r.json())
      else setAggregation(null)
    } catch {
      setAggregation(null)
    }
  }, [])

  const loadAgents = useCallback(async () => {
    try {
      const list = await fetchAgents()
      setAgents(list)
    } catch {
      setAgents([])
    }
  }, [])

  const handleTriggerRun = useCallback(async () => {
    setTriggering(true)
    setTriggerMessage(null)
    try {
      const result = await triggerRun({ trigger: 'alarm' })
      setTriggerMessage(`Triggered ${result.agents_invoked} agent(s). Results: ${JSON.stringify(result.results?.length ?? 0)}`)
      loadLoops()
      loadAgents()
    } catch (e) {
      setTriggerMessage(e instanceof Error ? e.message : 'Trigger failed')
    } finally {
      setTriggering(false)
    }
  }, [loadLoops, loadAgents])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      await Promise.all([loadLoops(), loadAggregation(), loadAgents()])
      if (!cancelled) setLoading(false)
    }
    load()
    const t = setInterval(() => { loadLoops(); loadAggregation(); loadAgents() }, POLL_INTERVAL_MS)
    return () => { cancelled = true; clearInterval(t) }
  }, [loadLoops, loadAggregation, loadAgents])

  const alerts = aggregation?.alerts ?? []
  const tickets = aggregation?.tickets ?? []
  const alertCount = Array.isArray(alerts) ? alerts.length : 0
  const ticketCount = Array.isArray(tickets) ? tickets.length : 0

  return (
    <>
      <div className="section-header">
        <h1>Dashboard</h1>
        <AskAI sectionId="dashboard" sectionTitle="Dashboard" />
      </div>

      {/* Programmable network lifecycle overview */}
      <section className="dashboard-lifecycle-overview">
        <h2 className="dashboard-lifecycle-title">Programmable network lifecycle</h2>
        <p className="dashboard-lifecycle-subtitle">
          Design → Fulfill → Assure → Remediate → Operate. Click a phase to open the relevant tools.
        </p>
        <div className="lifecycle-overview-flow">
          {PHASES.map((phase, i) => (
            <div key={phase.id} className={`lifecycle-overview-phase ${phase.phaseClass}`}>
              <div className="lifecycle-overview-phase-header">{phase.label}</div>
              <div className="lifecycle-overview-phase-desc">{phase.description}</div>
              <ul className="lifecycle-overview-phase-links">
                {phase.paths.map((p) => (
                  <li key={`${p.to}-${p.label}`}>
                    <Link to={p.to} className="lifecycle-overview-link">{p.label}</Link>
                  </li>
                ))}
              </ul>
              {i < PHASES.length - 1 && <span className="lifecycle-overview-arrow" aria-hidden>→</span>}
            </div>
          ))}
        </div>
      </section>

      {/* Tabs row: Closed loops | Alerts | Tickets (between lifecycle and status dashboard) */}
      <section className="dashboard-tabs-row">
        <button
          type="button"
          className={`dashboard-tab ${activeTab === 'closed-loops' ? 'active' : ''}`}
          onClick={() => { setActiveTab('closed-loops'); rowRefs.current['closed-loops']?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
          aria-selected={activeTab === 'closed-loops'}
        >
          Closed loops
          <span className="dashboard-tab-count">{loops.length}</span>
        </button>
        <button
          type="button"
          className={`dashboard-tab ${activeTab === 'alerts' ? 'active' : ''}`}
          onClick={() => { setActiveTab('alerts'); rowRefs.current.alerts?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
          aria-selected={activeTab === 'alerts'}
        >
          Alerts
          <span className="dashboard-tab-count">{alertCount}</span>
        </button>
        <button
          type="button"
          className={`dashboard-tab ${activeTab === 'tickets' ? 'active' : ''}`}
          onClick={() => { setActiveTab('tickets'); rowRefs.current.tickets?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
          aria-selected={activeTab === 'tickets'}
        >
          Tickets
          <span className="dashboard-tab-count">{ticketCount}</span>
        </button>
      </section>

      {/* Status Dashboard: three-row view (each row visible) */}
      <section className="dashboard-three-rows">
        {/* Row 1: Closed loops */}
        <div ref={(el) => { rowRefs.current['closed-loops'] = el }} className="dashboard-row dashboard-row-closed-loops">
          <h3 className="dashboard-row-title">Closed loops</h3>
          <div className="dashboard-main">
            <div className="dashboard-left">
              <p className="dashboard-desc">
                List of closed loops with status and last update. Loops created from Intent Canvas or AI Chat appear here. Auto-refreshes every 5s.
              </p>
              {error && <div className="dashboard-error">{error}</div>}
              {loading && loops.length === 0 && !aggregation && <div className="dashboard-loading">Loading…</div>}

              <div className="dashboard-node-diagram">
                <h4 className="dashboard-diagram-title">Lifecycle (node diagram)</h4>
                <LifecycleNodeDiagram loops={loops} showLoopNodes />
              </div>

              {!loading && loops.length === 0 && !error && (
                <div className="dashboard-empty">
                  No loops yet. Create one from <Link to="/intent-canvas" className="dashboard-link">Intent & KPI Canvas</Link> or <Link to="/ai-chat" className="dashboard-link">Intent AI Assistant</Link>.
                </div>
              )}

              {loops.length > 0 && (
                <div className="dashboard-activity-list">
                  {loops.map((loop) => (
                    <div key={loop.id} className="dashboard-loop-card card-panel">
                      <div className="dashboard-loop-content">
                        <div className="dashboard-loop-name">{loop.name}</div>
                        {loop.intent && (
                          <div className="dashboard-loop-intent" title={loop.intent}>{loop.intent}</div>
                        )}
                        {loop.kpi_targets && loop.kpi_targets.length > 0 && (
                          <div className="dashboard-loop-kpis">KPI: {loop.kpi_targets.map(formatKpiTarget).join(', ')}</div>
                        )}
                      </div>
                      <div className="dashboard-loop-meta">
                        <span className="dashboard-loop-type" title={`Domain: ${INTENT_DOMAIN_LABELS[loop.domain]}`}>{INTENT_DOMAIN_LABELS[loop.domain]}</span>
                        <StateBadge state={loop.state} />
                        <span className="dashboard-loop-date">{formatDate(loop.updated_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="dashboard-right">
              <div className="dashboard-summary-card card-panel">
                <h4 className="dashboard-summary-title">Closed loops</h4>
                <div className="dashboard-summary-value">{loops.length}</div>
                <div className="dashboard-summary-sub">from closed-loop-api</div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Alerts */}
        <div ref={(el) => { rowRefs.current.alerts = el }} className="dashboard-row dashboard-row-alerts">
          <h3 className="dashboard-row-title">Alerts</h3>
          <div className="dashboard-row-content card-panel">
            <div className="dashboard-summary-inline">
              <span className="dashboard-summary-value">{alertCount}</span>
              <span className="dashboard-summary-sub">active (aggregation)</span>
            </div>
            {Array.isArray(alerts) && alerts.length > 0 ? (
              <ul className="dashboard-item-list">
                {alerts.map((a: Record<string, unknown>, i: number) => (
                  <li key={(a.id as string) ?? i} className="dashboard-item-row">
                    <span className="dashboard-item-name">{String(a.name ?? a.id ?? 'Alert')}</span>
                    <span className="dashboard-item-meta">{String(a.severity ?? a.state ?? '')}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dashboard-no-items">No active alerts.</p>
            )}
          </div>
        </div>

        {/* Row 3: Tickets */}
        <div ref={(el) => { rowRefs.current.tickets = el }} className="dashboard-row dashboard-row-tickets">
          <h3 className="dashboard-row-title">Tickets</h3>
          <div className="dashboard-row-content card-panel">
            <div className="dashboard-summary-inline">
              <span className="dashboard-summary-value">{ticketCount}</span>
              <span className="dashboard-summary-sub">open (aggregation)</span>
            </div>
            {Array.isArray(tickets) && tickets.length > 0 ? (
              <ul className="dashboard-item-list">
                {tickets.map((t: Record<string, unknown>, i: number) => (
                  <li key={(t.id as string) ?? i} className="dashboard-item-row">
                    <span className="dashboard-item-name">{String(t.title ?? t.id ?? 'Ticket')}</span>
                    <span className="dashboard-item-meta">{String(t.state ?? '')}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dashboard-no-items">No open tickets.</p>
            )}
          </div>
        </div>

        {/* Row 4: Execution agents (A2A) */}
        <div className="dashboard-row dashboard-row-agents">
          <h3 className="dashboard-row-title">Execution agents</h3>
          <div className="dashboard-row-content card-panel">
            <p className="dashboard-desc">
              Agents discovered via A2A. Trigger runs all active closed loops on selected agents in parallel.
            </p>
            {agents.length > 0 ? (
              <ul className="dashboard-item-list">
                {agents.map((a, i) => (
                  <li key={a.url ?? i} className="dashboard-item-row">
                    <span className="dashboard-item-name">{a.name}</span>
                    <span className="dashboard-item-meta">{(a.capabilities ?? []).join(', ')}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dashboard-no-items">No agents discovered. Is the orchestrator running?</p>
            )}
            <div className="dashboard-trigger-row">
              <button
                type="button"
                className="dashboard-trigger-btn"
                onClick={handleTriggerRun}
                disabled={triggering || agents.length === 0}
              >
                {triggering ? 'Triggering…' : 'Trigger run (alarm)'}
              </button>
              {triggerMessage && <span className="dashboard-trigger-msg">{triggerMessage}</span>}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
