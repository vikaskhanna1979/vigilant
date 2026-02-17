import { useState } from 'react'

type AskAIProps = {
  sectionId: string
  sectionTitle: string
  context?: Record<string, unknown>
}

const INTENT_API = import.meta.env.VITE_INTENT_API_URL || 'http://localhost:8005'

export default function AskAI({ sectionId, sectionTitle, context }: AskAIProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [reply, setReply] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAsk = async () => {
    if (!query.trim()) return
    setLoading(true)
    setReply('')
    try {
      const r = await fetch(`${INTENT_API}/api/v1/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: query }],
          context: { section_id: sectionId, ...context },
        }),
      })
      const data = await r.json()
      setReply(data.message?.content || 'No response.')
    } catch (e) {
      setReply('Ask AI is unavailable. Check intent-service is running and VITE_INTENT_API_URL.')
    }
    setLoading(false)
  }

  return (
    <>
      <button type="button" className="ask-ai-btn" onClick={() => setOpen(true)} aria-label="Ask AI">
        Ask AI
      </button>
      {open && (
        <div className="ask-ai-panel">
          <button type="button" className="close" onClick={() => setOpen(false)} aria-label="Close">×</button>
          <h3>Ask AI – {sectionTitle}</h3>
          <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>Context-aware help for this section.</p>
          <input
            placeholder="Ask a question..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
          />
          <button type="button" className="ask-ai-btn" style={{ marginTop: '0.5rem' }} onClick={handleAsk} disabled={loading}>
            {loading ? 'Sending…' : 'Send'}
          </button>
          {reply && <div className="reply">{reply}</div>}
        </div>
      )}
    </>
  )
}
