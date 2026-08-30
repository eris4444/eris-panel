import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Users2, Network, ArrowUpRight, Settings as SettingsIcon, LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '../store/auth'

const nav = [
  { to: '/', label: 'داشبورد', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'کاربران', icon: Users2 },
  { to: '/inbounds', label: 'اینباندها', icon: Network },
  { to: '/outbounds', label: 'اوت‌باندها', icon: ArrowUpRight },
  { to: '/settings', label: 'تنظیمات', icon: SettingsIcon },
]

export default function Layout() {
  const { username, logout } = useAuth()

  return (
    <div className="min-h-screen flex bg-eris-bg bg-grid-glow">
      <aside className="w-64 shrink-0 glass border-l-0 border-r border-eris-border flex flex-col p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-2 py-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-eris-primary to-eris-accent flex items-center justify-center shadow-glow">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-bold text-gradient text-lg leading-none">Eris Panel</div>
            <div className="text-[11px] text-eris-muted mt-1">Xray Core Manager</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                  isActive
                    ? 'bg-eris-primary/15 text-white border border-eris-primary/40 shadow-glow'
                    : 'text-eris-muted hover:bg-white/5 hover:text-eris-text border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-eris-border pt-3 mt-3">
          <div className="flex items-center justify-between px-2">
            <div>
              <div className="text-sm font-medium">{username || 'admin'}</div>
              <div className="text-[11px] text-eris-muted">مدیر کل</div>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-eris-danger/15 text-eris-danger transition"
              title="خروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-6 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  )
}
