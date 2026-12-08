import { useEffect, useMemo, useState } from 'react'
import { supabase, cairoToday } from './supabase'
import { addDays, weekStart, fmt } from './dates'

const ICON = { home: '🛏️', office: '💼', leave: '🏖️', outside: '🧳' }

export default function Report({ people }) {
  const today = cairoToday()
  const [start, setStart] = useState(weekStart(today))
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [weekend, setWeekend] = useState(false)
  const [q, setQ] = useState('')

  const end = addDays(start, 6)
  const allDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(start, i)), [start])
  // Egyptian work week: Sunday → Thursday. Friday/Saturday optional.
  const days = weekend ? allDays : allDays.slice(0, 5)

  useEffect(() => {
    let alive = true
    setLoading(true)
    supabase.from('hodor_status').select('user_id,day,location,note').gte('day', start).lte('day', end)
      .then(({ data }) => { if (alive) { setRows(data || []); setLoading(false) } })
    return () => { alive = false }
  }, [start, end])

  const map = useMemo(() => {
    const m = {}
    for (const r of rows) (m[r.user_id] ||= {})[r.day] = r.location
    return m
  }, [rows])
  const notes = useMemo(() => {
    const m = {}
    for (const r of rows) if (r.note) (m[r.user_id] ||= {})[r.day] = r.note
    return m
  }, [rows])

  const pastDays = days.filter(d => d <= today)
  const list = people.filter(p => !q || (p.full_name + p.username).toLowerCase().includes(q.toLowerCase()))

  const stats = useMemo(() => {
    let home = 0, office = 0, leave = 0, outside = 0, none = 0
    for (const p of people) for (const d of pastDays) {
      const v = map[p.id]?.[d]
      if (v === 'home') home++; else if (v === 'office') office++; else if (v === 'leave') leave++; else if (v === 'outside') outside++; else none++
    }
    return { home, office, leave, outside, none }
  }, [people, pastDays, map])

  const perPerson = p => {
    let home = 0, office = 0, leave = 0, outside = 0, none = 0
    for (const d of days) {
      const v = map[p.id]?.[d]
      if (v === 'home') home++; else if (v === 'office') office++; else if (v === 'leave') leave++; else if (v === 'outside') outside++; else if (d <= today) none++
    }
    return { home, office, leave, outside, none }
  }
  const perDay = d => {
    let home = 0, office = 0, leave = 0, outside = 0
    for (const p of people) { const v = map[p.id]?.[d]; if (v === 'home') home++; else if (v === 'office') office++; else if (v === 'leave') leave++; else if (v === 'outside') outside++ }
    return { home, office, leave, outside }
  }

  function exportCsv() {
    const head = ['الاسم', 'username', ...days.map(d => `${fmt(d, { weekday: 'long' })} ${d}`), 'بيت', 'مكتب', 'إجازة', 'من برة', 'ماسجلش']
    const lines = [head]
    for (const p of list) {
      const c = perPerson(p)
      lines.push([p.full_name, p.username, ...days.map(d => {
        const v = map[p.id]?.[d]
        return v === 'home' ? 'بيت' : v === 'office' ? 'مكتب' : v === 'leave' ? 'إجازة' : v === 'outside' ? `برة: ${notes[p.id]?.[d] || ''}` : d <= today ? '-' : ''
      }), c.home, c.office, c.leave, c.outside, c.none])
    }
    const csv = '﻿' + lines.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `attend-week-${start}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const isThisWeek = start === weekStart(today)
  const total = stats.home + stats.office + stats.leave + stats.outside + stats.none || 1

  return (
    <main className="page report">
      <div className="report-head">
        <div>
          <h1>التقرير الأسبوعي 📊</h1>
          <p className="muted">مين اشتغل من البيت ومين من المكتب طول الأسبوع</p>
        </div>
        <button className="btn soft" onClick={exportCsv}>⬇️ Excel</button>
      </div>

      <div className="week-nav glass">
        <button className="icon-btn" onClick={() => setStart(addDays(start, -7))} aria-label="الأسبوع اللي فات">→</button>
        <div className="week-label">
          <b>{fmt(start, { day: 'numeric', month: 'short' })} – {fmt(days.at(-1), { day: 'numeric', month: 'short', year: 'numeric' })}</b>
          <span className="muted small">{isThisWeek ? 'الأسبوع ده' : 'أسبوع قديم'}</span>
        </div>
        <button className="icon-btn" onClick={() => setStart(addDays(start, 7))} disabled={isThisWeek} aria-label="الأسبوع الجاي">←</button>
      </div>

      <div className="stats">
        <div className="stat home"><span>🛏️</span><b>{stats.home}</b><small>يوم من البيت</small><i style={{ width: `${(stats.home / total) * 100}%` }} /></div>
        <div className="stat office"><span>💼</span><b>{stats.office}</b><small>يوم من المكتب</small><i style={{ width: `${(stats.office / total) * 100}%` }} /></div>
        <div className="stat leave"><span>🏖️</span><b>{stats.leave}</b><small>يوم إجازة</small><i style={{ width: `${(stats.leave / total) * 100}%` }} /></div>
        <div className="stat outside"><span>🧳</span><b>{stats.outside}</b><small>يوم من برة</small><i style={{ width: `${(stats.outside / total) * 100}%` }} /></div>
        <div className="stat none"><span>⏰</span><b>{stats.none}</b><small>يوم ماسجلش</small><i style={{ width: `${(stats.none / total) * 100}%` }} /></div>
      </div>

      <div className="report-tools">
        <input className="search" placeholder="🔍 دوّر على حد…" value={q} onChange={e => setQ(e.target.value)} />
        <label className="toggle">
          <input type="checkbox" checked={weekend} onChange={e => setWeekend(e.target.checked)} />
          <span>الجمعة والسبت</span>
        </label>
      </div>

      <div className={`table-wrap glass ${loading ? 'loading' : ''}`}>
        <table className="week">
          <thead>
            <tr>
              <th className="name-col">الموظف</th>
              {days.map(d => (
                <th key={d} className={d === today ? 'today' : ''}>
                  <span>{fmt(d, { weekday: 'short' })}</span>
                  <small>{fmt(d, { day: 'numeric', month: 'numeric' })}</small>
                </th>
              ))}
              <th>🛏️</th><th>💼</th><th>🏖️</th><th>🧳</th>
            </tr>
          </thead>
          <tbody>
            {list.map(p => {
              const c = perPerson(p)
              return (
                <tr key={p.id}>
                  <td className="name-col">{p.full_name}</td>
                  {days.map(d => {
                    const v = map[p.id]?.[d]
                    return (
                      <td key={d} title={notes[p.id]?.[d] || undefined} className={`cell ${v || (d > today ? 'future' : 'missing')} ${d === today ? 'today' : ''}`}>
                        {v ? ICON[v] : d > today ? '' : '–'}
                        {v === 'outside' && notes[p.id]?.[d] && <small className="cell-note">{notes[p.id][d]}</small>}
                      </td>
                    )
                  })}
                  <td className="num home">{c.home}</td>
                  <td className="num office">{c.office}</td>
                  <td className="num leave">{c.leave}</td>
                  <td className="num outside">{c.outside}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="name-col">الإجمالي</td>
              {days.map(d => { const t = perDay(d); return <td key={d}><span className="mini home">{t.home}</span><span className="mini office">{t.office}</span>{t.leave > 0 && <span className="mini leave">{t.leave}</span>}{t.outside > 0 && <span className="mini outside">{t.outside}</span>}</td> })}
              <td className="num home">{stats.home}</td>
              <td className="num office">{stats.office}</td>
              <td className="num leave">{stats.leave}</td>
              <td className="num outside">{stats.outside}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="muted small center">🛏️ بيت · 💼 مكتب · 🏖️ إجازة · 🧳 من برة · – ماسجلش</p>
    </main>
  )
}
