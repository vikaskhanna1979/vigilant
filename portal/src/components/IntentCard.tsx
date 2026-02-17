import { INTENT_DOMAIN_LABELS, type IntentTemplate } from '../data/intentTemplates'
import ClosedLoopFlow from './ClosedLoopFlow'

type Domain = IntentTemplate['domain']

const DOMAIN_ACCENT: Record<Domain, string> = {
  fault_management: 'accent-fault',
  service_assurance: 'accent-assurance',
  service_fulfillment: 'accent-fulfillment',
}

export type IntentCardProps = {
  domain: Domain
  label: string
  intent: string
  /** Optional: show closed-loop flow hint */
  showFlow?: boolean
  /** Optional: compact mode (e.g. for preset chips) */
  compact?: boolean
  onClick?: () => void
  /** Optional: custom class */
  className?: string
}

export default function IntentCard({
  domain,
  label,
  intent,
  showFlow = true,
  compact = false,
  onClick,
  className = '',
}: IntentCardProps) {
  const accent = DOMAIN_ACCENT[domain]
  const clickable = typeof onClick === 'function'

  return (
    <div
      className={`intent-card ${accent} ${clickable ? 'clickable' : ''} ${className}`}
      onClick={onClick}
      onKeyDown={(e) => clickable && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
    >
      <div style={{ padding: compact ? '0.5rem 0.75rem' : '1rem' }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.35rem', color: 'var(--domain-' + (domain === 'fault_management' ? 'fault' : domain === 'service_assurance' ? 'assurance' : 'fulfillment') + ')' }}>
          {INTENT_DOMAIN_LABELS[domain]}
        </div>
        <div style={{ fontWeight: 600, fontSize: compact ? '0.875rem' : '1rem', marginBottom: compact ? 0 : '0.35rem' }}>{label}</div>
        {!compact && (
          <>
            <div style={{ fontSize: '0.875rem', color: '#9ca3af', lineHeight: 1.4 }}>{intent}</div>
            {showFlow && (
              <div style={{ marginTop: '0.5rem' }}>
                <ClosedLoopFlow />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
