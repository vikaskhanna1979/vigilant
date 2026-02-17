import { Link } from 'react-router-dom'

const PHASES = [
  { id: 'design', label: 'Design', description: 'Intent and policies, closed-loop design, templates, AI assistant', paths: [{ to: '/intent-canvas', label: 'Intent & KPI Canvas' }, { to: '/designer', label: 'Closed-Loop Designer' }, { to: '/templates', label: 'Templates' }, { to: '/ai-chat', label: 'Intent AI Assistant' }], phaseClass: 'phase-design' },
  { id: 'fulfill', label: 'Fulfill', description: 'Provisioning and activation', paths: [{ to: '/templates', label: 'Templates (fulfillment)' }], phaseClass: 'phase-fulfill' },
  { id: 'assure', label: 'Assure', description: 'SLA and quality assurance', paths: [{ to: '/intent-canvas', label: 'Intent Canvas (assurance)' }], phaseClass: 'phase-assure' },
  { id: 'remediate', label: 'Remediate', description: 'Fault and healing', paths: [{ to: '/intent-canvas', label: 'Intent Canvas (fault)' }], phaseClass: 'phase-remediate' },
  { id: 'operate', label: 'Operate', description: 'Dashboard and high-level view', paths: [{ to: '/dashboard', label: 'Status Dashboard' }, { to: '/high-level-view', label: 'High-Level View' }], phaseClass: 'phase-operate' },
] as const

export default function LifecycleOverview() {
  return (
    <>
      <div className="section-header">
        <h1>Programmable network lifecycle</h1>
      </div>
      <p style={{ color: '#9ca3af', marginBottom: '1.5rem' }}>
        Design → Fulfill → Assure → Remediate → Operate. Click a phase to open the relevant tools.
      </p>
      <div className="lifecycle-overview-flow">
        {PHASES.map((phase, i) => (
          <div key={phase.id} className={`lifecycle-overview-phase ${phase.phaseClass}`}>
            <div className="lifecycle-overview-phase-header">{phase.label}</div>
            <div className="lifecycle-overview-phase-desc">{phase.description}</div>
            <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.25rem', fontSize: '0.875rem' }}>
              {phase.paths.map((p) => (
                <li key={p.to}>
                  <Link to={p.to} style={{ color: '#93c5fd', textDecoration: 'none' }}>{p.label}</Link>
                </li>
              ))}
            </ul>
            {i < PHASES.length - 1 && <span className="lifecycle-overview-arrow">→</span>}
          </div>
        ))}
      </div>
    </>
  )
}
