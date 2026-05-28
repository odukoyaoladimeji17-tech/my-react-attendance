import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import Register from './pages/Register'
import Viewer from './pages/Viewer'
import AdminViewer from './pages/AdminViewer'
import { auth } from './firebase'
import { onAuthStateChanged, signInWithEmailAndPassword } from 'firebase/auth'
import { FiHome, FiMail, FiLock, FiEye, FiEyeOff, FiLogIn } from 'react-icons/fi'

export default function App() {
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === '1'
  })

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setAuthChecked(true)
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode)
  }, [darkMode])

  const toggleDarkMode = () => {
    const next = !darkMode
    setDarkMode(next)
    localStorage.setItem('darkMode', next ? '1' : '0')
  }

  if (!authChecked) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--bg)', color: 'var(--text)'
      }}>
        <FiHome size={32} />
      </div>
    )
  }

  if (!user) {
    return <LoginScreen />
  }

  return (
    <>
      <Routes>
        <Route path="/admin" element={<AdminViewer />} />
        <Route path="*" element={
          <>
            <Navbar user={user} darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
            <Routes>
              <Route path="/" element={<Register />} />
              <Route path="/viewer" element={<Viewer />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </>
        } />
      </Routes>
    </>
  )
}

function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!email || !password) return setError('Please fill in both fields.')
    setLoading(true)
    setError('')
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (err) {
      const msgs = {
        'auth/user-not-found': 'No account found with this email.',
        'auth/wrong-password': 'Incorrect password.',
        'auth/too-many-requests': 'Too many attempts. Try again later.',
        'auth/invalid-email': 'Invalid email address.',
      }
      setError(msgs[err.code] || 'Sign in failed.')
    }
    setLoading(false)
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,59,44,0.97)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
    }}>
      <div style={{
        background: 'var(--surface)', borderRadius: '20px',
        padding: '2.5rem 2rem', width: 380, maxWidth: '95vw',
        boxShadow: '0 25px 60px rgba(0,0,0,0.35)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            width: 58, height: 58, background: 'var(--brand)', color: '#fff',
            borderRadius: 14, display: 'inline-flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '1.7rem', marginBottom: '0.85rem'
          }}>
            <FiHome />
          </div>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.35rem', fontWeight: 600 }}>Church Register</h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Sign in to mark attendance</p>
        </div>

        {error && (
          <div style={{
            background: 'var(--danger-bg)', border: '1px solid #fecaca', color: 'var(--danger)',
            padding: '0.6rem 0.85rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.8rem'
          }}>{error}</div>
        )}

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <FiMail style={{ marginRight: 4, verticalAlign: 'middle' }} /> Email Address
            </label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com" style={{
                width: '100%', padding: '0.65rem 0.85rem', border: '1.5px solid var(--border)',
                borderRadius: '10px', fontSize: '0.9rem', fontFamily: 'inherit',
                background: 'var(--surface)', color: 'var(--text)', outline: 'none'
              }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <FiLock style={{ marginRight: 4, verticalAlign: 'middle' }} /> Password
            </label>
            <div style={{ position: 'relative' }}>
              <input type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" style={{
                  width: '100%', padding: '0.65rem 0.85rem', border: '1.5px solid var(--border)',
                  borderRadius: '10px', fontSize: '0.9rem', fontFamily: 'inherit',
                  background: 'var(--surface)', color: 'var(--text)', outline: 'none'
                }} />
              <span onClick={() => setShowPwd(!showPwd)}
                style={{ position: 'absolute', right: 12, top: 12, cursor: 'pointer', color: '#888' }}>
                {showPwd ? <FiEyeOff /> : <FiEye />}
              </span>
            </div>
          </div>
          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '0.7rem', borderRadius: '10px', fontSize: '0.9rem',
            fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', border: 'none',
            background: 'var(--brand)', color: '#fff', display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: '0.4rem', opacity: loading ? 0.6 : 1
          }}>
            <FiLogIn /> {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}