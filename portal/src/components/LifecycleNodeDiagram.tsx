/**
 * Diagrammatic view: domain tree (Fault Management, Service Assurance, Service Fulfillment)
 * with closed-loop nodes linked under each domain.
 */
import type { ClosedLoopItem } from '../api/closedLoops'
import { INTENT_DOMAIN_LABELS } from '../data/intentTemplates'
import type { IntentTemplate } from '../data/intentTemplates'

type DomainId = IntentTemplate['domain']

const DOMAINS: { id: DomainId; label: string; class: string }[] = [
  { id: 'fault_management', label: INTENT_DOMAIN_LABELS.fault_management, class: 'domain-fault' },
  { id: 'service_assurance', label: INTENT_DOMAIN_LABELS.service_assurance, class: 'domain-assurance' },
  { id: 'service_fulfillment', label: INTENT_DOMAIN_LABELS.service_fulfillment, class: 'domain-fulfillment' },
]

function stateClass(state: string): string {
  if (state === 'active' || state === 'executing') return 'state-active'
  if (state === 'failed') return 'state-failed'
  if (state === 'succeeded') return 'state-ok'
  return 'state-default'
}

export type LifecycleNodeDiagramProps = {
  loops: ClosedLoopItem[]
  /** Show loop nodes under each domain; if false, only domain nodes */
  showLoopNodes?: boolean
}

export default function LifecycleNodeDiagram({
  loops = [],
  showLoopNodes = true,
}: LifecycleNodeDiagramProps) {
  const byDomain = DOMAINS.map((d) => ({
    ...d,
    loops: loops.filter((l) => l.domain === d.id),
  }))
  const hasLoops = loops.length > 0

  return (
    <div className="lifecycle-node-diagram">
      <div className="lifecycle-node-diagram-phase-row">
        {byDomain.map((domain, i) => (
          <div key={domain.id} className="lifecycle-node-diagram-phase-wrap">
            {i > 0 && <div className="lifecycle-node-diagram-edge" aria-hidden />}
            <div className={`lifecycle-node-diagram-phase-node lifecycle-node-diagram-domain-node ${domain.class}`}>
              <span className="lifecycle-node-diagram-phase-label">{domain.label}</span>
              {hasLoops && domain.loops.length > 0 && (
                <span className="lifecycle-node-diagram-phase-count">{domain.loops.length}</span>
              )}
            </div>
          </div>
        ))}
      </div>
      {showLoopNodes && hasLoops && (
        <div className="lifecycle-node-diagram-loops-row">
          {byDomain.map((domain) => (
            <div key={domain.id} className="lifecycle-node-diagram-loops-cell">
              <div className="lifecycle-node-diagram-loops-connector" />
              <div className="lifecycle-node-diagram-loops-list">
                {domain.loops.map((loop) => (
                  <div
                    key={loop.id}
                    className={`lifecycle-node-diagram-loop-node animate-slide-in ${stateClass(loop.state)}`}
                    title={[loop.intent ?? loop.name, loop.kpi_targets?.length ? loop.kpi_targets.map((t) => (t.target_value && t.unit ? `${t.kpi_id} ≤ ${t.target_value} ${t.unit}` : t.kpi_id)).join(', ') : ''].filter(Boolean).join('\n')}
                  >
                    <span className="lifecycle-node-diagram-loop-name">{loop.name}</span>
                    {loop.kpi_targets && loop.kpi_targets.length > 0 && (
                      <span className="lifecycle-node-diagram-loop-kpis">
                        {loop.kpi_targets.map((t) => (t.target_value && t.unit ? `${t.kpi_id} ≤ ${t.target_value} ${t.unit}` : t.kpi_id)).join(', ')}
                      </span>
                    )}
                    <span className={`state-badge ${stateClass(loop.state)}`}>{loop.state}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
