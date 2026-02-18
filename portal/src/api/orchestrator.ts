/**
 * Orchestrator API (A2A): discover execution agents and trigger runs.
 */
const ORCHESTRATOR_API = import.meta.env.VITE_ORCHESTRATOR_API_URL || 'http://localhost:8008'

export type AgentCard = {
  name: string
  description?: string
  capabilities?: string[]
  version?: string
  url?: string
}

export type TriggerResult = {
  trigger: string
  agents_invoked: number
  results: Array<{ url?: string; status_code?: number; body?: unknown; error?: string }>
}

export async function fetchAgents(): Promise<AgentCard[]> {
  const r = await fetch(`${ORCHESTRATOR_API}/api/v1/agents`)
  if (!r.ok) return []
  const data = await r.json()
  return Array.isArray(data?.agents) ? data.agents : []
}

export async function triggerRun(options: { trigger?: string; alarm_id?: string; loop_id?: string }): Promise<TriggerResult> {
  const r = await fetch(`${ORCHESTRATOR_API}/api/v1/trigger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      trigger: options.trigger ?? 'alarm',
      alarm_id: options.alarm_id,
      loop_id: options.loop_id,
    }),
  })
  if (!r.ok) throw new Error(await r.text())
  return r.json()
}
