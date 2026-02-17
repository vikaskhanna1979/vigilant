/**
 * Inputs to define target value and unit for each KPI (e.g. MTTR: 30 min).
 */
import type { KpiTarget } from '../api/closedLoops'

export type KPITargetInputsProps = {
  kpiIds: string[]
  /** Current targets; length can match kpiIds or be sparse */
  targets: KpiTarget[]
  onChange: (targets: KpiTarget[]) => void
  /** Placeholder for value (e.g. "30") */
  valuePlaceholder?: string
  /** Placeholder for unit (e.g. "min", "%") */
  unitPlaceholder?: string
}

const DEFAULT_UNITS: Record<string, string> = {
  MTTR: 'min',
  MTBF: 'hours',
  availability: '%',
  latency: 'ms',
  latency_p99: 'ms',
  jitter: 'ms',
  packet_loss: '%',
  MOS: '',
  SLA_compliance: '%',
  alarm_clear_time: 'min',
  activation_time: 'min',
  provisioning_time: 'min',
  O2A_duration: 'hours',
}

export default function KPITargetInputs({
  kpiIds,
  targets,
  onChange,
  valuePlaceholder = 'target',
  unitPlaceholder = 'unit',
}: KPITargetInputsProps) {
  const getTarget = (kpiId: string): KpiTarget => targets.find((t) => t.kpi_id === kpiId) ?? { kpi_id: kpiId, target_value: null, unit: DEFAULT_UNITS[kpiId] ?? null }

  const setTarget = (kpiId: string, field: 'target_value' | 'unit', value: string) => {
    const next = kpiIds.map((id) => {
      const t = getTarget(id)
      if (id !== kpiId) return t
      return { ...t, [field]: value || null }
    })
    onChange(next)
  }

  if (kpiIds.length === 0) return null

  return (
    <div className="kpi-target-inputs">
      <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.35rem' }}>KPI targets (e.g. MTTR ≤ 30 min)</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {kpiIds.map((kpiId) => {
          const t = getTarget(kpiId)
          return (
            <div key={kpiId} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600, minWidth: 100, fontSize: '0.875rem' }}>{kpiId}</span>
              <input
                type="text"
                placeholder={valuePlaceholder}
                value={t.target_value ?? ''}
                onChange={(e) => setTarget(kpiId, 'target_value', e.target.value)}
                style={{ width: 80, padding: '0.35rem 0.5rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9', fontSize: '0.875rem' }}
              />
              <input
                type="text"
                placeholder={unitPlaceholder}
                value={t.unit ?? ''}
                onChange={(e) => setTarget(kpiId, 'unit', e.target.value)}
                style={{ width: 56, padding: '0.35rem 0.5rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9', fontSize: '0.875rem' }}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
