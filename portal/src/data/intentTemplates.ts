/**
 * Popular intent templates for Telco/ISP domain: fault management, service assurance, service fulfillment.
 * Each template ties an intent to recommended KPIs for closed-loop design.
 */

export type IntentTemplate = {
  id: string
  domain: 'fault_management' | 'service_assurance' | 'service_fulfillment'
  label: string
  intent: string
  kpiIds: string[]
}

export const INTENT_DOMAIN_LABELS: Record<IntentTemplate['domain'], string> = {
  fault_management: 'Fault Management',
  service_assurance: 'Service Assurance',
  service_fulfillment: 'Service Fulfillment',
}

export const INTENT_TEMPLATES: IntentTemplate[] = [
  // —— Fault Management ——
  {
    id: 'fm-auto-heal-outages',
    domain: 'fault_management',
    label: 'Auto-heal cell/site outages',
    intent: 'Fault remediation: auto-heal cell and site outages when alarm severity is critical; detect, analyze root cause, execute remediation, verify resolution.',
    kpiIds: ['MTTR', 'availability', 'outage_count'],
  },
  {
    id: 'fm-clear-critical-alarms',
    domain: 'fault_management',
    label: 'Clear critical alarms and remediate',
    intent: 'Fault remediation: clear critical alarms and execute automated remediation with verification.',
    kpiIds: ['MTTR', 'alarm_clear_time', 'availability'],
  },
  {
    id: 'fm-reduce-repeat-faults',
    domain: 'fault_management',
    label: 'Reduce repeat faults / root cause correlation',
    intent: 'Fault management: correlate alarms to root cause and reduce repeat faults through targeted remediation.',
    kpiIds: ['MTTR', 'repeat_fault_rate', 'root_cause_accuracy'],
  },
  {
    id: 'fm-proactive-anomaly',
    domain: 'fault_management',
    label: 'Proactive anomaly detection and remediation',
    intent: 'Anomaly management: detect anomalies before customer impact and trigger remediation; verify resolution.',
    kpiIds: ['MTBF', 'MTTR', 'anomaly_detection_rate'],
  },
  // —— Service Assurance ——
  {
    id: 'sa-sla-premium',
    domain: 'service_assurance',
    label: 'Maintain SLA for premium customers',
    intent: 'Service assurance: maintain committed SLA for premium customers; detect breaches, trigger corrective actions, verify compliance.',
    kpiIds: ['SLA_compliance', 'availability', 'latency_p99'],
  },
  {
    id: 'sa-video-quality',
    domain: 'service_assurance',
    label: 'Assure video/streaming quality',
    intent: 'Service assurance: assure video and streaming quality within targets; detect degradation, optimize path, verify MOS and packet loss.',
    kpiIds: ['MOS', 'packet_loss', 'jitter'],
  },
  {
    id: 'sa-enterprise-link',
    domain: 'service_assurance',
    label: 'Assure enterprise link quality',
    intent: 'Service assurance: assure enterprise dedicated link quality; monitor availability, latency, jitter; remediate and verify.',
    kpiIds: ['availability', 'latency', 'jitter'],
  },
  {
    id: 'sa-quality-degradation',
    domain: 'service_assurance',
    label: 'Detect and resolve quality degradation',
    intent: 'Service assurance: detect quality degradation early and resolve before customer impact; closed-loop verify.',
    kpiIds: ['quality_score', 'degradation_events', 'time_to_restore'],
  },
  // —— Service Fulfillment ——
  {
    id: 'sf-zero-touch-activation',
    domain: 'service_fulfillment',
    label: 'Zero-touch service activation',
    intent: 'Service fulfillment: zero-touch activation for new services; validate order, provision, activate, and verify first-time-right.',
    kpiIds: ['activation_time', 'first_time_right', 'order_success_rate'],
  },
  {
    id: 'sf-auto-provisioning',
    domain: 'service_fulfillment',
    label: 'Automated provisioning within target time',
    intent: 'Service fulfillment: automate provisioning to meet target lead time; orchestrate resources, validate, and verify completion.',
    kpiIds: ['provisioning_time', 'order_completion_rate', 'automation_rate'],
  },
  {
    id: 'sf-order-to-activation',
    domain: 'service_fulfillment',
    label: 'Assure order-to-activation flow',
    intent: 'Service fulfillment: assure order-to-activation flow with minimal manual intervention; track and verify end-to-end.',
    kpiIds: ['O2A_duration', 'fulfillment_success_rate', 'manual_touch_count'],
  },
  {
    id: 'sf-self-service-fulfillment',
    domain: 'service_fulfillment',
    label: 'Self-service fulfillment with validation',
    intent: 'Service fulfillment: self-service fulfillment with automated validation and activation; verify accuracy and customer satisfaction.',
    kpiIds: ['fulfillment_accuracy', 'customer_satisfaction', 'activation_time'],
  },
]

/** All unique KPI ids used across templates (for canvas checkbox list). */
export const ALL_KPI_IDS = Array.from(
  new Set(INTENT_TEMPLATES.flatMap((t) => t.kpiIds))
).sort()

/** Group templates by domain for display. */
export function templatesByDomain (): Record<IntentTemplate['domain'], IntentTemplate[]> {
  const out: Record<IntentTemplate['domain'], IntentTemplate[]> = {
    fault_management: [],
    service_assurance: [],
    service_fulfillment: [],
  }
  for (const t of INTENT_TEMPLATES) {
    out[t.domain].push(t)
  }
  return out
}
