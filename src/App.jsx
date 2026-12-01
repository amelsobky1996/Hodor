import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, EMAIL_DOMAIN, cairoToday } from './supabase'
import { SleepIcon, DeskIcon, AlarmIcon, looksFor } from './icons'
import Admin from './Admin'

const HOME_LINES = [
  'بيشتغل من تحت البطانية', 'الكاميرا مقفولة لأسباب أمنية', 'البيجامة رسمية النهاردة',
  'الشاي جنبه والسرير تحته', 'في اجتماع… مع المخدة', 'الشبشب الأرنب في الخدمة',
]
const OFFICE_LINES = [
  'بدلة من فوق… شورت من تحت', 'وصل قبل الكهربا', 'قاعد على الكرسي الدوّار ومبسوط',
  'بيكتب كأن الكيبورد عمل له حاجة', 'جه بدري عشان التكييف', 'الاسبريسو التالت',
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

const firstName = (n = '') => n.trim().split(/\s+/)[0] || n

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="splash"><img src="/logo.png" alt="" /></div>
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
    if (error) setErr('اسم المستخدم أو كلمة السر غلط')
    setBusy(false)
  }

  return (
    <div className="login">
      <img className="login-logo" src="/logo.png" alt="ibnsina attend" />
      <form className="card login-card" onSubmit={submit}>
        <label>اسم المستخدم
          <input dir="ltr" autoCapitalize="none" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required />
        </label>
        <label>كلمة السر
          <input dir="ltr" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'ثانية واحدة…' : 'دخول'}</button>
        <p className="hint">الحساب بيعمله الأدمن. نفس حساب Digital Tasks Tracker.</p>
      </form>
    </div>
  )
}

function Main({ userId }) {
  const [me, setMe] = useState(null)
  const [people, setPeople] = useState([])
  const [statuses, setStatuses] = useState({})
  const [editors, setEditors] = useState([])
  const [day, setDay] = useState(cairoToday())
  const [editing, setEditing] = useState(null)
  const [showAdmin, setShowAdmin] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const [p, s, e] = await Promise.all([
      supabase.from('profiles').select('id,username,full_name,job_title,gender,is_admin,active').eq('active', true).order('full_name'),
      supabase.from('hodor_status').select('user_id,location,updated_by,updated_at').eq('day', day),
      supabase.from('hodor_editors').select('user_id'),
    ])
    if (p.data) { setPeople(p.data); setMe(p.data.find(x => x.id === userId) || null) }
    if (s.data) setStatuses(Object.fromEntries(s.data.map(r => [r.user_id, r])))
    if (e.data) setEditors(e.data.map(r => r.user_id))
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

  const canEditOthers = !!me && (me.is_admin || editors.includes(me.id))

  async function setLocation(uid, location) {
    setStatuses(s => ({ ...s, [uid]: { ...(s[uid] || {}), user_id: uid, location } }))
    const { error } = await supabase.from('hodor_status').upsert({ user_id: uid, day, location }, { onConflict: 'user_id,day' })
    if (error) { flash('حصلت مشكلة، جرّب تاني'); load(); return }
    flash(uid === userId ? (location === 'home' ? 'اتسجلت من السرير 🛏️' : 'اتسجلت من المكتب 💼') : 'اتعدل ✔')
    setEditing(null)
  }

  const groups = useMemo(() => {
    const g = { home: [], office: [], none: [] }
    for (const p of people) g[statuses[p.id]?.location || 'none'].push(p)
    return g
  }, [people, statuses])

  const mine = statuses[userId]?.location
  const myLooks = looksFor(userId)
  const female = me?.gender === 'female'
  const nameOf = id => people.find(p => p.id === id)?.full_name

  return (
    <div className="app">
      <header className="top">
        <img src="/logo.png" alt="" className="top-logo" />
        <div className="top-title">ibnsina <span>attend</span></div>
        <div className="top-actions">
          {me?.is_admin && <button className="btn ghost" onClick={() => setShowAdmin(true)}>الإدارة</button>}
          <button className="btn ghost" onClick={() => supabase.auth.signOut()}>خروج</button>
        </div>
      </header>

      <section className="hello">
        <h1>{greeting()} يا {firstName(me?.full_name) || '…'} 👋</h1>
        <h2>شغال منين النهاردة؟</h2>
      </section>

      <section className="choices">
        <button className={`choice home ${mine === 'home' ? 'on' : ''}`} onClick={() => setLocation(userId, 'home')}>
          <SleepIcon {...myLooks} female={female} className="choice-art" />
          <span className="choice-label">شغال من البيت</span>
          {mine === 'home' && <span className="check">✓ ده اختيارك</span>}
        </button>
        <button className={`choice office ${mine === 'office' ? 'on' : ''}`} onClick={() => setLocation(userId, 'office')}>
          <DeskIcon {...myLooks} female={female} className="choice-art" />
          <span className="choice-label">شغال من المكتب</span>
          {mine === 'office' && <span className="check">✓ ده اختيارك</span>}
        </button>
      </section>
      {mine && <p className="change-hint">غلطت؟ دوس على الاختيار التاني وهيتعدل على طول.</p>}

      <section className="board">
        <div className="board-head">
          <h3>التيم فين النهاردة؟</h3>
          <div className="counts">
            <span className="pill home">🛏️ {groups.home.length}</span>
            <span className="pill office">💼 {groups.office.length}</span>
            <span className="pill none">⏰ {groups.none.length}</span>
          </div>
        </div>
        {canEditOthers && <p className="hint light">تقدر تدوس على أي حد عشان تعدّل مكانه.</p>}

        <Zone kind="home" title="في السرير (من البيت)" people={groups.home} day={day} statuses={statuses}
          canEdit={canEditOthers} onPick={setEditing} nameOf={nameOf} />
        <Zone kind="office" title="على المكتب" people={groups.office} day={day} statuses={statuses}
          canEdit={canEditOthers} onPick={setEditing} nameOf={nameOf} />
        {groups.none.length > 0 && (
          <Zone kind="none" title="لسه ما سجّلوش… غالبًا نايمين بجد" people={groups.none} day={day} statuses={statuses}
            canEdit={canEditOthers} onPick={setEditing} nameOf={nameOf} />
        )}
      </section>

      {editing && (
        <div className="sheet-back" onClick={() => setEditing(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <h4>{editing.full_name} شغال منين؟</h4>
            <div className="sheet-btns">
              <button className="btn home" onClick={() => setLocation(editing.id, 'home')}>🛏️ من البيت</button>
              <button className="btn office" onClick={() => setLocation(editing.id, 'office')}>💼 من المكتب</button>
            </div>
            <button className="btn ghost dark" onClick={() => setEditing(null)}>إلغاء</button>
          </div>
        </div>
      )}

      {showAdmin && me?.is_admin && (
        <Admin me={me} people={people} editors={editors} onClose={() => setShowAdmin(false)} onChanged={load} flash={flash} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function Zone({ kind, title, people, day, statuses, canEdit, onPick, nameOf }) {
  return (
    <div className={`zone ${kind}`}>
      <div className="zone-title">{title}</div>
      {people.length === 0 ? (
        <div className="zone-empty">{kind === 'home' ? 'محدش في السرير… لسه 😴' : 'المكتب فاضي، التكييف لوحده'}</div>
      ) : (
        <div className="grid">
          {people.map(p => {
            const looks = looksFor(p.id)
            const female = p.gender === 'female'
            const st = statuses[p.id]
            const byOther = st?.updated_by && st.updated_by !== p.id ? nameOf(st.updated_by) : null
            return (
              <button key={p.id} className={`mate ${canEdit ? 'editable' : ''}`} onClick={() => canEdit && onPick(p)} disabled={!canEdit}>
                {kind === 'home' && <SleepIcon {...looks} female={female} className="mate-art" />}
                {kind === 'office' && <DeskIcon {...looks} female={female} className="mate-art" />}
                {kind === 'none' && <AlarmIcon className="mate-art alarm" />}
                <span className="mate-name">{p.full_name}</span>
                <span className="mate-line">
                  {kind === 'home' ? pickLine(HOME_LINES, p.id, day) : kind === 'office' ? pickLine(OFFICE_LINES, p.id, day) : 'المنبه بيرن…'}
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
