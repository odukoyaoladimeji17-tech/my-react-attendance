import { useState, useEffect } from 'react'
import { db, auth } from '../firebase'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'
import { FiDownload, FiPrinter, FiCheckCircle, FiX, FiChevronDown, FiAlertTriangle, FiShield, FiArrowLeft, FiLayers, FiGrid } from 'react-icons/fi'

const ADMIN_EMAILS = ['odukoyaoladimeji17@gmail.com']

// ═══════════════════════════════════════════
// CATEGORIES — Add your own here
// These will show as tabs at the top
// ═══════════════════════════════════════════
const CATEGORIES = [
  'Category 1',
  'Category 2',
  'Category 3',
  // Add more categories here
]

export default function Viewer() {
  const [allDocs, setAllDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState('present')
  const [activeCategory, setActiveCategory] = useState('all') // 'all' or one of CATEGORIES
  const [filterMonth, setFilterMonth] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)
  const navigate = useNavigate()

  // Check admin
  useEffect(() => {
    const user = auth.currentUser
    if (!user) { navigate('/'); return }
    if (!ADMIN_EMAILS.includes(user.email)) {
      alert('⛔ Access Denied')
      signOut(auth)
      navigate('/')
      return
    }
    setIsAdmin(true)
    setChecking(false)
  }, [navigate])

  // Real-time listener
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
      setError('Failed to load records.')
      setLoading(false)
    })
    return () => unsub()
  }, [isAdmin])

  if (checking) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh', color: 'var(--text-muted)' }}>
        <FiShield size={24} style={{ marginRight: 8 }} /> Verifying access...
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
        <FiShield size={48} style={{ marginBottom: '1rem', color: 'var(--danger)' }} />
        <h2 style={{ fontFamily: '"Playfair Display", serif', marginBottom: '0.5rem' }}>Access Denied</h2>
        <p>You do not have permission to view this page.</p>
        <button onClick={() => { signOut(auth); navigate('/') }} style={{
          marginTop: '1.5rem', padding: '0.6rem 1.5rem', borderRadius: '10px',
          background: 'var(--brand)', color: '#fff', border: 'none', cursor: 'pointer',
          fontSize: '0.9rem', fontWeight: 600, fontFamily: 'inherit'
        }}><FiArrowLeft style={{ marginRight: 6 }} /> Back to Register</button>
      </div>
    )
  }

  // Filter by category
  const filtered = allDocs.filter(d => {
    const matchCat = activeCategory === 'all' || d.category === activeCategory
    const matchMonth = !filterMonth || d.month === filterMonth
    return matchCat && matchMonth
  })

  const totalPresent = filtered.reduce((s, d) => s + (d.totalPresent || d.entries?.length || 0), 0)
  const latest = filtered.find(d => d.submittedAt)

  // Category breakdown for stats
  const catMap = {}
  filtered.forEach(d => {
    const cat = d.category || 'Uncategorised'
    if (!catMap[cat]) catMap[cat] = { sessions: 0, total: 0 }
    catMap[cat].sessions++
    catMap[cat].total += (d.totalPresent || d.entries?.length || 0)
  })

  // ═══════════════════════════════════════════
  // SKELETON — You can customize the data shown
  // for each category below
  // ═══════════════════════════════════════════
  const getCategoryStats = (catName) => {
    const catDocs = allDocs.filter(d => d.category === catName)
    const total = catDocs.reduce((s, d) => s + (d.totalPresent || d.entries?.length || 0), 0)
    const groups = new Set(catDocs.map(d => d.group).filter(Boolean))
    return {
      sessions: catDocs.length,
      totalPresent: total,
      groups: groups.size,
      lastSession: catDocs[0]?.submittedAt?.toDate?.() || null
    }
  }

  const toggleSession = (idx) => {
    const body = document.getElementById('body-' + idx)
    const arrow = document.getElementById('arrow-' + idx)
    if (body) body.style.display = body.style.display === 'block' ? 'none' : 'block'
    if (arrow) arrow.style.transform = arrow.style.transform === 'rotate(180deg)' ? 'rotate(0deg)' : 'rotate(180deg)'
  }

  const exportCSV = () => {
    if (!filtered.length) return alert('No records to export.')
    const rows = [['Category','Group','Month','Marked By','Submitted At','Full Name','Phone','Date Attended']]
    filtered.forEach(doc => {
      const entries = doc.entries || []
      const time = doc.submittedAt ? doc.submittedAt.toDate().toLocaleString('en-GB') : '—'
      entries.forEach(e => {
        rows.push([doc.category||'—', doc.group||'—', doc.monthLabel||doc.month||'—', doc.markerName||'—', time, e.name||'—', e.phone||'—', e.dateAttended||e.sundayAttended||e.dayPresent||'—'])
      })
    })
    const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g,'""') + '"').join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'attendance_' + new Date().toISOString().slice(0,10) + '.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const statStyle = {
    flex: '1 1 100px', background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '10px', textAlign: 'center', padding: '1rem 0.5rem', boxShadow: 'var(--shadow-sm)'
  }

  const btnStyle = {
    display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem',
    borderRadius: '10px', fontSize: '0.83rem', fontWeight: 600, fontFamily: 'inherit',
    cursor: 'pointer', border: 'none', whiteSpace: 'nowrap'
  }

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '2rem 1.25rem 4rem' }}>
      {/* Admin badge */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem',
        background: 'var(--brand-ghost)', color: 'var(--brand)', padding: '0.5rem 1rem',
        borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600, width: 'fit-content'
      }}>
        <FiShield /> Admin Panel
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.6rem', fontWeight: 600 }}>Attendance Records</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          View by category or see all records.
        </p>
      </div>

      {/* ═══════════════════════════════════════════
           CATEGORY TABS
           ═══════════════════════════════════════════ */}
      <div style={{
        display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1.25rem',
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: '12px', padding: '0.5rem'
      }}>
        <button onClick={() => setActiveCategory('all')} style={{
          padding: '0.45rem 1rem', borderRadius: '8px', fontSize: '0.82rem',
          fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: 'inherit',
          background: activeCategory === 'all' ? 'var(--brand)' : 'transparent',
          color: activeCategory === 'all' ? '#fff' : 'var(--text-secondary)',
          display: 'flex', alignItems: 'center', gap: '0.4rem'
        }}>
          <FiGrid size={14} /> All Categories
        </button>
        {CATEGORIES.map(cat => {
          const stats = getCategoryStats(cat)
          return (
            <button key={cat} onClick={() => setActiveCategory(cat)} style={{
              padding: '0.45rem 1rem', borderRadius: '8px', fontSize: '0.82rem',
              fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: 'inherit',
              background: activeCategory === cat ? 'var(--brand)' : 'transparent',
              color: activeCategory === cat ? '#fff' : 'var(--text-secondary)',
              display: 'flex', alignItems: 'center', gap: '0.4rem'
            }}>
              <FiLayers size={14} /> {cat}
              {/* SKELETON: Add category count badge here if needed */}
              {stats.sessions > 0 && (
                <span style={{
                  background: activeCategory === cat ? 'rgba(255,255,255,0.3)' : 'var(--brand-ghost)',
                  padding: '0.1rem 0.45rem', borderRadius: 10, fontSize: '0.7rem',
                  marginLeft: '0.25rem'
                }}>
                  {stats.sessions}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ═══════════════════════════════════════════
           CATEGORY STAT CARDS (when a specific category is selected)
           SKELETON: Customize what data each category shows
           ═══════════════════════════════════════════ */}
      {activeCategory !== 'all' && (
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          {(() => {
            const stats = getCategoryStats(activeCategory)
            return (
              <>
                <div style={statStyle}>
                  <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>{stats.sessions}</div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Sessions</div>
                </div>
                <div style={statStyle}>
                  <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>{stats.totalPresent}</div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Total Present</div>
                </div>
                <div style={statStyle}>
                  <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>{stats.groups}</div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Groups</div>
                </div>
                <div style={statStyle}>
                  <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>
                    {stats.lastSession ? stats.lastSession.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'}
                  </div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Last Session</div>
                </div>
              </>
            )
          })()}
        </div>
      )}

      {/* Overall stats when "All" is selected */}
      {activeCategory === 'all' && (
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <div style={statStyle}><div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>{filtered.length}</div><div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Sessions</div></div>
          <div style={statStyle}><div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>{totalPresent}</div><div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Total Present</div></div>
          <div style={statStyle}><div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>{new Set(filtered.map(d => d.group).filter(Boolean)).size}</div><div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Groups</div></div>
          <div style={statStyle}><div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: 'var(--brand)' }}>{latest?.submittedAt ? latest.submittedAt.toDate().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'}</div><div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.15rem' }}>Last Saved</div></div>
        </div>
      )}

      {/* Present/Absent + Month filter + Export */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '0.4rem' }}>
          <button onClick={() => setViewMode('present')} style={{ padding: '0.4rem 0.9rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: 'inherit', background: viewMode === 'present' ? 'var(--brand)' : 'transparent', color: viewMode === 'present' ? '#fff' : 'var(--text-muted)' }}>
            <FiCheckCircle style={{ marginRight: 4 }} /> Present
          </button>
          <button onClick={() => setViewMode('absent')} style={{ padding: '0.4rem 0.9rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: 'inherit', background: viewMode === 'absent' ? 'var(--brand)' : 'transparent', color: viewMode === 'absent' ? '#fff' : 'var(--text-muted)' }}>
            <FiX style={{ marginRight: 4 }} /> Absent
          </button>
        </div>
        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
          style={{ padding: '0.5rem 0.7rem', border: '1.5px solid var(--border)', borderRadius: '10px', fontSize: '0.85rem', fontFamily: 'inherit', background: 'var(--surface)', color: 'var(--text)' }} />
        <button onClick={() => setFilterMonth('')} style={{ ...btnStyle, background: 'transparent', color: 'var(--text-secondary)', border: '1.5px solid transparent' }}><FiX /> Clear Month</button>
        <button onClick={exportCSV} style={{ ...btnStyle, background: 'var(--surface)', color: 'var(--brand)', border: '1.5px solid var(--border)' }}><FiDownload /> Export</button>
        <button onClick={() => window.print()} style={{ ...btnStyle, background: 'var(--surface)', color: 'var(--brand)', border: '1.5px solid var(--border)' }}><FiPrinter /> Print</button>
      </div>

      {/* Error */}
      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.7rem 1rem', borderRadius: '10px', fontSize: '0.83rem', fontWeight: 500, marginBottom: '1rem', background: 'var(--danger-bg)', border: '1px solid #fecaca', color: 'var(--danger)' }}>
          <FiAlertTriangle /> {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <div style={{ display: 'inline-block', width: 22, height: 22, border: '2.5px solid var(--border)', borderTopColor: 'var(--brand)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', marginRight: '0.5rem', verticalAlign: 'middle' }} />
          Loading records...
        </div>
      )}

      {/* Empty */}
      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>📭</div>
          <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.2rem', color: 'var(--text)', marginBottom: '0.3rem' }}>No Records Found</h3>
          <p style={{ fontSize: '0.85rem' }}>
            {activeCategory === 'all'
              ? 'Attendance submitted from the Register page will appear here in real time.'
              : `No records for "${activeCategory}" yet.`}
          </p>
        </div>
      )}

      {/* Category breakdown table when "All" is selected */}
      {!loading && activeCategory === 'all' && Object.keys(catMap).length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden', boxShadow: 'var(--shadow)', marginBottom: '1.25rem' }}>
          <div style={{ background: 'var(--brand)', color: '#fff', padding: '0.75rem 1.2rem', fontFamily: '"Playfair Display", serif', fontSize: '0.95rem', fontWeight: 600 }}>
            Total Present by Category
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ padding: '0.55rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>#</th>
                <th style={{ padding: '0.55rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>Category</th>
                <th style={{ padding: '0.55rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>Sessions</th>
                <th style={{ padding: '0.55rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>Total Present</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(catMap).sort().map((cat, i) => (
                <tr key={cat} style={{ cursor: 'pointer' }} onClick={() => setActiveCategory(cat)}>
                  <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}>{i + 1}</td>
                  <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem', fontWeight: 600 }}>{cat}</td>
                  <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}>{catMap[cat].sessions}</td>
                  <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem', fontWeight: 700, color: 'var(--brand)' }}>{catMap[cat].total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Records list */}
      {!loading && filtered.map((doc, idx) => {
        const allEntries = doc.entries || []
        const entries = viewMode === 'present'
          ? allEntries.filter(e => e.dateAttended && e.dateAttended !== '—')
          : allEntries.filter(e => !e.dateAttended || e.dateAttended === '—')
        const submittedAt = doc.submittedAt ? doc.submittedAt.toDate().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

        return (
          <div key={doc.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden', boxShadow: 'var(--shadow)', marginBottom: '1rem' }}>
            <div onClick={() => toggleSession(idx)} style={{ background: 'var(--brand)', color: '#fff', padding: '0.8rem 1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', cursor: 'pointer' }}>
              <div>
                <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1rem', fontWeight: 600 }}>
                  {doc.category && <span style={{ fontSize: '0.7rem', opacity: 0.8, marginRight: '0.5rem' }}>[{doc.category}]</span>}
                  {doc.group || '—'} — {doc.monthLabel || doc.month || '—'}
                </div>
                <div style={{ fontSize: '0.72rem', opacity: 0.8 }}>Marked by: {doc.markerName || '—'} · {submittedAt}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '0.2rem 0.7rem', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600 }}>{entries.length} {viewMode === 'present' ? 'Present' : 'Absent'}</span>
                <FiChevronDown id={'arrow-' + idx} style={{ transition: 'transform 0.2s' }} />
              </div>
            </div>
            <div id={'body-' + idx} style={{ display: idx === 0 ? 'block' : 'none', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 400 }}>
                <thead>
                  <tr>
                    <th style={{ padding: '0.55rem 0.75rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>#</th>
                    <th style={{ padding: '0.55rem 0.75rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>Full Name</th>
                    <th style={{ padding: '0.55rem 0.75rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>Phone</th>
                    <th style={{ padding: '0.55rem 0.75rem', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', background: '#faf8f5' }}>Date Attended</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>No entries in this view.</td></tr>
                  ) : entries.map((e, i) => (
                    <tr key={i}>
                      <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'center' }}>{i + 1}</td>
                      <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem', fontWeight: 600 }}>{e.name || '—'}</td>
                      <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}>{e.phone || '—'}</td>
                      <td style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}>
                        <span style={{ display: 'inline-block', padding: '0.15rem 0.55rem', borderRadius: 12, fontSize: '0.7rem', fontWeight: 600, background: 'var(--brand-ghost)', color: 'var(--brand)' }}>
                          {e.dateAttended || e.sundayAttended || e.dayPresent || '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      })}
    </main>
  )
}