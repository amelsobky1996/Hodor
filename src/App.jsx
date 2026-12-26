import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, EMAIL_DOMAIN, cairoToday } from './supabase'
import { SleepIcon, DeskIcon, LeaveIcon, OutsideIcon, AlarmIcon, looksFor } from './icons'
import { MOODS, STATUS, randomFrom, stableLine, quipOfDay, QUIPS } from './moods'
import Admin from './Admin'
import Brand from './Brand'
import Install from './Install'
import Report from './Report'
import MyWeek from './MyWeek'
import { NavIcon } from './Nav'
import Weekend, { isWeekend } from './Weekend'
import { addDays } from './dates'
import { nextWorkday, titlesRange, weekTitles, streaks, TITLES } from './fun'
import { play, isMuted, setMuted } from './sounds'

const ORDER = ['home', 'office', 'outside', 'leave']
const REACTIONS = ['😂', '👍', '😴', '🔥', '🫵', '🙏']
// What a character yells when you poke it.
const SHOUTS = {
  home: ['سيبني نايم 😤', 'خمس دقايق كمان 😴', 'أنا شغال والله! 🙄', 'ماتصحنيش 🛌', 'الشاي برد بسببك ☕'],
  office: ['أنا مشغول جدًا 🤓', 'ماتعطلنيش! ⌨️', 'فين الشاحن؟! 🔌', 'الميتنج بدأ؟ 😰', 'التكييف ساقعة 🥶'],
  outside: ['النت قطع!! 😩', 'فيه فيشة هنا؟ 🔌', 'الشحن خلص 🪫', 'سامعني؟ ألو؟ 📞', 'عايز أروّح 😭'],
  leave: ['أنا في إجازة يا جماعة 🏖️', 'مش سامع حاجة 🎧', 'كلموني بعد الإجازة ✋', 'العصير خلص 🍹', 'ماتبعتليش إيميل 📵'],
  none: ['خمس دقايق كمان ⏰', 'المنبه ده بتاع مين؟ 😵', 'هسجّل… حاضر 😪', 'لسه بفوق ☕'],
}
const ICONS = { home: SleepIcon, office: DeskIcon, outside: OutsideIcon, leave: LeaveIcon }

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format(new Date()))
  return h < 12 ? 'صباح الفل' : h < 17 ? 'مساء الخير' : 'مساء الفل'
}

const todayLabel = () =>
  new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(new Date())

const firstName = (n = '') => n.trim().split(/\s+/)[0] || n
const lookOf = p => ({ ...looksFor(p?.id), female: p?.gender === 'female' })

// What shows under someone's name: their picked line, or a stable fallback.
function lineFor(st, id, day) {
  if (!st) return 'المنبه بيرن… ⏰'
  if (st.location === 'outside') return st.note ? `📍 ${st.note}` : stableLine(MOODS.outside, id + day)
  return st.note || stableLine(MOODS[st.location], id + day)
}

const STAT_LABEL = {
  home: ['من البيت', 'تحت البطانية 🛌', 'البطانية زعلانة'],
  office: ['من المكتب', 'مع التكييف ❄️', 'التكييف لوحده 🥶'],
  outside: ['من برة', 'على واي فاي حد تاني', 'محدش بيلف'],
  leave: ['إجازة', 'ماحدش يكلمهم 🏖️', 'كله شغال 💪'],
  none: ['لسه ماسجلوش', 'نايمين غالبًا 😴', 'الكل صاحي! 🎉'],
}
const CHOICE_TAG = { home: 'بالبيجامة 🩳', office: 'بالبنطلون 👖', outside: 'شنطة ولابتوب', leave: 'تليفوني مقفول' }

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <>
      {session === undefined
        ? <div className="splash"><Brand size="sm" /></div>
        : session ? <Main userId={session.user.id} /> : <Login />}
    </>
  )
}

function Aurora() {
  return (
    <div className="aurora" aria-hidden>
      <span className="blob b1" /><span className="blob b2" /><span className="blob b3" />
    </div>
  )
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
      <form className="card login-card" onSubmit={submit}>
        <h2 className="display">يلا سجّل حضورك 👋</h2>
        <label className="field">
          <span>اسم المستخدم</span>
          <input dir="ltr" autoCapitalize="none" autoComplete="username" placeholder="a.sobky" value={username} onChange={e => setUsername(e.target.value)} required />
        </label>
        <label className="field">
          <span>كلمة السر</span>
          <input dir="ltr" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn primary block big" disabled={busy}>{busy ? 'ثانية واحدة…' : 'دخول'}</button>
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
  const [editing, setEditing] = useState(null) // person whose status is being changed by an editor
  const [asking, setAsking] = useState(null)   // { kind, uid, name, note }
  const [toast, setToast] = useState('')
  const [burst, setBurst] = useState(null)
  const [reactions, setReactions] = useState([])
  const [pokes, setPokes] = useState([])
  const [comments, setComments] = useState([])
  const [birthdays, setBirthdays] = useState({})
  const [schedule, setSchedule] = useState([])
  const [tomorrowRows, setTomorrowRows] = useState([])
  const [weekRows, setWeekRows] = useState([])
  const [myRows, setMyRows] = useState([])
  const [muted, setMutedState] = useState(isMuted())
  const tomorrow = nextWorkday(day)
  const weekend = isWeekend(day)
  const range = titlesRange(day)

  const load = useCallback(async () => {
    const [p, s, r, e, v, pk, cm, bd, sc, tm, wk, my] = await Promise.all([
      supabase.from('profiles').select('id,username,full_name,job_title,gender,is_admin,active').eq('active', true).order('full_name'),
      supabase.from('hodor_status').select('user_id,location,note,updated_by,updated_at,created_at').eq('day', day),
      supabase.from('hodor_reactions').select('target_id,user_id,emoji').eq('day', day),
      supabase.from('hodor_editors').select('user_id'),
      supabase.from('hodor_report_viewers').select('user_id'),
      supabase.from('hodor_pokes').select('from_id,to_id,seen_at').eq('day', day),
      supabase.from('hodor_comments').select('id,target_id,user_id,body,created_at').eq('day', day).order('created_at'),
      supabase.from('hodor_birthdays').select('user_id,month,dom'),
      supabase.from('hodor_schedule').select('user_id,weekday,location'),
      supabase.from('hodor_status').select('user_id,location').eq('day', tomorrow),
      supabase.from('hodor_status').select('user_id,day,location').gte('day', range.from).lte('day', range.to),
      supabase.from('hodor_status').select('day').eq('user_id', userId).gte('day', addDays(day, -120)),
    ])
    if (pk.data) setPokes(pk.data)
    if (cm.data) setComments(cm.data)
    if (bd.data) setBirthdays(Object.fromEntries(bd.data.map(x => [x.user_id, x])))
    if (sc.data) setSchedule(sc.data)
    if (tm.data) setTomorrowRows(tm.data)
    if (wk.data) setWeekRows(wk.data)
    if (my.data) setMyRows(my.data)
    if (p.data) { setPeople(p.data); setMe(p.data.find(x => x.id === userId) || null) }
    if (s.data) setStatuses(Object.fromEntries(s.data.map(x => [x.user_id, x])))
    if (r.data) setReactions(r.data)
    if (e.data) setEditors(e.data.map(x => x.user_id))
    if (v.data) setViewers(v.data.map(x => x.user_id))
  }, [day, userId, tomorrow, range.from, range.to])

  // Fill in today's planned statuses (the daily job also does this at 6 AM), then load.
  useEffect(() => { supabase.rpc('hodor_apply_schedule').then(() => load(), () => load()) }, [load])

  useEffect(() => {
    const ch = supabase.channel('hodor-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hodor_status' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hodor_reactions' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hodor_pokes' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hodor_comments' }, () => load())
      .subscribe()
    const t = setInterval(() => setDay(cairoToday()), 60_000)
    return () => { supabase.removeChannel(ch); clearInterval(t) }
  }, [load])

  const flash = msg => { setToast(msg); setTimeout(() => setToast(''), 2400) }

  const isAdmin = !!me?.is_admin
  const canEditOthers = !!me && (isAdmin || editors.includes(me.id))
  const canReport = !!me && (isAdmin || viewers.includes(me.id))

  // Every status opens its picker: a list of moods, or a text box for "outside".
  function choose(uid, kind) {
    const p = people.find(x => x.id === uid)
    const cur = statuses[uid]
    setEditing(null)
    setAsking({ kind, uid, name: uid === userId ? null : p?.full_name, female: p?.gender === 'female', note: cur?.location === kind ? cur?.note || '' : '' })
  }

  async function save(uid, location, note) {
    setStatuses(s => ({ ...s, [uid]: { ...(s[uid] || {}), user_id: uid, location, note, updated_by: userId } }))
    setAsking(null)
    const { error } = await supabase.from('hodor_status').upsert({ user_id: uid, day, location, note }, { onConflict: 'user_id,day' })
    if (error) { flash('حصلت مشكلة، جرّب تاني'); load(); return }
    if (uid === userId) {
      play('ding')
      setBurst({ emoji: STATUS[location].emoji, key: Date.now() })
      if (pokes.some(x => x.to_id === userId && !x.seen_at)) supabase.from('hodor_pokes').update({ seen_at: new Date().toISOString() }).eq('day', day).eq('to_id', userId).then(() => {})
      flash(location === 'outside' ? `ربنا معاك في ${note} 🧳` : `${STATUS[location].emoji} ${note}`)
    } else flash('اتعدل ✔')
  }

  async function poke(toId) {
    play('poke')
    setPokes(ps => [...ps, { from_id: userId, to_id: toId, seen_at: null }])
    const { error } = await supabase.from('hodor_pokes').insert({ day, to_id: toId })
    if (error && error.code !== '23505') { flash('النكزة ماوصلتش 😅'); load(); return }
    const p = people.find(x => x.id === toId)
    flash(`نكزت ${firstName(p?.full_name)} 👉 هيصحى دلوقتي`)
  }

  async function dismissPokes() {
    setPokes(ps => ps.map(x => x.to_id === userId ? { ...x, seen_at: 'now' } : x))
    await supabase.from('hodor_pokes').update({ seen_at: new Date().toISOString() }).eq('day', day).eq('to_id', userId)
  }

  async function addComment(targetId, body) {
    const { data, error } = await supabase.from('hodor_comments').insert({ day, target_id: targetId, body }).select('id,target_id,user_id,body,created_at').single()
    if (error) { flash('الكومنت ماوصلش، جرّب تاني'); return false }
    setComments(cs => [...cs.filter(c => c.id !== data.id), data])
    return true
  }

  async function deleteComment(id) {
    setComments(cs => cs.filter(c => c.id !== id))
    await supabase.from('hodor_comments').delete().eq('id', id)
  }

  function toggleMute() { const m = !muted; setMuted(m); setMutedState(m); if (!m) play('ding') }

  // One reaction per person per teammate per day; tapping the same one again removes it.
  async function react(targetId, emoji) {
    const mineR = reactions.find(r => r.target_id === targetId && r.user_id === userId)
    const removing = mineR?.emoji === emoji
    setReactions(rs => [...rs.filter(r => !(r.target_id === targetId && r.user_id === userId)), ...(removing ? [] : [{ target_id: targetId, user_id: userId, emoji }])])
    const { error } = removing
      ? await supabase.from('hodor_reactions').delete().match({ day, target_id: targetId, user_id: userId })
      : await supabase.from('hodor_reactions').upsert({ day, target_id: targetId, user_id: userId, emoji }, { onConflict: 'day,target_id,user_id' })
    if (error) { flash('الريأكشن ماوصلش، جرّب تاني'); load() }
  }

  const tabs = [
    { id: 'today', label: 'النهاردة', group: 'me' },
    { id: 'mine', label: 'أسبوعي', group: 'me' },
    canReport && { id: 'report', label: 'تقرير التيم', group: 'team' },
    isAdmin && { id: 'admin', label: 'الإدارة', group: 'team' },
  ].filter(Boolean)

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="side-brand">
          <img src="/logo.png" alt="" className="logo-poke" onClick={e => { e.currentTarget.classList.remove('poked'); void e.currentTarget.offsetWidth; e.currentTarget.classList.add('poked'); flash(randomFrom(['هجيبك هجيبك 🫵', 'إنت بتدوس عليّا ليه؟ 😳', 'سجّل حضورك الأول 😤', 'بطّل لعب واشتغل 😂'])) }} />
          <div><b>ibnsina <span>attend</span></b><small>حاضر! من البيت أو المكتب</small></div>
        </div>
        <nav className="side-nav">
          <small className="side-label">يومي</small>
          {tabs.filter(t => t.group === 'me').map(t => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}><NavIcon name={t.id} /><span>{t.label}</span></button>
          ))}
          {tabs.some(t => t.group === 'team') && <small className="side-label">الفريق</small>}
          {tabs.filter(t => t.group === 'team').map(t => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}><NavIcon name={t.id} /><span>{t.label}</span></button>
          ))}
        </nav>
        <div className="side-user">
          <span className="avatar">{(me?.full_name || '?').trim()[0]}</span>
          <div><b dir="auto">{me?.full_name || '…'}</b><small dir="ltr">@{me?.username}</small></div>
          <button className="icon-ghost" onClick={() => supabase.auth.signOut()} title="خروج" aria-label="خروج"><NavIcon name="logout" /></button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="top-title">
            <img src="/logo.png" alt="" className="top-logo" />
            <h1>{tabs.find(t => t.id === tab)?.label}</h1>
          </div>
          <div className="top-actions">
            <button className="icon-ghost bordered" onClick={toggleMute} aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'} title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}><NavIcon name={muted ? 'mute' : 'sound'} /></button>
            {tab === 'today' && !weekend && !statuses[userId] && (
              <button className="btn primary" onClick={() => document.querySelector('.status-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>＋ سجّل حضورك</button>
            )}
            <button className="icon-ghost bordered only-mobile" onClick={() => supabase.auth.signOut()} aria-label="خروج"><NavIcon name="logout" /></button>
          </div>
        </header>
        <div className="content">
      {tab === 'today' && weekend && <Weekend me={me} userId={userId} day={day} />}
      {tab === 'today' && !weekend && (
        <Today me={me} userId={userId} people={people} statuses={statuses} reactions={reactions} day={day}
          pokes={pokes} comments={comments} birthdays={birthdays} schedule={schedule} tomorrow={tomorrow} tomorrowRows={tomorrowRows}
          weekRows={weekRows} range={range} myRows={myRows}
          onPoke={poke} onDismissPokes={dismissPokes} onComment={addComment} onDeleteComment={deleteComment}
          canEditOthers={canEditOthers} onChoose={choose} onPick={setEditing} onReact={react}
          onShuffle={() => { const st = statuses[userId]; if (st && st.location !== 'outside') save(userId, st.location, randomFrom(MOODS[st.location].filter(m => m !== st.note))) }} />
      )}
      {tab === 'mine' && <MyWeek userId={userId} me={me} look={lookOf(me || { id: userId })} birthday={birthdays[userId]} onChanged={load} flash={flash} />}
      {tab === 'report' && canReport && <Report people={people} />}
      {tab === 'admin' && isAdmin && (
        <Admin me={me} people={people} editors={editors} viewers={viewers} birthdays={birthdays} onChanged={load} flash={flash} />
      )}

        </div>
      </div>

      <nav className="tabs mobile">
        {tabs.map(t => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <span className="tab-ico"><NavIcon name={t.id} /></span><span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>

      {editing && (
        <Sheet onClose={() => setEditing(null)}>
          <h4 className="display">{editing.full_name} شغال منين؟</h4>
          <div className="pick-grid">
            {ORDER.map(k => {
              const Icon = ICONS[k]
              return (
                <button key={k} className={`pick ${k}`} onClick={() => choose(editing.id, k)}>
                  <Icon {...looksFor(editing.id)} female={editing.gender === 'female'} />
                  <span>{STATUS[k].label}</span>
                </button>
              )
            })}
          </div>
        </Sheet>
      )}

      {asking && (asking.kind === 'outside'
        ? <OutsidePrompt asking={asking} onClose={() => setAsking(null)} onSave={note => save(asking.uid, 'outside', note)} />
        : <MoodPrompt asking={asking} onClose={() => setAsking(null)} onSave={note => save(asking.uid, asking.kind, note)} />)}

      {burst && <Burst key={burst.key} emoji={burst.emoji} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function Sheet({ children, onClose, className = '' }) {
  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className={`sheet ${className}`} onClick={e => e.stopPropagation()}>
        <div className="sheet-grab" />
        {children}
      </div>
    </div>
  )
}

// Emoji confetti when you check in.
function Burst({ emoji }) {
  const bits = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    i, x: (Math.random() - .5) * 340, y: -120 - Math.random() * 260, r: (Math.random() - .5) * 140, d: Math.random() * .15,
    e: i % 3 === 0 ? '✨' : emoji,
  })), [emoji])
  return (
    <div className="burst" aria-hidden>
      {bits.map(b => (
        <span key={b.i} style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--r': `${b.r}deg`, animationDelay: `${b.d}s` }}>{b.e}</span>
      ))}
    </div>
  )
}

function MoodPrompt({ asking, onClose, onSave }) {
  const list = MOODS[asking.kind]
  const Icon = ICONS[asking.kind]
  const [rolling, setRolling] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearInterval(timer.current), [])

  // Shuffle through the list for a moment, then land on one and save it.
  function roll() {
    if (timer.current) return
    let n = 0
    const pick = randomFrom(list)
    timer.current = setInterval(() => {
      n++
      setRolling(n < 9 ? randomFrom(list) : pick)
      if (n >= 9) { clearInterval(timer.current); setTimeout(() => onSave(pick), 450) }
    }, 85)
  }

  return (
    <Sheet onClose={onClose} className={`mood-sheet ${asking.kind}`}>
      <div className="mood-head">
        <Icon {...looksFor(asking.uid)} female={asking.female} className="mood-art" />
        <div>
          <span className="tag-pill">{STATUS[asking.kind].emoji} {STATUS[asking.kind].label}</span>
          <h4 className="display">{asking.name ? `${asking.name}: ${STATUS[asking.kind].ask}` : STATUS[asking.kind].ask}</h4>
        </div>
      </div>
      <button className={`dice ${rolling ? 'rolling' : ''}`} onClick={roll}>
        <span className="dice-cube">🎲</span>
        <span>{rolling || 'اختارلي أنت… عشوائي'}</span>
      </button>
      <div className="mood-grid">
        {list.map(line => (
          <button key={line} className={`${asking.note === line ? 'on' : ''} ${rolling === line ? 'hit' : ''}`} onClick={() => onSave(line)}>{line}</button>
        ))}
      </div>
    </Sheet>
  )
}

function OutsidePrompt({ asking, onClose, onSave }) {
  const [note, setNote] = useState(asking.note)
  const clean = note.trim()
  return (
    <Sheet onClose={onClose} className="mood-sheet outside">
      <form onSubmit={e => { e.preventDefault(); if (clean) onSave(clean) }} className="outside-form">
        <div className="mood-head">
          <OutsideIcon {...looksFor(asking.uid)} female={asking.female} className="mood-art" />
          <div>
            <span className="tag-pill">🧳 شغال من برة</span>
            <h4 className="display">{asking.name ? `${asking.name} شغال منين؟` : 'يا حبيبي… شغال منين؟'}</h4>
          </div>
        </div>
        <input autoFocus maxLength={80} placeholder="اكتب المكان اللي شغال منه" value={note} onChange={e => setNote(e.target.value)} />
        <button className="btn primary block big" disabled={!clean}>تمام، ربنا معايا</button>
      </form>
    </Sheet>
  )
}

function Today({ me, userId, people, statuses, reactions, day, pokes, comments, birthdays, schedule, tomorrow, tomorrowRows, weekRows, range, myRows,
  canEditOthers, onChoose, onPick, onShuffle, onReact, onPoke, onDismissPokes, onComment, onDeleteComment }) {
  const [filter, setFilter] = useState('all')
  const groups = useMemo(() => {
    const g = { home: [], office: [], outside: [], leave: [], none: [] }
    for (const p of people) g[statuses[p.id]?.location || 'none'].push(p)
    return g
  }, [people, statuses])

  const mine = statuses[userId]
  const myLooks = looksFor(userId)
  const female = me?.gender === 'female'
  const nameOf = id => people.find(p => p.id === id)?.full_name
  const ticker = people.filter(p => statuses[p.id])
  const [quip, setQuip] = useState(() => quipOfDay(day))

  // Who checked in first today (earliest created_at among self check-ins).
  const firstId = useMemo(() => {
    let best = null
    for (const s of Object.values(statuses)) if (s.created_at && (!best || s.created_at < best.created_at)) best = s
    return best?.user_id
  }, [statuses])

  // Birthdays today (Cairo date).
  const [, mm, dd] = day.split('-').map(Number)
  const bdayIds = people.filter(p => birthdays[p.id]?.month === mm && birthdays[p.id]?.dom === dd).map(p => p.id)

  const pokedBy = pokes.filter(x => x.to_id === userId && !x.seen_at).map(x => firstName(nameOf(x.from_id))).filter(Boolean)
  const myPokes = new Set(pokes.filter(x => x.from_id === userId).map(x => x.to_id))

  const titles = useMemo(() => weekTitles(people, weekRows, range, day), [people, weekRows, range, day])
  const titleOf = id => TITLES.filter(t => titles[t.key]?.person.id === id)
  const streak = useMemo(() => streaks(myRows, day), [myRows, day])

  // Tomorrow at the office: explicit plans, plus weekly schedules where nothing explicit exists.
  const tomorrowOffice = useMemo(() => {
    const explicit = Object.fromEntries(tomorrowRows.map(r => [r.user_id, r.location]))
    const wd = new Date(`${tomorrow}T00:00:00Z`).getUTCDay()
    for (const s of schedule) if (s.weekday === wd && !explicit[s.user_id]) explicit[s.user_id] = s.location
    return people.filter(p => explicit[p.id] === 'office')
  }, [tomorrowRows, schedule, tomorrow, people])
  const tomorrowName = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${tomorrow}T00:00:00Z`))

  const summary = mine
    ? `مسجّل ${STATUS[mine.location].label}${groups.none.length ? ` · ${groups.none.length} من التيم لسه ماسجلوش` : ' · التيم كله سجّل 🎉'}`
    : `لسه ماسجلتش النهاردة… ${people.length - groups.none.length} من ${people.length} سجّلوا قبلك`

  return (
    <main className="page today">
      <Install />

      <section className="greet">
        <div>
          <h1>{greeting()}، {firstName(me?.full_name) || '…'} <span className="wave">👋</span></h1>
          <p>{summary}</p>
        </div>
        <span className="greet-date">{todayLabel()}</span>
      </section>


      <div className="today-grid">
        <section className="card status-card">
          <div className="card-head">
            <h2><NavIcon name="pulse" /> {mine ? 'حالتك النهاردة' : 'شغال منين النهاردة؟ 🤔'}</h2>
            {mine ? <span className={`chip ${mine.location}`}>{STATUS[mine.location].emoji} {STATUS[mine.location].short}</span> : <span className="chip warn">لسه ماسجلتش</span>}
          </div>

          {mine && (
            <div className={`my-status ${mine.location}`}>
              <div className="ms-art">{(() => { const I = ICONS[mine.location]; return <I {...myLooks} female={female} /> })()}</div>
              <div className="ms-text">
                <b>{STATUS[mine.location].label} {firstId === userId && <span className="crown-chip">🐓 أول واحد صحي!</span>}</b>
                <span>{lineFor(mine, userId, day)}</span>
                {streak.current > 1 && <span className="streak">🔥 {streak.current} أيام ورا بعض{streak.current >= streak.best && streak.best > 2 ? ' · رقم قياسي!' : ''}</span>}
              </div>
              <div className="ms-actions">
                {mine.location !== 'outside' && <button className="btn soft small" onClick={onShuffle}>🎲 حالة تانية</button>}
                <button className="btn ghost small" onClick={() => onChoose(userId, mine.location)}>✏️ غيّر</button>
              </div>
            </div>
          )}
          {!mine && <p className="status-hint">اختار بسرعة قبل ما المدير يسأل 👀</p>}
          {!mine && streak.broken && <p className="streak-note">💔 السلسلة اتكسرت امبارح… ابدأ من جديد النهاردة</p>}
          {!mine && streak.current > 1 && <p className="streak-note">🔥 عندك {streak.current} أيام ورا بعض… ماتكسرهاش!</p>}

          <div className="choices">
            {ORDER.map(k => {
              const Icon = ICONS[k]
              return (
                <button key={k} className={`choice ${k} ${mine?.location === k ? 'on' : ''}`} onClick={() => onChoose(userId, k)}>
                  {mine?.location === k && <span className="check">✓</span>}
                  <Icon {...myLooks} female={female} className="choice-art" />
                  <span className="choice-label">{STATUS[k].label}</span>
                  <span className="choice-tag">{CHOICE_TAG[k]}</span>
                </button>
              )
            })}
          </div>
        </section>

        <aside className="side-col">
          <button className="card quip-card" onClick={() => setQuip(q => randomFrom(QUIPS.filter(x => x !== q)))} title="قول حاجة تانية">
            <img src="/logo.png" alt="" />
            <div><small>كلمة اليوم</small><p>{quip}</p></div>
            <span className="quip-more">🔄</span>
          </button>

          {Object.keys(titles).length > 0 && (
            <section className="card">
              <div className="card-head">
                <h2><NavIcon name="trophy" /> ألقاب الأسبوع</h2>
                <span className="chip">{range.label}</span>
              </div>
              <div className="rows">
                {TITLES.map(t => titles[t.key] && (
                  <div key={t.key} className="row">
                    <span className={`tile-ico ${t.key}`}>{t.emoji}</span>
                    <div><b>{t.name}</b><small>{firstName(titles[t.key].person.full_name)} · {titles[t.key].count} {t.unit}</small></div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="card">
            <div className="card-head">
              <h2><NavIcon name="office" /> مين في المكتب {tomorrowName}؟</h2>
              <span className="chip">{tomorrowOffice.length}</span>
            </div>
            {tomorrowOffice.length ? (
              <div className="tomorrow-list">
                {tomorrowOffice.map(p => (
                  <span key={p.id} className="tomorrow-chip"><DeskIcon {...lookOf(p)} /><b>{firstName(p.full_name)}</b></span>
                ))}
              </div>
            ) : <p className="muted small">لسه محدش قال إنه جاي… التكييف هيبقى لوحده 🥶 حط جدولك من «أسبوعي».</p>}
          </section>
        </aside>
      </div>

      {(pokedBy.length > 0 && !mine) || bdayIds.length > 0 ? (
        <section className="card notices">
          {pokedBy.length > 0 && !mine && (
            <div className="notice">
              <span className="tile-ico red">👉</span>
              <div><b>{pokedBy.join(' و ')} {pokedBy.length > 1 ? 'بينكزوك' : 'بينكزك'}!</b><small>سجّل حضورك يا نايم 😴</small></div>
              <button className="pill-btn" onClick={onDismissPokes}>سيبوني ✋</button>
            </div>
          )}
          {bdayIds.length > 0 && (
            <div className="notice">
              <span className="tile-ico amber">🎂</span>
              {bdayIds.includes(userId)
                ? <div><b>كل سنة وأنت طيب يا {firstName(me?.full_name)}! 🎉</b><small>النهاردة يومك… ولو اشتغلت من السرير محدش هيقولك حاجة</small></div>
                : <div><b>النهاردة عيد ميلاد {bdayIds.map(id => firstName(nameOf(id))).join(' و ')} 🎉</b><small>ماتنساش تقول كل سنة وانت طيب… وتسأل عن التورتة 🍰</small></div>}
            </div>
          )}
        </section>
      ) : null}

      <section className="stat-row">
        {[...ORDER, 'none'].map(k => (
          <button key={k} className={`stat-card ${k} ${filter === k ? 'on' : ''}`} onClick={() => setFilter(filter === k ? 'all' : k)}>
            <span className={`tile-ico ${k}`}>{k === 'none' ? '⏰' : STATUS[k].emoji}</span>
            <div><b>{groups[k].length}</b><small>{STAT_LABEL[k][0]}</small><em>{STAT_LABEL[k][groups[k].length ? 1 : 2]}</em></div>
          </button>
        ))}
      </section>

      <section className="card board">
        <div className="card-head">
          <h2><NavIcon name="users" /> التيم فين النهاردة؟</h2>
          <span className="muted small">دوس على أي شخصية عشان تنكزها 👆{canEditOthers ? ' · ✏️ للتعديل' : ''}</span>
        </div>
        <div className="chips">
          <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>الكل <b>{people.length}</b></button>
          {[...ORDER, 'none'].map(k => groups[k].length > 0 && (
            <button key={k} className={`${k} ${filter === k ? 'on' : ''}`} onClick={() => setFilter(filter === k ? 'all' : k)}>
              {k === 'none' ? '⏰ لسه' : `${STATUS[k].emoji} ${STATUS[k].short}`} <b>{groups[k].length}</b>
            </button>
          ))}
        </div>
        {[...ORDER, 'none'].map(k => (filter === 'all' || filter === k) && (groups[k].length > 0 || filter === k) && (
          <Zone key={k} kind={k} people={groups[k]} day={day} statuses={statuses} reactions={reactions} me={userId}
            comments={comments} firstId={firstId} bdayIds={bdayIds} titleOf={titleOf} myPokes={myPokes}
            onPoke={onPoke} onComment={onComment} onDeleteComment={onDeleteComment}
            canEdit={canEditOthers} onPick={onPick} onReact={onReact} nameOf={nameOf} />
        ))}
      </section>
    </main>
  )
}

const ZONE_TITLE = {
  home: ['🌙', 'في السرير'],
  office: ['☀️', 'على المكتب'],
  outside: ['🧳', 'من برة… ربنا معاهم'],
  leave: ['🏖️', 'في إجازة'],
  none: ['⏰', 'لسه ما سجّلوش… غالبًا نايمين بجد'],
}
const ZONE_EMPTY = {
  home: 'محدش في السرير… لسه 😴', office: 'المكتب فاضي، التكييف شغال لوحده 🥶',
  outside: 'محدش برة، الحمد لله 🙏', leave: 'محدش في إجازة، الكل شغال 💪', none: '',
}

function Zone({ kind, people, ...rest }) {
  const [emoji, title] = ZONE_TITLE[kind]
  return (
    <div className={`zone ${kind}`}>
      <div className="zone-head"><span className="zone-emoji">{emoji}</span><span className="display">{title}</span><span className="count">{people.length}</span></div>
      {people.length === 0 ? (
        <div className="zone-empty">{ZONE_EMPTY[kind]}</div>
      ) : (
        <div className="grid">
          {people.map((p, i) => <Mate key={p.id} p={p} i={i} kind={kind} {...rest} />)}
        </div>
      )}
    </div>
  )
}

function Mate({ p, i, kind, day, statuses, me, reactions, comments, firstId, bdayIds, titleOf, myPokes, onPoke, onComment, onDeleteComment, canEdit, onPick, onReact, nameOf }) {
  const st = statuses[p.id]
  const [open, setOpen] = useState(false)
  const [talk, setTalk] = useState(false)
  const [text, setText] = useState('')
  const [shout, setShout] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const Icon = ICONS[kind]
  const byOther = st?.updated_by && st.updated_by !== p.id ? nameOf(st.updated_by) : null
  const mineReacts = reactions.filter(r => r.target_id === p.id)
  const counts = REACTIONS.map(e => [e, mineReacts.filter(r => r.emoji === e).length]).filter(([, n]) => n)
  const mineR = mineReacts.find(r => r.user_id === me)?.emoji
  const notes = comments.filter(c => c.target_id === p.id)
  const isBday = bdayIds.includes(p.id)
  const titles = titleOf(p.id)

  // Poke the character: it jumps, makes a noise and yells something.
  function poke() {
    clearTimeout(timer.current)
    play(kind)
    setShout({ text: randomFrom(SHOUTS[kind]), key: Date.now() })
    timer.current = setTimeout(() => setShout(null), 1800)
  }

  async function send(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    if (await onComment(p.id, body)) setText('')
  }

  return (
    <div className={`mate ${kind} ${shout ? 'poked' : ''} ${isBday ? 'bday' : ''}`}>
      {canEdit && <button className="mate-edit" onClick={() => onPick(p)} aria-label="تعديل">✏️</button>}
      <div className="mate-flags">
        {firstId === p.id && <span title="أول واحد سجّل النهاردة">🐓</span>}
        {isBday && <span title="عيد ميلاده النهاردة">🎂</span>}
        {titles.map(t => <span key={t.key} title={t.name}>{t.emoji}</span>)}
      </div>
      {shout && <span key={shout.key} className="shout">{shout.text}</span>}
      <button className="mate-art-wrap" onClick={poke} aria-label="نكزة">
        {Icon ? <Icon {...lookOf(p)} className="mate-art" /> : <AlarmIcon className="mate-art alarm" />}
      </button>
      <span className="mate-name">{p.full_name}</span>
      <span className="mate-line">{lineFor(st, p.id, day)}</span>
      {byOther && <span className="mate-by">عدّله {firstName(byOther)}</span>}

      {!st && p.id !== me && (
        <button className="poke-btn" disabled={myPokes.has(p.id)} onClick={() => onPoke(p.id)}>
          {myPokes.has(p.id) ? 'نكزته خلاص ✔' : '👉 انكزه'}
        </button>
      )}

      {st && (
        <div className="reacts">
          {counts.map(([e, n]) => (
            <button key={e} className={`react ${mineR === e ? 'mine' : ''}`} onClick={() => onReact(p.id, e)}>{e} {n}</button>
          ))}
          <button className={`react add ${open ? 'open' : ''}`} onClick={() => setOpen(o => !o)} aria-label="ريأكشن">{open ? '×' : '🙂+'}</button>
          <button className={`react talk ${talk ? 'open' : ''}`} onClick={() => setTalk(o => !o)} aria-label="كومنت">💬{notes.length ? ` ${notes.length}` : ''}</button>
          {open && (
            <div className="react-pop" onMouseLeave={() => setOpen(false)}>
              {REACTIONS.map(e => (
                <button key={e} className={mineR === e ? 'mine' : ''} onClick={() => { onReact(p.id, e); setOpen(false) }}>{e}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {st && talk && (
        <div className="comments">
          {notes.slice(-4).map(c => (
            <div key={c.id} className="comment">
              <b>{firstName(nameOf(c.user_id))}:</b> {c.body}
              {c.user_id === me && <button className="comment-x" onClick={() => onDeleteComment(c.id)} aria-label="مسح">×</button>}
            </div>
          ))}
          <form onSubmit={send} className="comment-form">
            <input value={text} onChange={e => setText(e.target.value)} maxLength={80} placeholder="قول حاجة…" />
            <button disabled={!text.trim()}>➤</button>
          </form>
        </div>
      )}
      {st && !talk && notes.length > 0 && (
        <button className="comment-peek" onClick={() => setTalk(true)}><b>{firstName(nameOf(notes[notes.length - 1].user_id))}:</b> {notes[notes.length - 1].body}</button>
      )}
    </div>
  )
}
