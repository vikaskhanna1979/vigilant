type Domain = 'fault_management' | 'service_assurance' | 'service_fulfillment'

const DOMAIN_CLASS: Record<Domain, string> = {
  fault_management: 'domain-fault',
  service_assurance: 'domain-assurance',
  service_fulfillment: 'domain-fulfillment',
}

export type KPIBadgesProps = {
  kpiIds: string[]
  /** Optional: color badges by domain */
  domain?: Domain
  /** Optional: when selectable, which IDs are selected */
  selectedIds?: string[]
  /** Optional: toggle selection (for Intent Canvas) */
  onToggle?: (id: string) => void
  /** Optional: compact spacing */
  compact?: boolean
}

export default function KPIBadges({
  kpiIds,
  domain,
  selectedIds = [],
  onToggle,
  compact = false,
}: KPIBadgesProps) {
  const selectable = typeof onToggle === 'function'
  const domainClass = domain ? DOMAIN_CLASS[domain] : ''

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: compact ? '0.25rem' : '0.35rem' }}>
      {kpiIds.map((id) => {
        const selected = selectedIds.includes(id)
        return (
          <span
            key={id}
            className={`kpi-badge ${domainClass} ${selected ? 'selected' : ''}`}
            onClick={selectable ? () => onToggle(id) : undefined}
            onKeyDown={selectable ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle(id)) : undefined}
            role={selectable ? 'button' : undefined}
            tabIndex={selectable ? 0 : undefined}
            style={selectable ? { cursor: 'pointer' } : undefined}
          >
            {id}
          </span>
        )
      })}
    </div>
  )
}
