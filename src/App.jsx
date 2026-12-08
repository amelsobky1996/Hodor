import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, EMAIL_DOMAIN, cairoToday } from './supabase'
import { SleepIcon, DeskIcon, LeaveIcon, OutsideIcon, AlarmIcon, looksFor } from './icons'
import Admin from './Admin'
import Brand from './Brand'
import Install from './Install'
import Report from './Report'
import MyWeek from './MyWeek'

// The employee picks one of these when working from home; it shows under their name.
const HOME_LINES = [
  'الشاي جنبه والسرير تحته', 'بيفلي عِرَس', 'بيشتغل من تحت البطانية', 'البيجامة رسمية النهاردة',
  'في اجتماع… مع المخدة', 'الكاميرا مقفولة لأسباب أمنية', 'الشبشب الأرنب في الخدمة',
]
const OFFICE_LINES = [
  'لابس البدلة كاملة النهاردة', 'وصل قبل الكهربا', 'قاعد على الكرسي الدوّار ومبسوط',
  'بيكتب كأن الكيبورد عمل له حاجة', 'جه بدري عشان التكييف', 'الاسبريسو التالت',
]

const LEAVE_LINES = [
  'في إجازة… ماتكلموش 🤫', 'الموبايل على وضع الطيران', 'بيشرب عصير على البحر',
  'خارج نطاق الخدمة مؤقتًا', 'الإيميلات هتترد بعد الإجازة', 'بيشحن بطاريته',
]

const OUTSIDE_LINES = [
  'النت بيقطع والقلب بيقطع', 'بيدوّر على فيشة', 'الواي فاي مش معاه',
  'بيشتغل والشنطة في إيده', 'ادعوله يوصل', 'الشحن 3% والأمل أقل',
]

function pickLine(lines, id, day) {
  let h = 0
  for (const c of id + day) h = (h * 33 + c.charCodeAt(0)) >>> 0
  return lines[h % lines.length]
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format(new Date()))
  return h < 12 ? 'صباح الخير' : 'مساء الخير'
}

const todayLabel = () =>
  new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(new Date())

const firstName = (n = '') => n.trim().split(/\s+/)[0] || n

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="splash"><Brand size="sm" /></div>
  return session ? <Main userId={session.user.id} /> : <Login />
}

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    const u = username.trim().toLowerCase()
    const { error } = await supabase.auth.signInWithPassword({ email: `${u}@${EMAIL_DOMAIN}`, password })
    if (error) setErr('اسم المستخدم أو كلمة السر غلط 🙈')
    setBusy(false)
  }

  return (
    <div className="login">
      <Brand />
      <form className="glass login-card" onSubmit={submit}>
        <h2>أهلاً بيك 👋</h2>
        <label className="field">
          <span>اسم المستخدم</span>
          <input dir="ltr" autoCapitalize="none" autoComplete="username" placeholder="a.sobky" value={username} onChange={e => setUsername(e.target.value)} required />
        </label>
        <label className="field">
          <span>كلمة السر</span>
          <input dir="ltr" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'ثانية واحدة…' : 'دخول'}</button>
        <p className="muted small center">الحساب بيعمله الأدمن · نفس حساب Digital Tasks Tracker</p>
      </form>
      <Install />
    </div>
  )
}

function Main({ userId }) {
  const [me, setMe] = useState(null)
  const [people, setPeople] = useState([])
  const [statuses, setStatuses] = useState({})
  const [editors, setEditors] = useState([])
  const [viewers, setViewers] = useState([])
  const [day, setDay] = useState(cairoToday())
  const [tab, setTab] = useState('today')
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const [p, s, e, v] = await Promise.all([
      supabase.from('profiles').select('id,username,full_name,job_title,gender,is_admin,active').eq('active', true).order('full_name'),
      supabase.from('hodor_status').select('user_id,location,note,updated_by,updated_at').eq('day', day),
      supabase.from('hodor_editors').select('user_id'),
      supabase.from('hodor_report_viewers').select('user_id'),
    ])
    if (p.data) { setPeople(p.data); setMe(p.data.find(x => x.id === userId) || null) }
    if (s.data) setStatuses(Object.fromEntries(s.data.map(r => [r.user_id, r])))
    if (e.data) setEditors(e.data.map(r => r.user_id))
    if (v.data) setViewers(v.data.map(r => r.user_id))
  }, [day, userId])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const ch = supabase.channel('hodor-status')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hodor_status' }, () => load())
      .subscribe()
    const t = setInterval(() => setDay(cairoToday()), 60_000)
    return () => { supabase.removeChannel(ch); clearInterval(t) }
  }, [load])

  const flash = msg => { setToast(msg); setTimeout(() => setToast(''), 2200) }

  const isAdmin = !!me?.is_admin
  const canEditOthers = !!me && (isAdmin || editors.includes(me.id))
  const canReport = !!me && (isAdmin || viewers.includes(me.id))

  // "outside" needs a place typed by hand, so it opens the prompt first.
  const [asking, setAsking] = useState(null) // { kind, uid, name, note }

  function choose(uid, location) {
    if (location === 'outside' || location === 'home') {
      const p = people.find(x => x.id === uid)
      setEditing(null)
      setAsking({ kind: location, uid, name: uid === userId ? null : p?.full_name, note: statuses[uid]?.location === location ? statuses[uid]?.note || '' : '' })
      return
    }
    setLocation(uid, location, null)
  }

  async function setLocation(uid, location, note) {
    setStatuses(s => ({ ...s, [uid]: { ...(s[uid] || {}), user_id: uid, location, note } }))
    const { error } = await supabase.from('hodor_status').upsert({ user_id: uid, day, location, note }, { onConflict: 'user_id,day' })
    if (error) { flash('حصلت مشكلة، جرّب تاني'); load(); return }
    flash(uid === userId ? { home: `اتسجلت من السرير 🛏️ ${note}`, office: 'اتسجلت من المكتب 💼', leave: 'إجازة سعيدة 🏖️', outside: `ربنا معاك في ${note} 🧳` }[location] : 'اتعدل ✔')
    setEditing(null)
    setAsking(null)
  }

  const tabs = [
    { id: 'today', label: 'النهاردة', icon: '☀️' },
    { id: 'mine', label: 'أسبوعي', icon: '🗓️' },
    canReport && { id: 'report', label: 'تقرير التيم', icon: '📊' },
    isAdmin && { id: 'admin', label: 'الإدارة', icon: '⚙️' },
  ].filter(Boolean)

  return (
    <div className={`app ${tabs.length > 1 ? 'has-tabs' : ''}`}>
      <header className="top">
        <div className="top-brand">
          <img src="/logo.png" alt="" />
          <span>ibnsina <b>attend</b></span>
        </div>
        {tabs.length > 1 && (
          <nav className="tabs desktop">
            {tabs.map(t => (
              <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.icon} {t.label}</button>
            ))}
          </nav>
        )}
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>خروج</button>
      </header>

      {tab === 'today' && (
        <Today me={me} userId={userId} people={people} statuses={statuses} day={day}
          canEditOthers={canEditOthers} onSet={choose} onPick={setEditing} />
      )}
      {tab === 'mine' && <MyWeek userId={userId} me={me} />}
      {tab === 'report' && canReport && <Report people={people} />}
      {tab === 'admin' && isAdmin && (
        <Admin me={me} people={people} editors={editors} viewers={viewers} onChanged={load} flash={flash} />
      )}

      {tabs.length > 1 && (
        <nav className="tabs mobile">
          {tabs.map(t => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              <span className="ti">{t.icon}</span><span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}

      {editing && (
        <div className="sheet-back" onClick={() => setEditing(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-grab" />
            <h4>{editing.full_name} شغال منين؟</h4>
            <div className="sheet-btns">
              <button className="pick home" onClick={() => choose(editing.id, 'home')}><SleepIcon {...looksFor(editing.id)} female={editing.gender === 'female'} /><span>من البيت</span></button>
              <button className="pick office" onClick={() => choose(editing.id, 'office')}><DeskIcon {...looksFor(editing.id)} female={editing.gender === 'female'} /><span>من المكتب</span></button>
              <button className="pick leave" onClick={() => choose(editing.id, 'leave')}><LeaveIcon {...looksFor(editing.id)} female={editing.gender === 'female'} /><span>إجازة</span></button>
              <button className="pick outside" onClick={() => choose(editing.id, 'outside')}><OutsideIcon {...looksFor(editing.id)} female={editing.gender === 'female'} /><span>من برة</span></button>
            </div>
            <button className="btn ghost dark block" onClick={() => setEditing(null)}>إلغاء</button>
          </div>
        </div>
      )}

      {asking?.kind === 'outside' && (
        <OutsidePrompt asking={asking} onCancel={() => setAsking(null)} onSave={note => setLocation(asking.uid, 'outside', note)} />
      )}
      {asking?.kind === 'home' && (
        <HomePrompt asking={asking} onCancel={() => setAsking(null)} onSave={note => setLocation(asking.uid, 'home', note)} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function HomePrompt({ asking, onCancel, onSave }) {
  return (
    <div className="sheet-back" onClick={onCancel}>
      <div className="sheet home-ask" onClick={e => e.stopPropagation()}>
        <div className="sheet-grab" />
        <SleepIcon {...looksFor(asking.uid)} className="ask-art" />
        <h4>{asking.name ? `${asking.name} بيعمل إيه في البيت؟` : 'وبتعمل إيه في البيت النهاردة؟'}</h4>
        <div className="mood-list">
          {HOME_LINES.map(line => (
            <button key={line} className={asking.note === line ? 'on' : ''} onClick={() => onSave(line)}>{line}</button>
          ))}
        </div>
        <button className="btn ghost dark block" onClick={onCancel}>إلغاء</button>
      </div>
    </div>
  )
}

function OutsidePrompt({ asking, onCancel, onSave }) {
  const [note, setNote] = useState(asking.note)
  const clean = note.trim()
  return (
    <div className="sheet-back" onClick={onCancel}>
      <form className="sheet outside-ask" onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); if (clean) onSave(clean) }}>
        <div className="sheet-grab" />
        <OutsideIcon {...looksFor(asking.uid)} className="ask-art" />
        <h4>{asking.name ? `${asking.name} شغال منين؟` : 'يا حبيبي… شغال منين؟'}</h4>
        <input autoFocus maxLength={80} placeholder="اكتب المكان اللي شغال منه" value={note} onChange={e => setNote(e.target.value)} />
        <button className="btn primary block" disabled={!clean}>تمام، ربنا معايا</button>
        <button type="button" className="btn ghost dark block" onClick={onCancel}>إلغاء</button>
      </form>
    </div>
  )
}

function Today({ me, userId, people, statuses, day, canEditOthers, onSet, onPick }) {
  const [filter, setFilter] = useState('all')
  const groups = useMemo(() => {
    const g = { home: [], office: [], leave: [], outside: [], none: [] }
    for (const p of people) g[statuses[p.id]?.location || 'none'].push(p)
    return g
  }, [people, statuses])

  const mine = statuses[userId]?.location
  const myLooks = looksFor(userId)
  const female = me?.gender === 'female'
  const nameOf = id => people.find(p => p.id === id)?.full_name
  const total = people.length || 1

  return (
    <main className="page">
      <Install />

      <section className="hero">
        <p className="date-chip">{todayLabel()}</p>
        <h1>{greeting()} يا <span className="grad">{firstName(me?.full_name) || '…'}</span> 👋</h1>
        <p className="sub">شغال منين النهاردة؟</p>
      </section>

      <section className="choices">
        <button className={`choice home ${mine === 'home' ? 'on' : ''}`} onClick={() => onSet(userId, 'home')}>
          <span className="radio" />
          <SleepIcon {...myLooks} female={female} className="choice-art" />
          <span className="choice-label">شغال من البيت</span>
          <span className="choice-sub">{mine === 'home' && statuses[userId]?.note ? `${statuses[userId].note} · دوس للتغيير` : 'هتختار حالتك'}</span>
        </button>
        <button className={`choice office ${mine === 'office' ? 'on' : ''}`} onClick={() => onSet(userId, 'office')}>
          <span className="radio" />
          <DeskIcon {...myLooks} female={female} className="choice-art" />
          <span className="choice-label">شغال من المكتب</span>
          <span className="choice-sub">البدلة والكرسي الدوّار</span>
        </button>
        <button className={`choice leave ${mine === 'leave' ? 'on' : ''}`} onClick={() => onSet(userId, 'leave')}>
          <span className="radio" />
          <LeaveIcon {...myLooks} female={female} className="choice-art" />
          <span className="choice-label">إجازة</span>
          <span className="choice-sub">ماحدش يكلمني 🏖️</span>
        </button>
        <button className={`choice outside ${mine === 'outside' ? 'on' : ''}`} onClick={() => onSet(userId, 'outside')}>
          <span className="radio" />
          <OutsideIcon {...myLooks} female={female} className="choice-art" />
          <span className="choice-label">شغال من برة</span>
          <span className="choice-sub">{mine === 'outside' && statuses[userId]?.note ? `📍 ${statuses[userId].note} · دوس للتعديل` : 'هتكتب أنت فين'}</span>
        </button>
      </section>
      <p className="muted small center">{mine ? 'غلطت؟ دوس على اختيار تاني وهيتعدل على طول.' : 'اختار واحد عشان التيم يعرف أنت فين 😉'}</p>

      <section className="board">
        <div className="board-head">
          <h2>التيم فين النهاردة؟</h2>
          {canEditOthers && <span className="muted small">دوس على أي حد عشان تعدّل مكانه</span>}
        </div>

        <div className="bar" aria-hidden>
          <span className="seg home" style={{ width: `${(groups.home.length / total) * 100}%` }} />
          <span className="seg office" style={{ width: `${(groups.office.length / total) * 100}%` }} />
          <span className="seg leave" style={{ width: `${(groups.leave.length / total) * 100}%` }} />
          <span className="seg outside" style={{ width: `${(groups.outside.length / total) * 100}%` }} />
        </div>

        <div className="filters">
          {[
            ['all', `الكل · ${people.length}`],
            ['home', `🛏️ البيت · ${groups.home.length}`],
            ['office', `💼 المكتب · ${groups.office.length}`],
            ['leave', `🏖️ إجازة · ${groups.leave.length}`],
            ['outside', `🧳 برة · ${groups.outside.length}`],
            ['none', `⏰ لسه · ${groups.none.length}`],
          ].map(([k, l]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>

        {(filter === 'all' || filter === 'home') && (
          <Zone kind="home" title="في السرير" emoji="🌙" people={groups.home} day={day} statuses={statuses} canEdit={canEditOthers} onPick={onPick} nameOf={nameOf} />
        )}
        {(filter === 'all' || filter === 'office') && (
          <Zone kind="office" title="على المكتب" emoji="☀️" people={groups.office} day={day} statuses={statuses} canEdit={canEditOthers} onPick={onPick} nameOf={nameOf} />
        )}
        {(filter === 'all' || filter === 'leave') && (groups.leave.length > 0 || filter === 'leave') && (
          <Zone kind="leave" title="في إجازة" emoji="🏖️" people={groups.leave} day={day} statuses={statuses} canEdit={canEditOthers} onPick={onPick} nameOf={nameOf} />
        )}
        {(filter === 'all' || filter === 'outside') && (groups.outside.length > 0 || filter === 'outside') && (
          <Zone kind="outside" title="من برة… ربنا معاهم" emoji="🧳" people={groups.outside} day={day} statuses={statuses} canEdit={canEditOthers} onPick={onPick} nameOf={nameOf} />
        )}
        {(filter === 'all' || filter === 'none') && groups.none.length > 0 && (
          <Zone kind="none" title="لسه ما سجّلوش… غالبًا نايمين بجد" emoji="⏰" people={groups.none} day={day} statuses={statuses} canEdit={canEditOthers} onPick={onPick} nameOf={nameOf} />
        )}
      </section>
    </main>
  )
}

function Zone({ kind, title, emoji, people, day, statuses, canEdit, onPick, nameOf }) {
  return (
    <div className={`zone ${kind}`}>
      <div className="zone-head"><span className="zone-emoji">{emoji}</span>{title}<span className="count">{people.length}</span></div>
      {people.length === 0 ? (
        <div className="zone-empty">{{ home: 'محدش في السرير… لسه 😴', office: 'المكتب فاضي، التكييف شغال لوحده 🥶', leave: 'محدش في إجازة، الكل شغال 💪', outside: 'محدش برة، الحمد لله 🙏' }[kind]}</div>
      ) : (
        <div className="grid">
          {people.map(p => {
            const looks = looksFor(p.id)
            const female = p.gender === 'female'
            const st = statuses[p.id]
            const byOther = st?.updated_by && st.updated_by !== p.id ? nameOf(st.updated_by) : null
            return (
              <button key={p.id} className={`mate ${canEdit ? 'editable' : ''}`} onClick={() => canEdit && onPick(p)} disabled={!canEdit}>
                <div className="mate-art-wrap">
                  {kind === 'home' && <SleepIcon {...looks} female={female} className="mate-art" />}
                  {kind === 'office' && <DeskIcon {...looks} female={female} className="mate-art" />}
                  {kind === 'leave' && <LeaveIcon {...looks} female={female} className="mate-art" />}
                  {kind === 'outside' && <OutsideIcon {...looks} female={female} className="mate-art" />}
                  {kind === 'none' && <AlarmIcon className="mate-art alarm" />}
                </div>
                <span className="mate-name">{p.full_name}</span>
                {kind === 'outside' && st?.note && <span className="mate-place">📍 {st.note}</span>}
                <span className="mate-line">
                  {kind === 'none' ? 'المنبه بيرن…' : kind === 'home' && st?.note ? st.note : pickLine({ home: HOME_LINES, office: OFFICE_LINES, leave: LEAVE_LINES, outside: OUTSIDE_LINES }[kind], p.id, day)}
                </span>
                {byOther && <span className="mate-by">عدّله {firstName(byOther)}</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
