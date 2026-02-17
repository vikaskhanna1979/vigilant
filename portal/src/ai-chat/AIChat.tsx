import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import AskAI from '../components/AskAI'
import IntentCard from '../components/IntentCard'
import KPIBadges from '../components/KPIBadges'
import { INTENT_TEMPLATES, INTENT_DOMAIN_LABELS, templatesByDomain, type IntentTemplate } from '../data/intentTemplates'

const INTENT_API = import.meta.env.VITE_INTENT_API_URL || 'http://localhost:8005'

const BY_DOMAIN = templatesByDomain()
const DOMAINS = (['fault_management', 'service_assurance', 'service_fulfillment'] as const)

export default function AIChat() {
  const location = useLocation()
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([])
  const [input, setInput] = useState('')
  const [suggestedKpiIds, setSuggestedKpiIds] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [applyResult, setApplyResult] = useState('')

  useEffect(() => {
    const templateId = (location.state as { templateId?: string })?.templateId
    if (templateId) {
      const t = INTENT_TEMPLATES.find((x) => x.id === templateId)
      if (t) {
        setInput(t.intent)
        setSuggestedKpiIds(t.kpiIds)
      }
    }
  }, [location.state])

  const usePreset = (preset: IntentTemplate) => {
    setInput(preset.intent)
    setSuggestedKpiIds(preset.kpiIds)
  }

  const send = async () => {
    if (!input.trim()) return
    const userMsg = { role: 'user', content: input }
    setMessages((m) => [...m, userMsg])
    setInput('')
    setLoading(true)
    setApplyResult('')
    try {
      const r = await fetch(`${INTENT_API}/api/v1/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMsg], context: { section_id: 'ai-chat' } }),
      })
      const data = await r.json()
      setMessages((m) => [...m, { role: 'assistant', content: data.message?.content || '' }])
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Intent service unavailable.' }])
    }
    setLoading(false)
  }

  const apply = async () => {
    const intentText = input.trim() || [...messages].reverse().find((m) => m.role === 'user')?.content
    if (!intentText) return
    setLoading(true)
    setApplyResult('')
    try {
      const r = await fetch(`${INTENT_API}/api/v1/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent_text: intentText,
          kpi_ids: suggestedKpiIds.length > 0 ? suggestedKpiIds : undefined,
          create_loop: true,
        }),
      })
      const data = await r.json()
      setApplyResult(data.success ? `Loop created: ${data.loop_id}. View in Dashboard or Designer.` : data.message || 'Apply failed')
    } catch (e) {
      setApplyResult('Apply failed. Is intent-service and closed-loop-api running?')
    }
    setLoading(false)
  }

  return (
    <>
      <div className="section-header">
        <h1>Intent AI Assistant</h1>
        <AskAI sectionId="ai-chat" sectionTitle="Intent AI Assistant" />
      </div>
      <p>Define intent in natural language; get use-case and KPI suggestions; apply to create a closed loop.</p>
      <div style={{ marginBottom: '1rem' }}>
        <span style={{ fontSize: '0.875rem', color: '#9ca3af' }}>Telco/ISP intent templates (by domain):</span>
        {DOMAINS.map((domain) => (
          <div key={domain} style={{ marginTop: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#6b7280', marginRight: '0.5rem' }}>{INTENT_DOMAIN_LABELS[domain]}:</span>
            <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.35rem', verticalAlign: 'middle' }}>
              {(BY_DOMAIN[domain] || []).map((preset) => (
                <div key={preset.id} style={{ display: 'inline-block' }}>
                  <IntentCard domain={preset.domain} label={preset.label} intent={preset.intent} compact showFlow={false} onClick={() => usePreset(preset)} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {suggestedKpiIds.length > 0 && (
        <div style={{ marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '0.875rem', color: '#9ca3af', marginRight: '0.35rem' }}>Suggested KPIs:</span>
          <KPIBadges kpiIds={suggestedKpiIds} compact />
        </div>
      )}
      <div style={{ background: '#1a1d23', borderRadius: 8, padding: '1rem', maxWidth: 640 }}>
        <div style={{ minHeight: 200, marginBottom: '1rem' }}>
          {messages.length === 0 && <div style={{ color: '#6b7280' }}>Send a message to start.</div>}
          {messages.map((msg, i) => (
            <div key={i} style={{ marginBottom: '0.75rem', padding: '0.5rem', background: msg.role === 'user' ? '#252830' : 'transparent', borderRadius: 4 }}>
              <strong>{msg.role === 'user' ? 'You' : 'AI'}:</strong> {msg.content}
            </div>
          ))}
        </div>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="e.g. Auto-heal cell outages"
          style={{ width: '100%', padding: '0.5rem', background: '#252830', border: '1px solid #3d4149', borderRadius: 4, color: '#e2e4e9', marginBottom: '0.5rem' }}
        />
        <div>
          <button type="button" className="ask-ai-btn" onClick={send} disabled={loading}>Send</button>
          <button type="button" className="ask-ai-btn" style={{ marginLeft: '0.5rem', background: '#059669' }} onClick={apply} disabled={loading}>Apply (create loop)</button>
        </div>
        {applyResult && <div style={{ marginTop: '0.75rem', padding: '0.5rem', background: '#252830', borderRadius: 4, fontSize: '0.9rem' }}>{applyResult}</div>}
      </div>
    </>
  )
}
