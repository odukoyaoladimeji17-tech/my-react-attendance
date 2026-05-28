import { useState, useEffect, useRef, useCallback } from 'react'
import { db, auth } from '../firebase'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { FiPlus, FiTrash2, FiSearch, FiSend, FiCheckCircle, FiAlertTriangle, FiChevronRight, FiX } from 'react-icons/fi'

export default function Register() {
  // Form state
  const [category, setCategory] = useState('')
  const [group, setGroup] = useState('')
  const [marker, setMarker] = useState('')
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  // Register state
  const [rows, setRows] = useState([])
  const [started, setStarted] = useState(false)
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [lastSaved, setLastSaved] = useState(null)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [duplicates, setDuplicates] = useState([])
  const [toast, setToast] = useState('')

  const toastTimer = useRef(null)

  // Load last submission
  useEffect(() => {
    const saved = localStorage.getItem('lastAttendanceSubmission')
    if (saved) {
      try { setLastSaved(JSON.parse(saved)) } catch {}
    }
  }, [])

  // Load draft
  useEffect(() => {
    const raw = localStorage.getItem('attendanceDraft')
    if (!raw) return
    try {
      const draft = JSON.parse(raw)
      if (Date.now() - draft.timestamp > 2 * 60 * 60 * 1000) {
        localStorage.removeItem('attendanceDraft')
        return
      }
      if (draft.entries?.length && draft.entries.some(e => e.name)) {
        if (confirm('You have an unsaved draft. Restore it?')) {
          setCategory(draft.category || '')
          setGroup(draft.group || '')
          setMarker(draft.marker || '')
          setMonth(draft.month || month)
          setRows(draft.entries.map(e => ({ name: e.name || '', phone: e.phone || '', date: e.date || '' })))
          setStarted(true)
        } else {
          localStorage.removeItem('attendanceDraft')
        }
      }
    } catch {}
  }, [])

  // Auto-save draft
  useEffect(() => {
    if (!started) return
    const interval = setInterval(() => {
      localStorage.setItem('attendanceDraft', JSON.stringify({
        category, group, marker, month, entries: rows, timestamp: Date.now()
      }))
    }, 3000)
    return () => clearInterval(interval)
  }, [started, category, group, marker, month, rows])

  const showToast = (msg, type = '') => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2800)
  }

  const startRegister = () => {
    const errs = {}
    if (!category) errs.category = 'Please select a category.'
    if (!group.trim()) errs.group = 'Please enter the group name.'
    if (!marker.trim()) errs.marker = 'Please enter who is marking.'
    if (!month) errs.month = 'Please select a month.'
    setFieldErrors(errs)
    if (Object.keys(errs).length) {
      setError('Please fill in all required fields.')
      return
    }
    setError('')
    setStarted(true)
    setDuplicates([])
    if (!rows.length) {
      setRows(Array(5).fill(null).map(() => ({ name: '', phone: '', date: '' })))
    }
  }

  const addRow = () => {
    setRows(prev => [...prev, { name: '', phone: '', date: '' }])
  }

  const removeRow = (i) => {
    if (rows.length <= 1) return showToast('Need at least one row.')
    setRows(prev => prev.filter((_, idx) => idx !== i))
    checkDuplicates(rows.filter((_, idx) => idx !== i))
  }

  const updateRow = (i, field, value) => {
    const updated = rows.map((r, idx) => idx === i ? { ...r, [field]: value } : r)
    setRows(updated)
    if (field === 'name') checkDuplicates(updated)
  }

  const checkDuplicates = (list) => {
    const names = list.map(r => r.name.trim().toLowerCase()).filter(Boolean)
    const seen = {}
    const dupes = []
    names.forEach((n, i) => {
      if (seen[n] !== undefined) {
        dupes.push(seen[n], i)
      } else {
        seen[n] = i
      }
    })
    setDuplicates([...new Set(dupes)])
  }

  const markAllPresent = () => {
    const today = new Date().toISOString().split('T')[0]
    setRows(prev => prev.map(r => ({ ...r, date: r.date || today })))
    showToast('All marked present')
  }

  const markAllAbsent = () => {
    setRows(prev => prev.map(r => ({ ...r, date: '' })))
    showToast('All marked absent')
  }

  const resetRegister = () => {
    setStarted(false)
    setRows([])
    localStorage.removeItem('attendanceDraft')
  }

  const submitRegister = async () => {
    const entries = rows.filter(r => r.name.trim())
    if (!entries.length) {
      setError('Add at least one name before submitting.')
      return
    }
    setSaving(true)
    setError('')

    const monthLabel = new Date(month + '-02').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

    try {
      await addDoc(collection(db, 'attendance'), {
        category, group: group.trim(), markerName: marker.trim(), month, monthLabel,
        entries: entries.map(e => ({ name: e.name, phone: e.phone || '—', dateAttended: e.date || '—' })),
        totalPresent: entries.length,
        submittedBy: auth.currentUser?.email || 'unknown',
        submittedAt: serverTimestamp(),
      })

      localStorage.removeItem('attendanceDraft')
      const savedData = { category, group, monthLabel }
      localStorage.setItem('lastAttendanceSubmission', JSON.stringify(savedData))
      setLastSaved(savedData)
      setShowSuccess(true)
    } catch (err) {
      console.error(err)
      setError('Save failed. Check your internet.')
    }
    setSaving(false)
  }

  const filteredRows = search
    ? rows.filter(r => r.name.toLowerCase().includes(search.toLowerCase()))
    : rows

  const inputStyle = (i) => ({
    width: '100%', padding: '0.45rem 0.6rem', border: '1.5px solid transparent',
    borderRadius: 'var(--radius-sm)', fontSize: '0.87rem', fontFamily: 'inherit',
    background: duplicates.includes(i) ? 'var(--danger-bg)' : 'transparent',
    color: 'var(--text)', outline: 'none', transition: 'all var(--transition)',
    borderColor: duplicates.includes(i) ? 'var(--danger)' : 'transparent'
  })

  return (
    <main style={{ maxWidth: 800, margin: '0 auto', padding: '2rem 1.25rem 4rem' }}>
      {/* Error alert */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.75rem 1rem',
          borderRadius: 'var(--radius)', fontSize: '0.84rem', fontWeight: 500, marginBottom: '1rem',
          background: 'var(--danger-bg)', border: '1px solid #fecaca', color: 'var(--danger)'
        }}>
          <FiAlertTriangle /> {error}
        </div>
      )}

      {/* Last submission */}
      {lastSaved && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          background: 'var(--success-bg)', border: '1px solid #bbf7d0',
          borderRadius: 'var(--radius)', padding: '0.65rem 1rem',
          fontSize: '0.8rem', color: 'var(--success)', fontWeight: 500, marginBottom: '1rem'
        }}>
          <FiCheckCircle /> Your last submission: [{lastSaved.category}] {lastSaved.group} · {lastSaved.monthLabel}
        </div>
      )}

      {/* Page header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.6rem', fontWeight: 600 }}>Mark Attendance</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
          Select your category, enter your name, and record who attended.
        </p>
      </div>

      {/* Setup Card */}
      {!started && (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow)', marginBottom: '1.25rem'
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Register Details
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            {/* Category */}
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Category <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <select value={category} onChange={e => setCategory(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.75rem', border: `1.5px solid ${fieldErrors.category ? 'var(--danger)' : 'var(--border)'}`, borderRadius: 'var(--radius)', fontSize: '0.9rem', fontFamily: 'inherit', background: 'var(--surface)', color: 'var(--text)' }}>
                <option value="">— Select Category —</option>
                <option value="Category 1">Category 1</option>
                <option value="Category 2">Category 2</option>
                <option value="Category 3">Category 3</option>
              </select>
              {fieldErrors.category && <span style={{ fontSize: '0.73rem', color: 'var(--danger)' }}>{fieldErrors.category}</span>}
            </div>

            {/* Group */}
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Group / Class <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input type="text" value={group} onChange={e => setGroup(e.target.value)} placeholder="e.g. Sunday School"
                style={{ width: '100%', padding: '0.6rem 0.75rem', border: `1.5px solid ${fieldErrors.group ? 'var(--danger)' : 'var(--border)'}`, borderRadius: 'var(--radius)', fontSize: '0.9rem', fontFamily: 'inherit', background: 'var(--surface)', color: 'var(--text)' }} />
              {fieldErrors.group && <span style={{ fontSize: '0.73rem', color: 'var(--danger)' }}>{fieldErrors.group}</span>}
            </div>

            {/* Marker */}
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Marked By <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input type="text" value={marker} onChange={e => setMarker(e.target.value)} placeholder="e.g. Sister Grace"
                style={{ width: '100%', padding: '0.6rem 0.75rem', border: `1.5px solid ${fieldErrors.marker ? 'var(--danger)' : 'var(--border)'}`, borderRadius: 'var(--radius)', fontSize: '0.9rem', fontFamily: 'inherit', background: 'var(--surface)', color: 'var(--text)' }} />
              {fieldErrors.marker && <span style={{ fontSize: '0.73rem', color: 'var(--danger)' }}>{fieldErrors.marker}</span>}
            </div>

            {/* Month */}
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Month <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input type="month" value={month} onChange={e => setMonth(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.75rem', border: `1.5px solid ${fieldErrors.month ? 'var(--danger)' : 'var(--border)'}`, borderRadius: 'var(--radius)', fontSize: '0.9rem', fontFamily: 'inherit', background: 'var(--surface)', color: 'var(--text)' }} />
              {fieldErrors.month && <span style={{ fontSize: '0.73rem', color: 'var(--danger)' }}>{fieldErrors.month}</span>}
            </div>
          </div>
          <button onClick={startRegister}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem',
              borderRadius: 'var(--radius)', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit',
              cursor: 'pointer', border: 'none', background: 'var(--brand)', color: '#fff'
            }}>
            <FiChevronRight /> Start Register
          </button>
        </div>
      )}

      {/* Register Table */}
      {started && (
        <>
          <div style={{
            background: 'var(--brand)', color: '#fff', borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
            padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem'
          }}>
            <div>
              <div style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.05rem', fontWeight: 600 }}>
                [{category}] {group} — {new Date(month + '-02').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
              </div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>Marked by: {marker}</div>
            </div>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
              background: 'rgba(255,255,255,0.18)', fontSize: '0.78rem',
              fontWeight: 600, padding: '0.3rem 0.8rem', borderRadius: 20
            }}>
              {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {/* Search + Bulk Actions */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', padding: '0.75rem 0' }}>
            <div style={{ position: 'relative', width: 200 }}>
              <FiSearch style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }} />
              <input type="search" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search names..." style={{
                  width: '100%', padding: '0.5rem 0.75rem 0.5rem 2rem', border: '1.5px solid var(--border)',
                  borderRadius: 'var(--radius)', fontSize: '0.85rem', fontFamily: 'inherit',
                  background: 'var(--surface)', color: 'var(--text)', outline: 'none'
                }} />
            </div>
            <button onClick={markAllPresent} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.35rem 0.7rem',
              borderRadius: 'var(--radius)', fontSize: '0.78rem', fontWeight: 600, fontFamily: 'inherit',
              cursor: 'pointer', background: 'var(--surface)', color: 'var(--brand)', border: '1.5px solid var(--border)'
            }}>
              <FiCheckCircle /> All Present
            </button>
            <button onClick={markAllAbsent} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.35rem 0.7rem',
              borderRadius: 'var(--radius)', fontSize: '0.78rem', fontWeight: 600, fontFamily: 'inherit',
              cursor: 'pointer', background: 'transparent', color: 'var(--text-secondary)', border: '1.5px solid transparent'
            }}>
              <FiX /> All Absent
            </button>
          </div>

          {/* Duplicate warning */}
          {duplicates.length > 0 && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--warning-bg)',
              border: '1px solid #fde68a', color: 'var(--warning)', padding: '0.5rem 0.85rem',
              borderRadius: 'var(--radius)', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.75rem'
            }}>
              <FiAlertTriangle /> Duplicate names detected (highlighted). Please verify before submitting.
            </div>
          )}

          {/* Table */}
          <div style={{
            overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)',
            background: 'var(--surface)', boxShadow: 'var(--shadow-md)', marginBottom: '1rem'
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 520 }}>
              <thead>
                <tr>
                  <th style={{ padding: '0.65rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', background: '#faf8f5', borderBottom: '2px solid var(--border)', width: 38, textAlign: 'center' }}>#</th>
                  <th style={{ padding: '0.65rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', background: '#faf8f5', borderBottom: '2px solid var(--border)' }}>Full Name</th>
                  <th style={{ padding: '0.65rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', background: '#faf8f5', borderBottom: '2px solid var(--border)' }}>Phone</th>
                  <th style={{ padding: '0.65rem 0.75rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', background: '#faf8f5', borderBottom: '2px solid var(--border)' }}>Date Attended</th>
                  <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', background: '#faf8f5', borderBottom: '2px solid var(--border)', width: 48 }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '0.35rem 0.55rem', textAlign: 'center', fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</td>
                    <td style={{ padding: '0.35rem 0.55rem' }}>
                      <input type="text" value={row.name} onChange={e => updateRow(i, 'name', e.target.value)}
                        placeholder="Full name…" style={inputStyle(i)} />
                    </td>
                    <td style={{ padding: '0.35rem 0.55rem' }}>
                      <input type="tel" value={row.phone} onChange={e => updateRow(i, 'phone', e.target.value)}
                        placeholder="Phone (optional)" style={{
                          width: '100%', padding: '0.45rem 0.6rem', border: '1.5px solid transparent',
                          borderRadius: 'var(--radius-sm)', fontSize: '0.87rem', fontFamily: 'inherit',
                          background: 'transparent', color: 'var(--text)', outline: 'none'
                        }} />
                    </td>
                    <td style={{ padding: '0.35rem 0.55rem' }}>
                      <input type="date" value={row.date} onChange={e => updateRow(i, 'date', e.target.value)}
                        style={{
                          width: '100%', padding: '0.45rem 0.6rem', border: '1.5px solid transparent',
                          borderRadius: 'var(--radius-sm)', fontSize: '0.87rem', fontFamily: 'inherit',
                          background: 'transparent', color: 'var(--text)', outline: 'none'
                        }} />
                    </td>
                    <td style={{ padding: '0.35rem 0.55rem', textAlign: 'center' }}>
                      <button onClick={() => removeRow(i)}
                        style={{
                          background: 'transparent', color: 'var(--danger)', border: '1.5px solid transparent',
                          padding: '0.3rem 0.5rem', fontSize: '0.8rem', cursor: 'pointer', borderRadius: 'var(--radius-sm)'
                        }}>
                        <FiTrash2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bottom actions */}
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <button onClick={addRow} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem',
              borderRadius: 'var(--radius)', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit',
              cursor: 'pointer', background: 'var(--surface)', color: 'var(--brand)', border: '1.5px solid var(--border)'
            }}>
              <FiPlus /> Add Row
            </button>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button onClick={resetRegister} style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem',
                borderRadius: 'var(--radius)', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit',
                cursor: 'pointer', background: 'transparent', color: 'var(--text-secondary)', border: '1.5px solid transparent'
              }}>
                ← Change Details
              </button>
              <button onClick={submitRegister} disabled={saving} style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.7rem 1.5rem',
                borderRadius: 'var(--radius)', fontSize: '0.9rem', fontWeight: 600, fontFamily: 'inherit',
                cursor: 'pointer', border: 'none', background: 'var(--brand)', color: '#fff', opacity: saving ? 0.5 : 1
              }}>
                <FiSend /> {saving ? 'Saving...' : 'Submit Register'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Success Modal */}
      {showSuccess && (
        <div onClick={() => setShowSuccess(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)'
          }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: '#fff', borderRadius: 'var(--radius-xl)', padding: '2.5rem 2rem',
            textAlign: 'center', maxWidth: 440, width: '92%', boxShadow: '0 25px 60px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%', background: 'var(--success-bg)',
              margin: '0 auto 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <FiCheckCircle size={40} color="var(--success)" />
            </div>
            <h3 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.4rem', fontWeight: 600, marginBottom: '0.4rem' }}>Register Saved!</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              [{category}] {group} · {new Date(month + '-02').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })} · Marked by {marker}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
              <span style={{ background: 'var(--brand-ghost)', color: 'var(--brand)', fontSize: '0.78rem', fontWeight: 600, padding: '0.3rem 0.85rem', borderRadius: 20 }}>
                <FiCheckCircle style={{ marginRight: 4, verticalAlign: 'middle' }} /> {rows.filter(r => r.name.trim()).length} present
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button onClick={() => { setShowSuccess(false); resetRegister() }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem',
                  borderRadius: 'var(--radius)', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit',
                  cursor: 'pointer', background: 'var(--surface)', color: 'var(--brand)', border: '1.5px solid var(--border)'
                }}>
                New Register
              </button>
              <a href="/viewer" style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem',
                borderRadius: 'var(--radius)', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit',
                textDecoration: 'none', background: 'var(--brand)', color: '#fff'
              }}>
                View Records <FiChevronRight />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
          background: '#1a1815', color: '#fff', padding: '0.75rem 1.5rem', borderRadius: 30,
          fontSize: '0.85rem', fontWeight: 500, boxShadow: 'var(--shadow-lg)', zIndex: 999
        }}>
          {toast}
        </div>
      )}
    </main>
  )
}