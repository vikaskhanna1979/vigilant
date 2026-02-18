/**
 * Closed-loop API client. Loops created via Intent Apply are stored here.
 */
const CLOSED_LOOP_API = import.meta.env.VITE_CLOSED_LOOP_API_URL || 'http://localhost:8000'

export type LoopState = 'draft' | 'active' | 'executing' | 'succeeded' | 'failed' | 'paused'
export type LoopType = 'service' | 'fault'
export type IntentDomain = 'fault_management' | 'service_assurance' | 'service_fulfillment'

export type KpiTarget = {
  kpi_id: string
  target_value: string | null
  unit: string | null
}

export type ClosedLoopItem = {
  id: string
  name: string
  description: string | null
  loop_type: LoopType
  domain: IntentDomain
  state: LoopState
  intent: string | null
  steps: unknown[]
  kpi_ids: string[]
  kpi_targets: KpiTarget[]
  last_run: string | null
  last_outcome: string | null
  kpi_snapshot: Record<string, number> | null
  created_at: string
  updated_at: string
}

export async function fetchClosedLoops(): Promise<ClosedLoopItem[]> {
  const r = await fetch(`${CLOSED_LOOP_API}/api/v1/closed-loops`)
  if (!r.ok) return []
  const data = await r.json()
  return Array.isArray(data) ? data.map(normalizeLoop) : []
}

const VALID_DOMAINS: IntentDomain[] = ['fault_management', 'service_assurance', 'service_fulfillment']

function defaultDomain(loopType: LoopType): IntentDomain {
  return loopType === 'fault' ? 'fault_management' : 'service_assurance'
}

function normalizeLoop(raw: Record<string, unknown>): ClosedLoopItem {
  const kpi_targets = Array.isArray(raw.kpi_targets)
    ? (raw.kpi_targets as Record<string, unknown>[]).map((t) => ({
        kpi_id: String(t?.kpi_id ?? ''),
        target_value: t?.target_value != null ? String(t.target_value) : null,
        unit: t?.unit != null ? String(t.unit) : null,
      }))
    : []
  const loop_type = (raw.loop_type === 'service' ? 'service' : 'fault') as LoopType
  const domainRaw = raw.domain
  const domain: IntentDomain =
    typeof domainRaw === 'string' && VALID_DOMAINS.includes(domainRaw as IntentDomain)
      ? (domainRaw as IntentDomain)
      : defaultDomain(loop_type)
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? ''),
    description: raw.description != null ? String(raw.description) : null,
    loop_type,
    domain,
    state: (raw.state ?? 'draft') as LoopState,
    intent: raw.intent != null ? String(raw.intent) : null,
    steps: Array.isArray(raw.steps) ? raw.steps : [],
    kpi_ids: Array.isArray(raw.kpi_ids) ? raw.kpi_ids : [],
    kpi_targets,
    last_run: raw.last_run != null ? String(raw.last_run) : null,
    last_outcome: raw.last_outcome != null ? String(raw.last_outcome) : null,
    kpi_snapshot:
      raw.kpi_snapshot != null && typeof raw.kpi_snapshot === 'object' && !Array.isArray(raw.kpi_snapshot)
        ? (raw.kpi_snapshot as Record<string, number>)
        : null,
    created_at: String(raw.created_at ?? ''),
    updated_at: String(raw.updated_at ?? ''),
  }
}
