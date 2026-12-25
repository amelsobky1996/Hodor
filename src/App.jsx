import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, EMAIL_DOMAIN, cairoToday } from './supabase'
import { SleepIcon, DeskIcon, LeaveIcon, OutsideIcon, AlarmIcon, looksFor } from './icons'
import { MOODS, STATUS, randomFrom, stableLine, quipOfDay, QUIPS } from './moods'
import Admin from './Admin'
import Brand from './Brand'
import Install from './Install'
import Report from './Report'
import MyWeek from './MyWeek'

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

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <>
      <Aurora />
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

  const load = useCallback(async () => {
    const [p, s, r, e, v] = await Promise.all([
      supabase.from('profiles').select('id,username,full_name,job_title,gender,is_admin,active').eq('active', true).order('full_name'),
      supabase.from('hodor_status').select('user_id,location,note,updated_by,updated_at').eq('day', day),
      supabase.from('hodor_reactions').select('target_id,user_id,emoji').eq('day', day),
      supabase.from('hodor_editors').select('user_id'),
      supabase.from('hodor_report_viewers').select('user_id'),
    ])
    if (p.data) { setPeople(p.data); setMe(p.data.find(x => x.id === userId) || null) }
    if (s.data) setStatuses(Object.fromEntries(s.data.map(x => [x.user_id, x])))
    if (r.data) setReactions(r.data)
    if (e.data) setEditors(e.data.map(x => x.user_id))
    if (v.data) setViewers(v.data.map(x => x.user_id))
  }, [day, userId])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const ch = supabase.channel('hodor-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hodor_status' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hodor_reactions' }, () => load())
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
      setBurst({ emoji: STATUS[location].emoji, key: Date.now() })
      flash(location === 'outside' ? `ربنا معاك في ${note} 🧳` : `${STATUS[location].emoji} ${note}`)
    } else flash('اتعدل ✔')
  }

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
    { id: 'today', label: 'النهاردة', icon: '☀️' },
    { id: 'mine', label: 'أسبوعي', icon: '🗓️' },
    canReport && { id: 'report', label: 'تقرير التيم', icon: '📊' },
    isAdmin && { id: 'admin', label: 'الإدارة', icon: '⚙️' },
  ].filter(Boolean)

  return (
    <div className="app has-tabs">
      <header className="topbar">
        <div className="top-brand">
          <img src="/logo.png" alt="" className="logo-poke" onClick={e => { e.currentTarget.classList.remove('poked'); void e.currentTarget.offsetWidth; e.currentTarget.classList.add('poked'); flash(randomFrom(['هجيبك هجيبك 🫵', 'إنت بتدوس عليّا ليه؟ 😳', 'سجّل حضورك الأول 😤', 'بطّل لعب واشتغل 😂'])) }} />
          <span>ibnsina <b>attend</b></span>
        </div>
        <nav className="tabs desktop">
          {tabs.map(t => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.icon} {t.label}</button>
          ))}
        </nav>
        <div className="me-chip">
          <span className="avatar sm">{(me?.full_name || '?').trim()[0]}</span>
          <button className="link" onClick={() => supabase.auth.signOut()}>خروج</button>
        </div>
      </header>

      {tab === 'today' && (
        <Today me={me} userId={userId} people={people} statuses={statuses} reactions={reactions} day={day}
          canEditOthers={canEditOthers} onChoose={choose} onPick={setEditing} onReact={react}
          onShuffle={() => { const st = statuses[userId]; if (st && st.location !== 'outside') save(userId, st.location, randomFrom(MOODS[st.location].filter(m => m !== st.note))) }} />
      )}
      {tab === 'mine' && <MyWeek userId={userId} look={lookOf(me || { id: userId })} />}
      {tab === 'report' && canReport && <Report people={people} />}
      {tab === 'admin' && isAdmin && (
        <Admin me={me} people={people} editors={editors} viewers={viewers} onChanged={load} flash={flash} />
      )}

      <nav className="tabs mobile">
        {tabs.map(t => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span className="ti">{t.icon}</span><span>{t.label}</span>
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

function Today({ me, userId, people, statuses, reactions, day, canEditOthers, onChoose, onPick, onShuffle, onReact }) {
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

  return (
    <main className="page">
      <Install />

      <section className="hero">
        <div className="hero-text">
          <span className="date-chip">📅 {todayLabel()}</span>
          <h1 className="display">{greeting()} يا <span className="grad">{firstName(me?.full_name) || '…'}</span></h1>
          <p className="hero-q">شغال منين النهاردة؟ <span className="wiggle">🤔</span></p>
        </div>
        <button className="bubble" onClick={() => setQuip(q => randomFrom(QUIPS.filter(x => x !== q)))} title="قول حاجة تانية">
          <img src="/logo.png" alt="" />
          <p>{quip}</p>
          <span className="bubble-more">🔄</span>
        </button>
      </section>

      {mine && (
        <section className={`my-status ${mine.location}`}>
          <div className="ms-art">{(() => { const I = ICONS[mine.location]; return <I {...myLooks} female={female} /> })()}</div>
          <div className="ms-text">
            <small>حالتك النهاردة</small>
            <b className="display">{STATUS[mine.location].emoji} {STATUS[mine.location].label}</b>
            <span>{lineFor(mine, userId, day)}</span>
          </div>
          <div className="ms-actions">
            {mine.location !== 'outside' && <button className="btn soft small" onClick={onShuffle}>🎲 حالة تانية</button>}
            <button className="btn ghost small" onClick={() => onChoose(userId, mine.location)}>✏️ غيّر</button>
          </div>
        </section>
      )}

      <section className="choices">
        {ORDER.map((k, i) => {
          const Icon = ICONS[k]
          return (
            <button key={k} className={`choice ${k} ${mine?.location === k ? 'on' : ''}`} style={{ '--tilt': `${[-1.6, 1.2, -1, 1.5][i]}deg` }} onClick={() => onChoose(userId, k)}>
              {mine?.location === k && <span className="stamp">ده أنا ✓</span>}
              <Icon {...myLooks} female={female} className="choice-art" />
              <span className="choice-label display">{STATUS[k].label}</span>
            </button>
          )
        })}
      </section>
      <p className="muted small center hint">{mine ? 'دوس على أي كارت تاني لو غيرت رأيك' : 'اختار كارت… وبعدين اختار مودك 😉'}</p>

      {ticker.length > 0 && (
        <div className="ticker" aria-label="حالات التيم">
          <div className="ticker-track">
            {[...ticker, ...ticker].map((p, i) => (
              <span key={p.id + i}>{STATUS[statuses[p.id].location].emoji} <b>{firstName(p.full_name)}</b> {lineFor(statuses[p.id], p.id, day)}</span>
            ))}
          </div>
        </div>
      )}

      <section className="board">
        <div className="board-head">
          <h2 className="display">التيم فين النهاردة؟</h2>
          {canEditOthers && <span className="muted small">دوس على أي حد عشان تعدّل مكانه ✏️</span>}
        </div>

        <div className="stat-tiles">
          <button className={`tile all ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>
            <b className="display">{people.length}</b><span>الكل 👥</span>
          </button>
          {[...ORDER, 'none'].map(k => (
            <button key={k} className={`tile ${k} ${filter === k ? 'on' : ''}`} onClick={() => setFilter(filter === k ? 'all' : k)}>
              <b className="display">{groups[k].length}</b>
              <span>{k === 'none' ? '⏰ لسه' : `${STATUS[k].emoji} ${STATUS[k].short}`}</span>
            </button>
          ))}
        </div>

        {[...ORDER, 'none'].map(k => (filter === 'all' || filter === k) && (groups[k].length > 0 || filter === k) && (
          <Zone key={k} kind={k} people={groups[k]} day={day} statuses={statuses} reactions={reactions} me={userId} canEdit={canEditOthers} onPick={onPick} onReact={onReact} nameOf={nameOf} />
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

function Zone({ kind, people, day, statuses, reactions, me, canEdit, onPick, onReact, nameOf }) {
  const [emoji, title] = ZONE_TITLE[kind]
  return (
    <div className={`zone ${kind}`}>
      <div className="zone-head"><span className="zone-emoji">{emoji}</span><span className="display">{title}</span><span className="count">{people.length}</span></div>
      {people.length === 0 ? (
        <div className="zone-empty">{ZONE_EMPTY[kind]}</div>
      ) : (
        <div className="grid">
          {people.map((p, i) => (
            <Mate key={p.id} p={p} i={i} kind={kind} st={statuses[p.id]} day={day} me={me}
              reactions={reactions.filter(r => r.target_id === p.id)} canEdit={canEdit} onPick={onPick} onReact={onReact} nameOf={nameOf} />
          ))}
        </div>
      )}
    </div>
  )
}

function Mate({ p, i, kind, st, day, me, reactions, canEdit, onPick, onReact, nameOf }) {
  const [open, setOpen] = useState(false)
  const [shout, setShout] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const Icon = ICONS[kind]
  const byOther = st?.updated_by && st.updated_by !== p.id ? nameOf(st.updated_by) : null
  const counts = REACTIONS.map(e => [e, reactions.filter(r => r.emoji === e).length]).filter(([, n]) => n)
  const mineR = reactions.find(r => r.user_id === me)?.emoji

  // Poke the character: it jumps and yells something.
  function poke() {
    clearTimeout(timer.current)
    setShout({ text: randomFrom(SHOUTS[kind]), key: Date.now() })
    timer.current = setTimeout(() => setShout(null), 1800)
  }

  return (
    <div className={`mate ${shout ? 'poked' : ''}`} style={{ '--tilt': `${((i * 37) % 5) - 2}deg` }}>
      <span className="tape" />
      {canEdit && <button className="mate-edit" onClick={() => onPick(p)} aria-label="تعديل">✏️</button>}
      {shout && <span key={shout.key} className="shout">{shout.text}</span>}
      <button className="mate-art-wrap" onClick={poke} aria-label="نكزة">
        {Icon ? <Icon {...lookOf(p)} className="mate-art" /> : <AlarmIcon className="mate-art alarm" />}
      </button>
      <span className="mate-name">{p.full_name}</span>
      <span className="mate-line">{lineFor(st, p.id, day)}</span>
      {byOther && <span className="mate-by">عدّله {firstName(byOther)}</span>}
      {st && (
        <div className="reacts">
          {counts.map(([e, n]) => (
            <button key={e} className={`react ${mineR === e ? 'mine' : ''}`} onClick={() => onReact(p.id, e)}>{e} {n}</button>
          ))}
          <button className={`react add ${open ? 'open' : ''}`} onClick={() => setOpen(o => !o)} aria-label="ريأكشن">{open ? '×' : '🙂+'}</button>
          {open && (
            <div className="react-pop" onMouseLeave={() => setOpen(false)}>
              {REACTIONS.map(e => (
                <button key={e} className={mineR === e ? 'mine' : ''} onClick={() => { onReact(p.id, e); setOpen(false) }}>{e}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
