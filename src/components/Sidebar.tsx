'use client'
import { signOut, useSession } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'

const navItems = [
  { href: '/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/dashboard/viagens', icon: '🗺️', label: 'Viagens' },
  { href: '/dashboard/relatorios', icon: '📈', label: 'Relatórios' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const initials = session?.user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'U'

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🚗</div>
        <div>
          <h2>Painel Motorista</h2>
          <span>Controle de Viagens</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{initials}</div>
          <div>
            <div className="user-name">{session?.user?.name || 'Motorista'}</div>
            <div className="user-email">{session?.user?.email}</div>
          </div>
        </div>
        <button className="btn-logout" onClick={() => signOut({ callbackUrl: '/login' })}>
          <span>🚪</span> Sair
        </button>
      </div>
    </aside>
  )
}
