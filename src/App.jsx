import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, EMAIL_DOMAIN, cairoToday } from './supabase'
import { SleepIcon, DeskIcon, LeaveIcon, AlarmIcon, looksFor, isTanta } from './icons'
import Admin from './Admin'
import Brand from './Brand'
import Install from './Install'
import Report from './Report'
import MyWeek from './MyWeek'

const HOME_LINES = [
  'بيشتغل من تحت البطانية', 'الكاميرا مقفولة لأسباب أمنية', 'البيجامة رسمية النهاردة',
  'الشاي جنبه والسرير تحته', 'في اجتماع… مع المخدة', 'الشبشب الأرنب في الخدمة',
]
const OFFICE_LINES = [
  'لابس البدلة كاملة النهاردة', 'وصل قبل الكهربا', 'قاعد على الكرسي الدوّار ومبسوط',
  'بيكتب كأن الكيبورد عمل له حاجة', 'جه بدري عشان التكييف', 'الاسبريسو التالت',
]

const LEAVE_LINES = [
  'في إجازة… ماتكلموش 🤫', 'الموبايل على وضع الطيران', 'بيشرب عصير على البحر',
  'خارج نطاق الخدمة مؤقتًا', 'الإيميلات هتترد بعد الإجازة', 'بيشحن بطاريته',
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
      supabase.from('hodor_status').select('user_id,location,updated_by,updated_at').eq('day', day),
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

  async function setLocation(uid, location) {
    setStatuses(s => ({ ...s, [uid]: { ...(s[uid] || {}), user_id: uid, location } }))
    const { error } = await supabase.from('hodor_status').upsert({ user_id: uid, day, location }, { onConflict: 'user_id,day' })
    if (error) { flash('حصلت مشكلة، جرّب تاني'); load(); return }
    flash(uid === userId ? { home: 'اتسجلت من السرير 🛏️', office: 'اتسجلت من المكتب 💼', leave: 'إجازة سعيدة 🏖️' }[location] : 'اتعدل ✔')
    setEditing(null)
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
          canEditOthers={canEditOthers} onSet={setLocation} onPick={setEditing} />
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
              <button className="pick home" onClick={() => setLocation(editing.id, 'home')}><SleepIcon {...looksFor(editing.id)} female={editing.gender === 'female'} tanta={isTanta(editing)} /><span>{isTanta(editing) ? 'من طنطا' : 'من البيت'}</span></button>
              <button className="pick office" onClick={() => setLocation(editing.id, 'office')}><DeskIcon {...looksFor(editing.id)} female={editing.gender === 'female'} /><span>من المكتب</span></button>
              <button className="pick leave" onClick={() => setLocation(editing.id, 'leave')}><LeaveIcon {...looksFor(editing.id)} female={editing.gender === 'female'} /><span>إجازة</span></button>
            </div>
            <button className="btn ghost dark block" onClick={() => setEditing(null)}>إلغاء</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function Today({ me, userId, people, statuses, day, canEditOthers, onSet, onPick }) {
  const [filter, setFilter] = useState('all')
  const groups = useMemo(() => {
    const g = { home: [], office: [], leave: [], none: [] }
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
          <SleepIcon {...myLooks} female={female} tanta={isTanta(me)} className="choice-art" />
          <span className="choice-label">{isTanta(me) ? 'شغال من طنطا' : 'شغال من البيت'}</span>
          <span className="choice-sub">{isTanta(me) ? 'في حضرة السيد البدوي 🕌' : 'السرير هو المكتب النهاردة'}</span>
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
        </div>

        <div className="filters">
          {[
            ['all', `الكل · ${people.length}`],
            ['home', `🛏️ البيت · ${groups.home.length}`],
            ['office', `💼 المكتب · ${groups.office.length}`],
            ['leave', `🏖️ إجازة · ${groups.leave.length}`],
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
        <div className="zone-empty">{{ home: 'محدش في السرير… لسه 😴', office: 'المكتب فاضي، التكييف شغال لوحده 🥶', leave: 'محدش في إجازة، الكل شغال 💪' }[kind]}</div>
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
                  {kind === 'home' && <SleepIcon {...looks} female={female} tanta={isTanta(p)} className="mate-art" />}
                  {kind === 'office' && <DeskIcon {...looks} female={female} className="mate-art" />}
                  {kind === 'leave' && <LeaveIcon {...looks} female={female} className="mate-art" />}
                  {kind === 'none' && <AlarmIcon className="mate-art alarm" />}
                </div>
                <span className="mate-name">{p.full_name}</span>
                <span className="mate-line">
                  {kind === 'none' ? 'المنبه بيرن…' : kind === 'home' && isTanta(p) ? 'بيشتغل من طنطا 🕌' : pickLine({ home: HOME_LINES, office: OFFICE_LINES, leave: LEAVE_LINES }[kind], p.id, day)}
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
