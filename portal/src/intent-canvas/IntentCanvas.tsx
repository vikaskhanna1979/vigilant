import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AskAI from '../components/AskAI'
import IntentCard from '../components/IntentCard'
import KPIBadges from '../components/KPIBadges'
import KPITargetInputs from '../components/KPITargetInputs'
import { INTENT_TEMPLATES, INTENT_DOMAIN_LABELS, templatesByDomain, ALL_KPI_IDS, type IntentTemplate } from '../data/intentTemplates'
import type { KpiTarget } from '../api/closedLoops'

const INTENT_API = import.meta.env.VITE_INTENT_API_URL || 'http://localhost:8005'

const BY_DOMAIN = templatesByDomain()
const DOMAINS = (['fault_management', 'service_assurance', 'service_fulfillment'] as const)

export default function IntentCanvas() {
  const location = useLocation()
  const [intentText, setIntentText] = useState('')
  const [kpiIds, setKpiIds] = useState<string[]>([])
  const [kpiTargets, setKpiTargets] = useState<KpiTarget[]>([])
  const [selectedDomain, setSelectedDomain] = useState<IntentTemplate['domain'] | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ success: boolean; loop_id?: string; message: string } | null>(null)

  useEffect(() => {
    const templateId = (location.state as { templateId?: string })?.templateId
    if (templateId) {
      const t = INTENT_TEMPLATES.find((x) => x.id === templateId)
      if (t) {
        setIntentText(t.intent)
        setKpiIds(t.kpiIds)
        setKpiTargets(t.kpiIds.map((id) => ({ kpi_id: id, target_value: null, unit: null })))
        setSelectedDomain(t.domain)
      }
    }
  }, [location.state])

  useEffect(() => {
    setKpiTargets((prev) =>
      kpiIds.map((id) => prev.find((t) => t.kpi_id === id) ?? { kpi_id: id, target_value: null, unit: null })
    )
  }, [kpiIds])

  const toggleKpi = (id: string) => {
    setKpiIds((prev) => (prev.includes(id) ? prev.filter((k) => k !== id) : [...prev, id]))
  }

  const useTemplate = (t: IntentTemplate) => {
    setIntentText(t.intent)
    setKpiIds(t.kpiIds)
    setKpiTargets(t.kpiIds.map((id) => ({ kpi_id: id, target_value: null, unit: null })))
    setSelectedDomain(t.domain)
  }

  const implement = async () => {
    if (!intentText.trim()) return
    setLoading(true)
    setResult(null)
    try {
      const r = await fetch(`${INTENT_API}/api/v1/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent_text: intentText.trim(),
          domain: selectedDomain ?? undefined,
          kpi_ids: kpiIds.length > 0 ? kpiIds : undefined,
          kpi_targets: kpiTargets.filter((t) => t.target_value || t.unit).length > 0
            ? kpiTargets.filter((t) => t.target_value || t.unit).map((t) => ({ kpi_id: t.kpi_id, target_value: t.target_value || null, unit: t.unit || null }))
            : undefined,
          create_loop: true,
        }),
      })
      const data = await r.json()
      setResult({
        success: data.success,
        loop_id: data.loop_id,
        message: data.message || (data.success ? '' : 'Apply failed'),
      })
    } catch (e) {
      setResult({ success: false, message: 'Intent service unavailable. Is it running?' })
    }
    setLoading(false)
  }

  return (
    <>
      <div className="section-header">
        <h1>Intent and KPI Canvas</h1>
        <AskAI sectionId="intent-canvas" sectionTitle="Intent & KPI Canvas" />
      </div>
      <p>Define intent and tie it to KPIs; click Implement to create a closed loop. Use a template to prefill intent and KPIs.</p>
      <div style={{ marginTop: '1rem', marginBottom: '1rem' }}>
        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#9ca3af' }}>Popular Telco/ISP templates</h3>
        {DOMAINS.map((domain) => (
          <div key={domain} style={{ marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#a78bfa', marginRight: '0.5rem' }}>{INTENT_DOMAIN_LABELS[domain]}</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.35rem' }}>
              {(BY_DOMAIN[domain] || []).map((t) => (
                <div key={t.id} style={{ minWidth: 180 }}>
                  <IntentCard domain={t.domain} label={t.label} intent={t.intent} compact showFlow={false} onClick={() => useTemplate(t)} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
        <div style={{ background: '#1a1d23', padding: '1rem', borderRadius: 8, minWidth: 320, flex: 1 }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem' }}>Intent</h3>
          <textarea
            value={intentText}
            onChange={(e) => setIntentText(e.target.value)}
            placeholder="e.g. Fault remediation: auto-heal cell outages when alarm severity is critical"
            rows={3}
            style={{ width: '100%', padding: '0.5rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9', resize: 'vertical' }}
          />
        </div>
        <div style={{ background: '#1a1d23', padding: '1rem', borderRadius: 8, minWidth: 260 }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem' }}>KPIs (tied to intent)</h3>
          <div style={{ maxHeight: 220, overflowY: 'auto' }}>
            <KPIBadges kpiIds={ALL_KPI_IDS} selectedIds={kpiIds} onToggle={toggleKpi} compact />
          </div>
        </div>
      </div>
      {kpiIds.length > 0 && (
        <div style={{ marginTop: '1rem', background: '#1a1d23', padding: '1rem', borderRadius: 8, maxWidth: 420 }}>
          <KPITargetInputs kpiIds={kpiIds} targets={kpiTargets} onChange={setKpiTargets} />
        </div>
      )}
      <div style={{ marginTop: '1rem' }}>
        <button
          type="button"
          className="ask-ai-btn"
          onClick={implement}
          disabled={loading || !intentText.trim()}
        >
          {loading ? 'Implementing…' : 'Implement (create closed loop)'}
        </button>
      </div>
      {result && (
        <div style={{ marginTop: '1rem', padding: '1rem', background: result.success ? '#132f22' : '#2d1f1f', borderRadius: 8, border: '1px solid #3d4149' }}>
          {result.success ? (
            <>
              <div style={{ marginBottom: '0.5rem' }}>{result.message}</div>
              {result.loop_id && (
                <div>
                  <Link to="/dashboard" style={{ color: '#34d399', marginRight: '1rem' }}>View in Status Dashboard</Link>
                  <Link to="/designer" style={{ color: '#34d399' }}>Open Designer</Link>
                </div>
              )}
            </>
          ) : (
            <div style={{ color: '#f87171' }}>{result.message}</div>
          )}
        </div>
      )}
      <div style={{ minHeight: 200, marginTop: '1.5rem', background: '#1a1d23', borderRadius: 8, border: '1px dashed #3d4149', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
        Canvas area (React Flow or Cytoscape can be wired here for full graph)
      </div>
    </>
  )
}
