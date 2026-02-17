import { Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import Layout from './components/Layout'
import IntentCanvas from './intent-canvas/IntentCanvas'
import Designer from './designer/Designer'
import Dashboard from './dashboard/Dashboard'
import Templates from './templates/Templates'
import AIChat from './ai-chat/AIChat'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/intent-canvas" element={<IntentCanvas />} />
        <Route path="/designer" element={<Designer />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/ai-chat" element={<AIChat />} />
      </Routes>
    </Layout>
  )
}

export default App
