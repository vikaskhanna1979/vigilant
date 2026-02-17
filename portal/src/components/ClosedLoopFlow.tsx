/**
 * Small horizontal flow indicator: Detect → Analyze → Decide → Execute → Verify
 */
export default function ClosedLoopFlow() {
  const steps = ['Detect', 'Analyze', 'Decide', 'Execute', 'Verify']
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem', color: '#6b7280' }}>
      {steps.map((s, i) => (
        <span key={s}>
          <span style={{ padding: '0.1rem 0.25rem', background: '#252830', borderRadius: 3 }}>{s}</span>
          {i < steps.length - 1 && <span style={{ marginLeft: '0.2rem', color: '#4b5563' }}>→</span>}
        </span>
      ))}
    </div>
  )
}
