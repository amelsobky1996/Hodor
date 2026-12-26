import { useEffect, useMemo, useState } from 'react'
import { supabase, cairoToday } from './supabase'
import { addDays, weekStart, fmt } from './dates'
import { SleepIcon, DeskIcon, LeaveIcon, OutsideIcon, AlarmIcon } from './icons'
import { streaks, badges } from './fun'

const WEEKDAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس']
const PLAN_OPTS = [['home', '🛏️', 'بيت'], ['office', '💼', 'مكتب'], ['outside', '🧳', 'برة'], ['leave', '🏖️', 'إجازة']]
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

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
export default function MyWeek({ userId, look, birthday, onChanged, flash }) {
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
                {v === 'home' && <SleepIcon {...look} />}
                {v === 'office' && <DeskIcon {...look} />}
                {v === 'leave' && <LeaveIcon {...look} />}
                {v === 'outside' && <OutsideIcon {...look} />}
                {!v && !future && <AlarmIcon className="alarm" />}
                {!v && future && <span className="future-mark">🔮</span>}
              </div>
              <span className="day-label">
                {v ? `${{ home: 'من البيت', office: 'من المكتب', leave: 'إجازة 🏖️', outside: 'من برة' }[v]}${byDay[d]?.note ? ` · ${byDay[d].note}` : ''}` : future ? 'لسه ماجاش' : 'ماسجلتش'}
              </span>
              {byOther && <small className="day-by">اتعدل من حد تاني</small>}
            </div>
          )
        })}
      </div>

      <Achievements userId={userId} today={today} />
      <Plan userId={userId} onChanged={onChanged} flash={flash} />
      <Birthday userId={userId} birthday={birthday} onChanged={onChanged} flash={flash} />
    </main>
  )
}

// Streak + badges from the last year of check-ins.
function Achievements({ userId, today }) {
  const [rows, setRows] = useState(null)
  const [firsts, setFirsts] = useState(0)
  useEffect(() => {
    supabase.from('hodor_status').select('day,location,note,created_at,updated_by').eq('user_id', userId).gte('day', addDays(today, -365))
      .then(({ data }) => setRows(data || []))
    supabase.rpc('hodor_first_days', { p_user: userId }).then(({ data }) => setFirsts((data || []).length))
  }, [userId, today])
  if (!rows) return null
  const s = streaks(rows, today)
  const list = badges(rows, firsts, userId, s.best)
  const got = list.filter(b => b.got).length
  return (
    <section className="me-section">
      <div className="board-head">
        <h2 className="display">إنجازاتي 🏅</h2>
        <span className="muted small">{got} من {list.length} بادج</span>
      </div>
      <div className="streak-row">
        <div className="streak-card"><span>🔥</span><b className="display">{s.current}</b><small>أيام ورا بعض دلوقتي</small></div>
        <div className="streak-card"><span>🏆</span><b className="display">{s.best}</b><small>أطول سلسلة</small></div>
        <div className="streak-card"><span>🐓</span><b className="display">{firsts}</b><small>مرة أول واحد يسجّل</small></div>
      </div>
      <div className="badge-grid">
        {list.map(b => (
          <div key={b.name} className={`badge ${b.got ? 'got' : ''}`} title={b.hint || b.name}>
            <span className="badge-emoji">{b.emoji}</span>
            <b>{b.name}</b>
            <small>{b.got ? 'اتفتحت ✔' : b.hint || ''}</small>
            {!b.got && b.progress[1] > 1 && <i style={{ '--p': `${(b.progress[0] / b.progress[1]) * 100}%` }}><em>{b.progress[0]}/{b.progress[1]}</em></i>}
          </div>
        ))}
      </div>
    </section>
  )
}

// Fixed weekly plan: each weekday's status is filled in automatically every morning.
function Plan({ userId, onChanged, flash }) {
  const [plan, setPlan] = useState({})
  useEffect(() => {
    supabase.from('hodor_schedule').select('weekday,location').eq('user_id', userId)
      .then(({ data }) => setPlan(Object.fromEntries((data || []).map(r => [r.weekday, r.location]))))
  }, [userId])

  async function set(wd, loc) {
    const next = plan[wd] === loc ? null : loc
    setPlan(p => ({ ...p, [wd]: next }))
    const res = next
      ? await supabase.from('hodor_schedule').upsert({ user_id: userId, weekday: wd, location: next }, { onConflict: 'user_id,weekday' })
      : await supabase.from('hodor_schedule').delete().match({ user_id: userId, weekday: wd })
    if (res.error) flash('ماتحفظش، جرّب تاني'); else { flash(next ? 'اتحفظ في جدولك ✔' : 'اتشال من جدولك'); onChanged?.() }
  }

  return (
    <section className="me-section">
      <div className="board-head">
        <h2 className="display">جدولي الثابت 🗓️</h2>
        <span className="muted small">بيتسجل لوحده كل يوم الصبح، وتقدر تغيّره في نفس اليوم عادي</span>
      </div>
      <div className="plan glass">
        {WEEKDAYS.map((name, wd) => (
          <div key={wd} className="plan-row">
            <b>{name}</b>
            <div className="plan-opts">
              {PLAN_OPTS.map(([k, e, l]) => (
                <button key={k} className={`${k} ${plan[wd] === k ? 'on' : ''}`} onClick={() => set(wd, k)}>{e} {l}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Birthday({ userId, birthday, onChanged, flash }) {
  const [m, setM] = useState(birthday?.month || '')
  const [d, setD] = useState(birthday?.dom || '')
  useEffect(() => { setM(birthday?.month || ''); setD(birthday?.dom || '') }, [birthday])
  async function save() {
    if (!m || !d) return
    const { error } = await supabase.from('hodor_birthdays').upsert({ user_id: userId, month: Number(m), dom: Number(d) })
    if (error) flash('ماتحفظش، جرّب تاني'); else { flash('اتحفظ 🎂 هنفكّر التيم يومها'); onChanged?.() }
  }
  return (
    <section className="me-section">
      <div className="board-head">
        <h2 className="display">عيد ميلادي 🎂</h2>
        <span className="muted small">يومها كارتك هيتزيّن والتيم كله هيعرف</span>
      </div>
      <div className="bday-form glass">
        <select value={d} onChange={e => setD(e.target.value)} aria-label="اليوم">
          <option value="">اليوم</option>
          {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
        </select>
        <select value={m} onChange={e => setM(e.target.value)} aria-label="الشهر">
          <option value="">الشهر</option>
          {MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
        </select>
        <button className="btn primary" onClick={save} disabled={!m || !d}>حفظ</button>
      </div>
    </section>
  )
}
