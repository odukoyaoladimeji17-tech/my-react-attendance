import { useState, useEffect } from 'react'
import { db, auth } from '../firebase'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'
import { FiDownload, FiPrinter, FiCheckCircle, FiX, FiChevronDown, FiAlertTriangle, FiShield, FiGrid, FiMail, FiLock, FiEye, FiEyeOff, FiLogIn, FiMoon, FiSun, FiSearch, FiLayers, FiFolder } from 'react-icons/fi'

// ── Admin emails ──
const ADMIN_EMAILS = ['odukoyaoladimeji17@gmail.com']

// ── Categories ── add yours here
const CATEGORIES = ['Category 1', 'Category 2', 'Category 3']

export default function AdminViewer() {
  // state
  const [allDocs, setAllDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState('present')
  const [activeCategory, setActiveCategory] = useState('all')
  const [filterMonth, setFilterMonth] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const navigate = useNavigate()

  // dark mode
  useEffect(() => {
    document.body.classList.toggle('dark', darkMode)
  }, [darkMode])

  // auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setAuthChecked(true)
      setIsAdmin(u && ADMIN_EMAILS.includes(u.email))
    })
    return () => unsub()
  }, [])

  // firestore listener
  useEffect(() => {
    if (!isAdmin) return
    setLoading(true)
    const q = query(collection(db, 'attendance'), orderBy('submittedAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      const docs = []
      snap.forEach(doc => docs.push({ id: doc.id, ...doc.data() }))
      setAllDocs(docs)
      setLoading(false)
    }, (err) => {
      console.error(err)
      setError('Could not load records.')
      setLoading(false)
    })
    return () => unsub()
  }, [isAdmin])

  // ── loading ──
  if (!authChecked) {
    return (
      <div style={styles.center}><FiShield size={24} /> Checking access...</div>
    )
  }

  // ── not logged in ──
  if (!user) return <AdminLoginScreen />

  // ── not admin ──
  if (!isAdmin) {
    return (
      <div style={{ ...styles.center, flexDirection: 'column', gap: '1rem', padding: '2rem' }}>
        <FiShield size={48} color="#b91c1c" />
        <h2 style={{ fontSize: '1.3rem' }}>Access Denied</h2>
        <p style={{ color: '#666' }}>Logged in as: {user.email}</p>
        <button onClick={() => signOut(auth)} style={styles.btn}>Sign Out</button>
      </div>
    )
  }

  // ── Get unique groups from all docs ──
  const allGroups = [...new Set(allDocs.map(d => d.group).filter(Boolean))].sort()

  // ── filter logic ──
  const filtered = allDocs.filter(d => {
    const cat = activeCategory === 'all' || d.category === activeCategory
    const mon = !filterMonth || d.month === filterMonth
    const search = !searchQuery || 
      (d.group || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.markerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.entries || []).some(e => (e.name || '').toLowerCase().includes(searchQuery.toLowerCase()))
    return cat && mon && search
  })

  const totalPresent = filtered.reduce((s, d) => s + (d.totalPresent || d.entries?.length || 0), 0)
  const latest = filtered.find(d => d.submittedAt)

  const toggleSession = (idx) => {
    const b = document.getElementById('abody-' + idx)
    const a = document.getElementById('aarrow-' + idx)
    if (b) b.style.display = b.style.display === 'block' ? 'none' : 'block'
    if (a) a.style.transform = a.style.transform === 'rotate(180deg)' ? '' : 'rotate(180deg)'
  }

  const exportCSV = () => {
    if (!filtered.length) return alert('Nothing to export.')
    const rows = [['Category','Group','Month','Marked By','Submitted','Name','Phone','Date']]
    filtered.forEach(doc => {
      const t = doc.submittedAt ? doc.submittedAt.toDate().toLocaleString('en-GB') : '—'
      ;(doc.entries || []).forEach(e => rows.push([doc.category||'', doc.group||'', doc.monthLabel||'', doc.markerName||'', t, e.name||'', e.phone||'', e.dateAttended||'']))
    })
    const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g,'""') + '"').join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'attendance.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const bg = darkMode ? '#111' : '#fff'
  const textColor = darkMode ? '#e5e5e5' : '#111'
  const muted = darkMode ? '#999' : '#666'
  const border = darkMode ? '#333' : '#e5e5e5'
  const cardBg = darkMode ? '#1a1a1a' : '#fff'
  const headerBg = darkMode ? '#1a3a2a' : '#0f3b2c'
  const inputBg = darkMode ? '#222' : '#f9f9f9'

  return (
    <div style={{ minHeight: '100vh', background: bg, color: textColor, fontFamily: 'Inter, sans-serif' }}>
      {/* top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.5rem', borderBottom: '1px solid ' + border, background: cardBg, flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
          <FiShield /> Admin Records
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button onClick={() => setDarkMode(!darkMode)} style={{ background: 'none', border: '1px solid ' + border, borderRadius: 6, padding: '0.3rem 0.5rem', cursor: 'pointer', color: textColor, fontSize: '1rem' }}>
            {darkMode ? <FiSun /> : <FiMoon />}
          </button>
          <span style={{ fontSize: '0.8rem', color: muted }}>{user.email}</span>
          <button onClick={() => navigate('/')} style={{ ...styles.smallBtn, background: 'transparent', border: '1px solid ' + border, color: textColor }}>← Register</button>
          <button onClick={() => signOut(auth)} style={{ ...styles.smallBtn, background: 'transparent', border: '1px solid ' + border, color: textColor }}>Sign Out</button>
        </div>
      </div>

      {/* main content */}
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '2rem 1rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.3rem' }}>Attendance Records</h1>
        <p style={{ color: muted, fontSize: '0.9rem', marginBottom: '1.5rem' }}>All submitted registers appear here in real time.</p>

        {/* error */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.7rem 1rem', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', marginBottom: '1rem', fontSize: '0.85rem' }}>
            <FiAlertTriangle /> {error}
          </div>
        )}

        {/* ═══════════════════════════════════════════
             SEARCH BAR + CATEGORY DROPDOWN
             ═══════════════════════════════════════════ */}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.25rem', alignItems: 'center' }}>
          {/* Search input */}
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 400 }}>
            <FiSearch size={16} style={{ position: 'absolute', left: 12, top: 12, color: muted }} />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by group, name, category..."
              style={{
                width: '100%', padding: '0.55rem 0.85rem 0.55rem 2.3rem',
                border: '1.5px solid ' + border, borderRadius: 8,
                fontSize: '0.88rem', fontFamily: 'inherit',
                background: inputBg, color: textColor, outline: 'none'
              }}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} style={{
                position: 'absolute', right: 8, top: 9,
                background: 'none', border: 'none', cursor: 'pointer',
                color: muted, fontSize: '1rem', padding: '0.2rem'
              }}>
                <FiX size={14} />
              </button>
            )}
          </div>

          {/* Category dropdown */}
          <div style={{ position: 'relative' }}>
            <select
              value={activeCategory}
              onChange={e => setActiveCategory(e.target.value)}
              style={{
                padding: '0.55rem 2rem 0.55rem 0.75rem',
                border: '1.5px solid ' + border, borderRadius: 8,
                fontSize: '0.88rem', fontFamily: 'inherit',
                background: inputBg, color: textColor, cursor: 'pointer',
                outline: 'none', appearance: 'none', minWidth: 180
              }}
            >
              <option value="all">📂 All Categories</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>📂 {cat}</option>
              ))}
            </select>
            <FiChevronDown size={14} style={{ position: 'absolute', right: 10, top: 13, color: muted, pointerEvents: 'none' }} />
          </div>

          {/* Month filter */}
          <input
            type="month"
            value={filterMonth}
            onChange={e => setFilterMonth(e.target.value)}
            style={{
              padding: '0.55rem 0.75rem', border: '1.5px solid ' + border,
              borderRadius: 8, fontSize: '0.88rem', fontFamily: 'inherit',
              background: inputBg, color: textColor, outline: 'none'
            }}
          />

          {/* Clear filters */}
          {(searchQuery || filterMonth || activeCategory !== 'all') && (
            <button onClick={() => { setSearchQuery(''); setFilterMonth(''); setActiveCategory('all') }}
              style={{ ...styles.smallBtn, background: 'transparent', border: '1px solid ' + border, color: textColor }}>
              <FiX size={13} /> Clear
            </button>
          )}
        </div>

        {/* ═══════════════════════════════════════════
             SEARCH RESULTS COUNT
             ═══════════════════════════════════════════ */}
        {searchQuery && (
          <div style={{ marginBottom: '0.75rem', fontSize: '0.82rem', color: muted }}>
            {filtered.length} result{filtered.length !== 1 ? 's' : ''} for "{searchQuery}"
          </div>
        )}

        {/* stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
          {[
            ['Sessions', filtered.length],
            ['Total Present', totalPresent],
            ['Groups', new Set(filtered.map(d => d.group).filter(Boolean)).size],
            ['Last Saved', latest?.submittedAt ? latest.submittedAt.toDate().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—']
          ].map(([label, value]) => (
            <div key={label} style={{ background: cardBg, border: '1px solid ' + border, borderRadius: 10, textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#0f3b2c' }}>{value}</div>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, color: muted, textTransform: 'uppercase', marginTop: '0.2rem' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* present / absent toggle + actions */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', background: cardBg, border: '1px solid ' + border, borderRadius: 8, padding: '0.25rem' }}>
            {['present', 'absent'].map(mode => (
              <button key={mode} onClick={() => setViewMode(mode)} style={{
                padding: '0.35rem 0.8rem', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600,
                border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                background: viewMode === mode ? '#0f3b2c' : 'transparent',
                color: viewMode === mode ? '#fff' : muted
              }}>
                {mode === 'present' ? <FiCheckCircle size={13} style={{ marginRight: 4 }} /> : <FiX size={13} style={{ marginRight: 4 }} />}
                {mode === 'present' ? 'Present' : 'Absent'}
              </button>
            ))}
          </div>
          <button onClick={exportCSV} style={{ ...styles.smallBtn, background: '#0f3b2c', color: '#fff' }}><FiDownload size={13} /> Export</button>
          <button onClick={() => window.print()} style={{ ...styles.smallBtn, background: cardBg, color: textColor, border: '1px solid ' + border }}><FiPrinter size={13} /> Print</button>
        </div>

        {/* loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '3rem', color: muted }}>
            <div style={{ width: 22, height: 22, border: '2.5px solid ' + border, borderTopColor: '#0f3b2c', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto 0.75rem' }} />
            Loading records...
          </div>
        )}

        {/* ═══════════════════════════════════════════
             EMPTY STATE — No results found
             SKELETON: Replace the image with your own
             ═══════════════════════════════════════════ */}
        {!loading && !filtered.length && (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: muted }}>
            {/*image*/}
            <div style={{
              width: 180, height: 180, margin: '0 auto 1.25rem',
              background: darkMode ? '#222' : '#f0f0f0',
              borderRadius: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2px dashed ' + border
            }}>
              <img src="https://th.bing.com/th/id/OIP.tYVDWODHRVOO3183pbPKBAHaHa?w=153&h=180&c=7&r=0&o=7&pid=1.7&rm=3" alt="No register" style={{ width: 180, height: 180, objectFit: 'contain' }} />
            </div>
            {/* ── END image ── */}

            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: textColor, marginBottom: '0.4rem' }}>
              {searchQuery ? 'No Results Found' : 'No Records Yet'}
            </h3>
            <p style={{ fontSize: '0.88rem', maxWidth: 400, margin: '0 auto' }}>
              {searchQuery
                ? `No attendance records match "${searchQuery}". Try a different search term.`
                : 'Attendance registers submitted by teachers will appear here in real time.'}
            </p>
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} style={{ ...styles.btn, marginTop: '1rem' }}>
                Clear Search
              </button>
            )}
          </div>
        )}

        {/* records list */}
        {!loading && filtered.map((doc, idx) => {
          const all = doc.entries || []
          const entries = viewMode === 'present' ? all.filter(e => e.dateAttended && e.dateAttended !== '—') : all.filter(e => !e.dateAttended || e.dateAttended === '—')
          const time = doc.submittedAt ? doc.submittedAt.toDate().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

          return (
            <div key={doc.id} style={{ background: cardBg, border: '1px solid ' + border, borderRadius: 12, overflow: 'hidden', marginBottom: '0.75rem' }}>
              <div onClick={() => toggleSession(idx)} style={{ padding: '0.75rem 1rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', background: headerBg, color: '#fff' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {doc.category && <span style={{ opacity: 0.7, marginRight: '0.4rem', fontSize: '0.75rem' }}>[{doc.category}]</span>}
                    {doc.group || '—'} — {doc.monthLabel || doc.month || '—'}
                  </div>
                  <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>{doc.markerName || '—'} · {time}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ background: 'rgba(255,255,255,0.2)', padding: '0.15rem 0.6rem', borderRadius: 12, fontSize: '0.75rem', fontWeight: 600 }}>{entries.length} {viewMode}</span>
                  <FiChevronDown id={'aarrow-' + idx} style={{ transition: 'transform 0.2s' }} />
                </div>
              </div>
              <div id={'abody-' + idx} style={{ display: idx === 0 ? 'block' : 'none' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: darkMode ? '#222' : '#f9f9f9' }}>
                      <th style={thStyle}>#</th>
                      <th style={thStyle}>Name</th>
                      <th style={thStyle}>Phone</th>
                      <th style={thStyle}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!entries.length ? (
                      <tr><td colSpan={4} style={{ padding: '1.5rem', textAlign: 'center', color: muted }}>Nothing to show in this view.</td></tr>
                    ) : entries.map((e, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid ' + border }}>
                        <td style={tdStyle}>{i + 1}</td>
                        <td style={{ ...tdStyle, fontWeight: 600 }}>{e.name || '—'}</td>
                        <td style={tdStyle}>{e.phone || '—'}</td>
                        <td style={tdStyle}><span style={{ padding: '0.1rem 0.5rem', borderRadius: 10, fontSize: '0.72rem', background: darkMode ? '#1a3a2a' : '#eaf5ef', color: '#0f3b2c', fontWeight: 500 }}>{e.dateAttended || e.sundayAttended || e.dayPresent || '—'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Admin Login Screen ──
function AdminLoginScreen() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const login = async (e) => {
    e.preventDefault()
    if (!email || !pass) return setErr('Fill in both fields.')
    setLoading(true); setErr('')
    try { await signInWithEmailAndPassword(auth, email, pass) }
    catch (er) {
      const m = { 'auth/user-not-found': 'No account found.', 'auth/wrong-password': 'Wrong password.', 'auth/too-many-requests': 'Too many tries.', 'auth/invalid-email': 'Bad email.' }
      setErr(m[er.code] || 'Login failed.')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111' }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '2.5rem 2rem', width: 360, maxWidth: '92vw', boxShadow: '0 20px 50px rgba(0,0,0,0.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ width: 50, height: 50, borderRadius: 12, background: '#0f3b2c', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', marginBottom: '0.75rem' }}><FiShield /></div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Admin Access</h2>
          <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.2rem' }}>Sign in to view all records</p>
        </div>
        {err && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '0.5rem 0.8rem', borderRadius: 8, fontSize: '0.8rem', marginBottom: '1rem' }}>{err}</div>}
        <form onSubmit={login}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#444', display: 'block', marginBottom: '0.3rem' }}><FiMail size={12} style={{ marginRight: 4 }} /> Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@church.com" style={{ width: '100%', padding: '0.6rem 0.8rem', border: '1.5px solid #ddd', borderRadius: 8, fontSize: '0.9rem', fontFamily: 'inherit' }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#444', display: 'block', marginBottom: '0.3rem' }}><FiLock size={12} style={{ marginRight: 4 }} /> Password</label>
            <div style={{ position: 'relative' }}>
              <input type={show ? 'text' : 'password'} value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••" style={{ width: '100%', padding: '0.6rem 0.8rem', border: '1.5px solid #ddd', borderRadius: 8, fontSize: '0.9rem', fontFamily: 'inherit' }} />
              <span onClick={() => setShow(!show)} style={{ position: 'absolute', right: 10, top: 10, cursor: 'pointer', color: '#888' }}>{show ? <FiEyeOff /> : <FiEye />}</span>
            </div>
          </div>
          <button type="submit" disabled={loading} style={{ width: '100%', padding: '0.65rem', borderRadius: 8, background: '#0f3b2c', color: '#fff', border: 'none', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: loading ? 0.6 : 1 }}>
            <FiLogIn /> {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}

const thStyle = { padding: '0.5rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', color: '#666', borderBottom: '1px solid #e5e5e5' }
const tdStyle = { padding: '0.4rem 0.75rem', fontSize: '0.85rem' }

const styles = {
  center: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: '0.5rem', color: '#666' },
  btn: { padding: '0.5rem 1.2rem', borderRadius: 8, background: '#0f3b2c', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' },
  smallBtn: { padding: '0.4rem 0.8rem', borderRadius: 7, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }
}