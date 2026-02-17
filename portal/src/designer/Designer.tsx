import { useState } from 'react'
import { Link } from 'react-router-dom'
import AskAI from '../components/AskAI'
import IntentCard from '../components/IntentCard'
import KPIBadges from '../components/KPIBadges'
import KPITargetInputs from '../components/KPITargetInputs'
import { INTENT_TEMPLATES, INTENT_DOMAIN_LABELS, type IntentTemplate } from '../data/intentTemplates'
import type { KpiTarget } from '../api/closedLoops'

const INTENT_API = import.meta.env.VITE_INTENT_API_URL || 'http://localhost:8005'

export default function Designer() {
  const [loopName, setLoopName] = useState('')
  const [intent, setIntent] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState<IntentTemplate | null>(null)
  const [kpiTargets, setKpiTargets] = useState<KpiTarget[]>([])
  const [creating, setCreating] = useState(false)
  const [createResult, setCreateResult] = useState<{ success: boolean; loop_id?: string; message: string } | null>(null)

  const useTemplate = (template: IntentTemplate) => {
    setSelectedTemplate(template)
    setLoopName(`${INTENT_DOMAIN_LABELS[template.domain]} – ${template.label}`)
    setIntent(template.intent)
    setKpiTargets(template.kpiIds.map((id) => ({ kpi_id: id, target_value: null, unit: null })))
    setCreateResult(null)
  }

  return (
    <>
      <div className="section-header">
        <h1>Closed-Loop Designer</h1>
        <AskAI sectionId="designer" sectionTitle="Closed-Loop Designer" />
      </div>
      <p>Define service or fault closed loops: detect → analyze → decide → execute → verify. Set triggers, actions, and success criteria.</p>
      <div style={{ marginBottom: '1rem' }}>
        <label style={{ fontSize: '0.875rem', color: '#9ca3af' }}>Use Telco/ISP template: </label>
        <select
          onChange={(e) => {
            const v = e.target.value
            const t = INTENT_TEMPLATES.find((x) => x.id === v)
            if (t) useTemplate(t)
          }}
          style={{ marginLeft: '0.5rem', padding: '0.35rem 0.6rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9', minWidth: 320 }}
        >
          <option value="">—</option>
          <optgroup label={INTENT_DOMAIN_LABELS.fault_management}>
            {INTENT_TEMPLATES.filter((x) => x.domain === 'fault_management').map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </optgroup>
          <optgroup label={INTENT_DOMAIN_LABELS.service_assurance}>
            {INTENT_TEMPLATES.filter((x) => x.domain === 'service_assurance').map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </optgroup>
          <optgroup label={INTENT_DOMAIN_LABELS.service_fulfillment}>
            {INTENT_TEMPLATES.filter((x) => x.domain === 'service_fulfillment').map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </optgroup>
        </select>
      </div>
      {selectedTemplate && (
        <div style={{ marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#9ca3af' }}>Selected template</h3>
          <IntentCard domain={selectedTemplate.domain} label={selectedTemplate.label} intent={selectedTemplate.intent} showFlow />
          <div style={{ marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#6b7280', marginRight: '0.35rem' }}>KPIs:</span>
            <KPIBadges kpiIds={selectedTemplate.kpiIds} domain={selectedTemplate.domain} />
          </div>
          <div style={{ marginTop: '1rem' }}>
            <KPITargetInputs kpiIds={selectedTemplate.kpiIds} targets={kpiTargets} onChange={setKpiTargets} />
          </div>
        </div>
      )}
      <div style={{ background: '#1a1d23', padding: '1rem', borderRadius: 8, marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Loop name</label>
        <input
          type="text"
          placeholder="e.g. Fault remediation loop"
          value={loopName}
          onChange={(e) => setLoopName(e.target.value)}
          style={{ width: '100%', maxWidth: 400, padding: '0.5rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9', marginBottom: '0.75rem' }}
        />
        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Intent</label>
        <input
          type="text"
          placeholder="e.g. Fault remediation: auto-heal..."
          value={intent}
          onChange={(e) => setIntent(e.target.value)}
          style={{ width: '100%', maxWidth: 500, padding: '0.5rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9' }}
        />
      </div>
      {selectedTemplate && (
        <div>
          <button
            type="button"
            className="ask-ai-btn"
            style={{ background: '#059669' }}
            disabled={creating || !intent.trim()}
            onClick={async () => {
              setCreating(true)
              setCreateResult(null)
              try {
                const r = await fetch(`${INTENT_API}/api/v1/apply`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    intent_text: intent.trim(),
                    domain: selectedTemplate.domain,
                    kpi_ids: selectedTemplate.kpiIds,
                    kpi_targets: kpiTargets.filter((t) => t.target_value || t.unit).map((t) => ({ kpi_id: t.kpi_id, target_value: t.target_value || null, unit: t.unit || null })),
                    create_loop: true,
                  }),
                })
                const data = await r.json()
                setCreateResult({
                  success: data.success,
                  loop_id: data.loop_id,
                  message: data.message || (data.success ? '' : 'Apply failed'),
                })
              } catch {
                setCreateResult({ success: false, message: 'Intent service unavailable.' })
              }
              setCreating(false)
            }}
          >
            {creating ? 'Creating…' : 'Create loop (implement)'}
          </button>
          {createResult && (
            <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: createResult.success ? '#132f22' : '#2d1f1f', borderRadius: 8, border: '1px solid #3d4149' }}>
              {createResult.success ? (
                <>
                  <div>{createResult.message}</div>
                  {createResult.loop_id && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <Link to="/dashboard" style={{ color: '#34d399', marginRight: '1rem' }}>View in Dashboard</Link>
                      <Link to="/dashboard" style={{ color: '#34d399' }}>Dashboard</Link>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ color: '#f87171' }}>{createResult.message}</div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}
