/**
 * Graph representation of the intent lifecycle: Design → Fulfill → Assure → Remediate → Operate.
 * Optional: show loop counts or list per phase.
 */
import type { ClosedLoopItem } from '../api/closedLoops'

const PHASES = [
  { id: 'design', label: 'Design', class: 'phase-design' },
  { id: 'fulfill', label: 'Fulfill', class: 'phase-fulfill' },
  { id: 'assure', label: 'Assure', class: 'phase-assure' },
  { id: 'remediate', label: 'Remediate', class: 'phase-remediate' },
  { id: 'operate', label: 'Operate', class: 'phase-operate' },
] as const

function getPhaseForLoop(loop: ClosedLoopItem): (typeof PHASES)[number]['id'] {
  if (loop.loop_type === 'fault') return 'remediate'
  return 'assure'
}

export type IntentLifecycleGraphProps = {
  loops?: ClosedLoopItem[]
  /** Show loop count per phase */
  showCounts?: boolean
  /** Compact vertical layout for sidebar */
  compact?: boolean
}

export default function IntentLifecycleGraph({
  loops = [],
  showCounts = true,
  compact = false,
}: IntentLifecycleGraphProps) {
  const counts = PHASES.map((p) => ({
    ...p,
    count: loops.filter((l) => getPhaseForLoop(l) === p.id).length,
  }))

  return (
    <div className={`intent-lifecycle-graph ${compact ? 'compact' : ''}`}>
      <div className="lifecycle-graph-phases">
        {counts.map((phase, i) => (
          <div key={phase.id} className={`lifecycle-graph-node ${phase.class}`}>
            <div className="lifecycle-graph-node-label">{phase.label}</div>
            {showCounts && (
              <div className="lifecycle-graph-node-count" aria-label={`${phase.count} loops`}>
                {phase.count}
              </div>
            )}
            {i < counts.length - 1 && (
              <div className="lifecycle-graph-edge">
                <span className="lifecycle-graph-edge-line" />
                <span className="lifecycle-graph-edge-arrow">→</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
