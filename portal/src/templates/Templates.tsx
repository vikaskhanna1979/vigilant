import { Link } from 'react-router-dom'
import AskAI from '../components/AskAI'
import IntentCard from '../components/IntentCard'
import KPIBadges from '../components/KPIBadges'
import { INTENT_DOMAIN_LABELS, templatesByDomain } from '../data/intentTemplates'

const BY_DOMAIN = templatesByDomain()
const DOMAINS = (['fault_management', 'service_assurance', 'service_fulfillment'] as const)

export default function Templates() {
  return (
    <>
      <div className="section-header">
        <h1>TOSCA / YANG Editor</h1>
        <AskAI sectionId="templates" sectionTitle="Templates" />
      </div>
      <p>Upload and edit TOSCA and YANG artifacts. Link templates to loop definitions. Validation on save.</p>
      <div style={{ background: '#1a1d23', padding: '1rem', borderRadius: 8, marginBottom: '2rem' }}>
        <textarea
          placeholder="Paste TOSCA or YANG content..."
          rows={12}
          style={{ width: '100%', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9', padding: '0.75rem', fontFamily: 'monospace', fontSize: '0.875rem' }}
        />
        <button type="button" className="ask-ai-btn" style={{ marginTop: '0.5rem' }}>Validate & Save</button>
      </div>

      <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Intent templates (Telco/ISP)</h2>
      <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '1rem' }}>
        Popular intents for fault management, service assurance, and service fulfilment, with KPIs tied to each. Use in Canvas or AI Chat to create a closed loop.
      </p>
      {DOMAINS.map((domain) => (
        <div key={domain} style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: '#a78bfa', marginBottom: '0.5rem' }}>{INTENT_DOMAIN_LABELS[domain]}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {(BY_DOMAIN[domain] || []).map((t) => (
              <div
                key={t.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '1rem',
                  alignItems: 'start',
                }}
              >
                <div>
                  <IntentCard domain={t.domain} label={t.label} intent={t.intent} showFlow />
                  <div style={{ marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280', marginRight: '0.35rem' }}>KPIs:</span>
                    <KPIBadges kpiIds={t.kpiIds} domain={t.domain} />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <Link
                    to="/intent-canvas"
                    state={{ templateId: t.id }}
                    style={{ padding: '0.35rem 0.6rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#34d399', fontSize: '0.8rem', textDecoration: 'none', whiteSpace: 'nowrap' }}
                  >
                    Use in Canvas
                  </Link>
                  <Link
                    to="/ai-chat"
                    state={{ templateId: t.id }}
                    style={{ padding: '0.35rem 0.6rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#34d399', fontSize: '0.8rem', textDecoration: 'none', whiteSpace: 'nowrap' }}
                  >
                    Use in AI Chat
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}
