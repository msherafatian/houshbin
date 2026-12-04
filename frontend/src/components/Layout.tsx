import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Eye,
  LayoutDashboard,
  Database,
  ShieldCheck,
  Activity,
  Brain,
  FlaskConical,
  UploadCloud,
  GitBranch,
} from 'lucide-react'

const navigation = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'Datasets', path: '/datasets', icon: Database },
  { label: 'Data integrity', path: '/integrity', icon: ShieldCheck },
  { label: 'Outcomes', path: '/outcomes', icon: Activity },
  { label: 'AI laboratory', path: '/models', icon: Brain },
  { label: 'Experiments', path: '/experiments', icon: FlaskConical },
  { label: 'Contribute', path: '/contribute', icon: UploadCloud },
  { label: 'Predict', path: '/predict', icon: Activity },
]

export default function Layout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Eye size={38} strokeWidth={1.6} />
          <div>
            <strong>HOUSHBIN</strong>
            <span lang="fa" dir="rtl">هوش‌بین</span>
          </div>
        </div>

        <p className="brand-tagline">
          Where vision meets intelligence
        </p>

        <div className="nav-heading">
          RESEARCH PLATFORM
        </div>

        <nav>
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        
        <NavLink
          to="/login"
          className="account-navigation"
        >
          <span>Account / Sign in</span>
        </NavLink>
        </nav>
        

        <div className="sidebar-footer">
          <a
            href="https://github.com/msherafatian/houshbin"
            target="_blank"
            rel="noreferrer"
          >
            <GitBranch size={18} />
            Source repository
          </a>
          <span>HOUSHBIN v0.1.0</span>
          <span>Experimental research platform</span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <span>Ophthalmic Intelligence Platform</span>
          <span className="research-label">
            Research use only
          </span>
        </header>

        <main className="main-content">
          {children}
        </main>

        <footer className="main-footer">
          HOUSHBIN — Ophthalmic data integration,
          predictive intelligence and collaborative research.
          Not for clinical decision-making.
        </footer>
      </div>
    </div>
  )
}
