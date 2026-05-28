import { Link, useLocation } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { FiHome, FiClipboard, FiLogOut, FiMoon, FiSun, FiCircle } from 'react-icons/fi'

export default function Navbar({ user, darkMode, toggleDarkMode }) {
  const location = useLocation()

  const handleLogout = () => {
    if (confirm('Sign out?')) signOut(auth)
  }

  return (
    <nav style={{
      background: 'var(--surface)', borderBottom: '1px solid var(--border)',
      padding: '0 1.5rem', height: 60, display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 100,
      boxShadow: 'var(--shadow-sm)'
    }}>
      <Link to="/" style={{
        display: 'flex', alignItems: 'center', gap: '0.6rem',
        fontFamily: '"Playfair Display", serif', fontSize: '1.1rem',
        fontWeight: 600, color: 'var(--brand)', textDecoration: 'none'
      }}>
        <div style={{
          width: 34, height: 34, background: 'var(--brand)', color: '#fff',
          borderRadius: '6px', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: '1rem'
        }}>
          <FiHome />
        </div>
        Church Register
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.73rem', fontWeight: 500, color: 'var(--success)' }}>
          <FiCircle size={7} fill="var(--success)" /> Live
        </span>

        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          <FiCircle size={7} fill="var(--success)" /> {user?.email}
        </span>

        <button onClick={toggleDarkMode} title="Toggle dark mode" style={{
          background: 'none', border: '1.5px solid var(--border)', borderRadius: '6px',
          cursor: 'pointer', fontSize: '1.1rem', padding: '0.3rem 0.5rem',
          color: 'var(--text)'
        }}>
          {darkMode ? <FiSun /> : <FiMoon />}
        </button>

        <Link to="/" style={{
          fontSize: '0.82rem', color: location.pathname === '/' ? 'var(--brand)' : 'var(--text-secondary)',
          textDecoration: 'none', padding: '0.4rem 0.75rem', borderRadius: '6px',
          background: location.pathname === '/' ? 'var(--brand-ghost)' : 'transparent',
          fontWeight: location.pathname === '/' ? 600 : 500
        }}>
          <FiClipboard style={{ marginRight: 4, verticalAlign: 'middle' }} /> Register
        </Link>

        <Link to="/viewer" style={{
          fontSize: '0.82rem', color: location.pathname === '/viewer' ? 'var(--brand)' : 'var(--text-secondary)',
          textDecoration: 'none', padding: '0.4rem 0.75rem', borderRadius: '6px',
          background: location.pathname === '/viewer' ? 'var(--brand-ghost)' : 'transparent',
          fontWeight: location.pathname === '/viewer' ? 600 : 500
        }}>
          <FiClipboard style={{ marginRight: 4, verticalAlign: 'middle' }} /> Records
        </Link>

        <button onClick={handleLogout} style={{
          background: 'transparent', color: 'var(--text-secondary)', border: '1.5px solid transparent',
          padding: '0.4rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem',
          fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
          display: 'flex', alignItems: 'center', gap: '0.3rem'
        }}>
          <FiLogOut /> Sign Out
        </button>
      </div>
    </nav>
  )
}