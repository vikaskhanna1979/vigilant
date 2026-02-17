import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import ThemeToggle from './ThemeToggle'

type LayoutProps = { children: ReactNode }

const DESIGN_PATHS = ['/intent-canvas', '/designer', '/templates', '/ai-chat']
const OPERATE_PATHS = ['/dashboard']

function currentPhase(pathname: string): 'design' | 'fulfill' | 'assure' | 'remediate' | 'operate' {
  if (pathname === '/' || DESIGN_PATHS.some((p) => pathname.startsWith(p))) return 'design'
  if (OPERATE_PATHS.some((p) => pathname.startsWith(p))) return 'operate'
  return 'design'
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const phase = currentPhase(location.pathname)

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-nav-group">
          <div className="sidebar-nav-group-title">Design</div>
          <nav>
            <NavLink to="/intent-canvas" className={({ isActive }) => (isActive ? 'active' : '')}>Intent & KPI Canvas</NavLink>
            <NavLink to="/designer" className={({ isActive }) => (isActive ? 'active' : '')}>Closed-Loop Designer</NavLink>
            <NavLink to="/templates" className={({ isActive }) => (isActive ? 'active' : '')}>Templates</NavLink>
            <NavLink to="/ai-chat" className={({ isActive }) => (isActive ? 'active' : '')}>Intent AI Assistant</NavLink>
          </nav>
        </div>
        <div className="sidebar-nav-group">
          <div className="sidebar-nav-group-title">Operate</div>
          <nav>
            <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>Dashboard</NavLink>
          </nav>
        </div>
      </aside>
      <main className="main">
        <div className="lifecycle-strip" aria-label="Programmable network lifecycle">
          <span className={`phase phase-design ${phase === 'design' ? 'active' : ''}`}>Design</span>
          <span className="arrow">→</span>
          <span className={`phase phase-fulfill ${phase === 'fulfill' ? 'active' : ''}`}>Fulfill</span>
          <span className="arrow">→</span>
          <span className={`phase phase-assure ${phase === 'assure' ? 'active' : ''}`}>Assure</span>
          <span className="arrow">→</span>
          <span className={`phase phase-remediate ${phase === 'remediate' ? 'active' : ''}`}>Remediate</span>
          <span className="arrow">→</span>
          <span className={`phase phase-operate ${phase === 'operate' ? 'active' : ''}`}>Operate</span>
          <div className="theme-toggle-wrap">
            <ThemeToggle />
          </div>
        </div>
        <div className="main-content">{children}</div>
      </main>
    </div>
  )
}
