import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, type ReactNode } from 'react'
import clsx from 'clsx'
import Button from '@/components/ui/Button'
import { useAuthStore } from '@/stores/authStore'
import { useSessionStore } from '@/stores/sessionStore'
import { useSessionPresenceStore } from '@/stores/sessionPresenceStore'
import ProfileShortcut from '@/components/layout/ProfileShortcut'

const navItems = [
  { to: '/student', label: 'Sessions', roles: ['student'], exact: true },
  { to: '/student/profile', label: 'Profil', roles: ['student'] },
  { to: '/professor', label: 'Professeur', roles: ['professor'] },
  { to: '/admin', label: 'Admin', roles: ['admin'] },
]

const AppShell = ({ children }: { children: ReactNode }) => {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const navigate = useNavigate()
  const sessionsInitialized = useSessionStore((state) => state.initialized)
  const loadSessions = useSessionStore((state) => state.loadSessions)
  const presenceInitialized = useSessionPresenceStore((state) => state.initialized)
  const loadPresence = useSessionPresenceStore((state) => state.load)

  const handleLogout = () => {
    logout()
    navigate('/auth/login', { replace: true })
  }

  useEffect(() => {
    if (!sessionsInitialized) {
      loadSessions()
    }
  }, [sessionsInitialized, loadSessions])

  useEffect(() => {
    if (!presenceInitialized) {
      loadPresence()
    }
  }, [presenceInitialized, loadPresence])

  return (
    <div className="px-6 pb-16">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-brand-200">SmartPresence</p>
            <h1 className="text-2xl font-semibold text-white">ClassPresence Control Center</h1>
          </div>
          <div className="flex items-center gap-4">
            <nav className="flex gap-3 text-sm">
              {navItems
                .filter((item) => !user || item.roles.includes(user.role))
                .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  className={({ isActive }: { isActive: boolean }) =>
                    clsx(
                      'rounded-full px-4 py-2 text-white/80 transition hover:text-white',
                      isActive && 'bg-brand-500 text-white shadow-lg'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            {user && (
              <div className="flex items-center gap-3 text-sm text-white/80">
                <ProfileShortcut />
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-widest">
                  {user.role}
                </span>
                <Button size="sm" variant="outline" onClick={handleLogout}>
                  Déconnexion
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto mt-10 max-w-6xl space-y-10 text-white/90">{children}</main>
    </div>
  )
}

export default AppShell
