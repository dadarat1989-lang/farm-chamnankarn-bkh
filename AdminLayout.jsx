import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearSession, getSession } from '../lib/supabaseClient'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'แดชบอร์ด', icon: '📊' },
  { to: '/candidates', label: 'รายชื่อทั้งหมด', icon: '📋' },
  { to: '/reviewers', label: 'กรรมการผู้อ่าน', icon: '👥' },
  { to: '/notifications', label: 'การแจ้งเตือน', icon: '🔔' },
  { to: '/settings', label: 'ตั้งค่า', icon: '⚙️' },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const session = getSession()

  function logout() {
    clearSession()
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside
        style={{
          width: 220,
          flexShrink: 0,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border)',
          padding: '20px 14px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px', marginBottom: 28 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: 'var(--accent-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              fontSize: 18,
            }}
          >
            📑
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>
            แฟ้มทะเบียนรายชื่อ
            <br />
            ชำนาญการ รพ.บึงกาฬ
          </span>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 'var(--radius)',
                textDecoration: 'none',
                color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-bg)' : 'transparent',
                fontSize: 14,
                fontWeight: isActive ? 600 : 400,
              })}
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button className="ghost" onClick={logout} style={{ textAlign: 'left' }}>
          ออกจากระบบ
        </button>
      </aside>

      <main style={{ flex: 1, minWidth: 0 }}>
        <header
          style={{
            height: 56,
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: '0 24px',
            background: 'var(--bg-surface-2)',
          }}
        >
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            แอดมิน{session?.name ? `: ${session.name}` : ''}
          </span>
        </header>
        <div style={{ padding: 24 }}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
