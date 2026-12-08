import { useEffect, useMemo, useState } from 'react'
import { supabase, cairoToday } from './supabase'
import { addDays, weekStart, fmt } from './dates'
import { SleepIcon, DeskIcon, LeaveIcon, OutsideIcon, AlarmIcon, looksFor } from './icons'

function verdict(home, office, leave, outside, none) {
  if (outside >= 3) return 'أسبوع الشنطة 🧳 ربنا يقويك'
  if (leave >= 3) return 'أسبوع البحر 🏖️ إجازة سعيدة!'
  if (home + office === 0 && leave) return 'إجازة 🏖️ ارتاح كويس'
  if (home + office === 0) return none ? 'أسبوع المنبه ⏰ ماسجلتش ولا يوم!' : 'الأسبوع لسه بيبدأ ☕'
  if (home > office) return 'أسبوع السرير 🛏️ البطانية بتسلّم عليك'
  if (office > home) return 'أسبوع البدلة 💼 الكرسي الدوّار بيحبك'
  return 'نص بنص ⚖️ متوازن زي الميزان'
}

// The signed-in employee's own week: one card per day, with totals.
export default function MyWeek({ userId, me }) {
  const today = cairoToday()
  const [start, setStart] = useState(weekStart(today))
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const days = useMemo(() => Array.from({ length: 5 }, (_, i) => addDays(start, i)), [start]) // Sun → Thu
  const end = addDays(start, 6)

  useEffect(() => {
    let alive = true
    setLoading(true)
    supabase.from('hodor_status').select('day,location,note,updated_by').eq('user_id', userId).gte('day', start).lte('day', end)
      .then(({ data }) => { if (alive) { setRows(data || []); setLoading(false) } })
    return () => { alive = false }
  }, [userId, start, end])

  const byDay = useMemo(() => Object.fromEntries(rows.map(r => [r.day, r])), [rows])
  // Friday/Saturday only show up when the employee actually logged them.
  const shown = [...days, ...[addDays(start, 5), addDays(start, 6)].filter(d => byDay[d])]

  let home = 0, office = 0, leave = 0, outside = 0, none = 0
  for (const d of shown) {
    const v = byDay[d]?.location
    if (v === 'home') home++; else if (v === 'office') office++; else if (v === 'leave') leave++; else if (v === 'outside') outside++; else if (d <= today) none++
  }

  const isThisWeek = start === weekStart(today)
  const looks = looksFor(userId)
  const female = me?.gender === 'female'

  return (
    <main className="page myweek">
      <div className="report-head">
        <div>
          <h1>أسبوعي 🗓️</h1>
          <p className="muted">كنت فين كل يوم الأسبوع ده</p>
        </div>
      </div>

      <div className="week-nav glass">
        <button className="icon-btn" onClick={() => setStart(addDays(start, -7))} aria-label="الأسبوع اللي فات">→</button>
        <div className="week-label">
          <b>{fmt(start, { day: 'numeric', month: 'short' })} – {fmt(addDays(start, 4), { day: 'numeric', month: 'short', year: 'numeric' })}</b>
          <span className="muted small">{isThisWeek ? 'الأسبوع ده' : 'أسبوع قديم'}</span>
        </div>
        <button className="icon-btn" onClick={() => setStart(addDays(start, 7))} disabled={isThisWeek} aria-label="الأسبوع الجاي">←</button>
      </div>

      <div className="verdict glass">
        <span>{verdict(home, office, leave, outside, none)}</span>
        <div className="verdict-nums">
          <span className="pill home">🛏️ {home}</span>
          <span className="pill office">💼 {office}</span>
          {leave > 0 && <span className="pill leave">🏖️ {leave}</span>}
          {outside > 0 && <span className="pill outside">🧳 {outside}</span>}
          {none > 0 && <span className="pill none">⏰ {none}</span>}
        </div>
      </div>

      <div className={`days ${loading ? 'loading' : ''}`}>
        {shown.map(d => {
          const v = byDay[d]?.location
          const future = d > today
          const byOther = byDay[d]?.updated_by && byDay[d].updated_by !== userId
          return (
            <div key={d} className={`day ${v || (future ? 'future' : 'missing')} ${d === today ? 'today' : ''}`}>
              <div className="day-head">
                <b>{fmt(d, { weekday: 'long' })}</b>
                <small>{fmt(d, { day: 'numeric', month: 'short' })}</small>
                {d === today && <span className="today-dot">النهاردة</span>}
              </div>
              <div className="day-art">
                {v === 'home' && <SleepIcon {...looks} female={female} />}
                {v === 'office' && <DeskIcon {...looks} female={female} />}
                {v === 'leave' && <LeaveIcon {...looks} female={female} />}
                {v === 'outside' && <OutsideIcon {...looks} female={female} />}
                {!v && !future && <AlarmIcon className="alarm" />}
                {!v && future && <span className="future-mark">🔮</span>}
              </div>
              <span className="day-label">
                {v === 'home' ? (byDay[d]?.note ? `من البيت · ${byDay[d].note}` : 'من البيت') : v === 'office' ? 'من المكتب' : v === 'leave' ? 'إجازة 🏖️' : v === 'outside' ? `من برة · ${byDay[d]?.note || ''}` : future ? 'لسه ماجاش' : 'ماسجلتش'}
              </span>
              {byOther && <small className="day-by">اتعدل من حد تاني</small>}
            </div>
          )
        })}
      </div>
    </main>
  )
}
