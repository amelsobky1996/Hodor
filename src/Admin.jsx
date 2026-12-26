import { useState } from 'react'
import { supabase, callAdminUsers } from './supabase'

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

// Admin sets anyone's birthday (day + month).
function BirthdayCell({ person, bday, onChanged, flash }) {
  const [open, setOpen] = useState(false)
  const [m, setM] = useState(bday?.month || '')
  const [d, setD] = useState(bday?.dom || '')
  async function save() {
    const { error } = await supabase.from('hodor_birthdays').upsert({ user_id: person.id, month: Number(m), dom: Number(d) })
    if (error) flash('ماتحفظش، جرّب تاني'); else { flash(`اتحفظ عيد ميلاد ${person.full_name} 🎂`); setOpen(false); onChanged() }
  }
  async function clear() {
    const { error } = await supabase.from('hodor_birthdays').delete().eq('user_id', person.id)
    if (error) flash('ماتمسحش، جرّب تاني'); else { setM(''); setD(''); setOpen(false); onChanged() }
  }
  if (!open) return (
    <button className={`btn small ${bday ? 'soft' : 'ghost'}`} onClick={() => { setM(bday?.month || ''); setD(bday?.dom || ''); setOpen(true) }}>
      🎂 {bday ? `${bday.dom} ${MONTHS[bday.month - 1]}` : 'عيد الميلاد'}
    </button>
  )
  return (
    <span className="bday-edit">
      <select value={d} onChange={e => setD(e.target.value)} aria-label="اليوم">
        <option value="">اليوم</option>
        {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
      </select>
      <select value={m} onChange={e => setM(e.target.value)} aria-label="الشهر">
        <option value="">الشهر</option>
        {MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
      </select>
      <button className="btn primary small" disabled={!m || !d} onClick={save}>حفظ</button>
      {bday && <button className="btn ghost small" onClick={clear}>مسح</button>}
      <button className="link" onClick={() => setOpen(false)}>إلغاء</button>
    </span>
  )
}

export default function Admin({ me, people, editors, viewers, birthdays = {}, onChanged, flash }) {
  const [form, setForm] = useState({ full_name: '', username: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')

  async function create(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      await callAdminUsers({ action: 'create', ...form, username: form.username.trim().toLowerCase(), job_title: '', manager_id: null })
      setForm({ full_name: '', username: '', password: '' })
      flash('الموظف اتضاف ✔')
      onChanged()
    } catch (e2) { setErr(e2.message) }
    setBusy(false)
  }

  async function toggle(table, id, on, okMsg) {
    const res = on
      ? await supabase.from(table).insert({ user_id: id })
      : await supabase.from(table).delete().eq('user_id', id)
    flash(res.error ? 'حصلت مشكلة' : on ? okMsg : 'اتشالت الصلاحية')
    onChanged()
  }

  async function resetPassword(p) {
    const pw = prompt(`كلمة سر جديدة لـ ${p.full_name} (8 حروف على الأقل)`)
    if (!pw) return
    try { await callAdminUsers({ action: 'set_password', user_id: p.id, password: pw }); flash('كلمة السر اتغيرت ✔') }
    catch (e) { flash(e.message) }
  }

  const list = people.filter(p => !q || (p.full_name + p.username).toLowerCase().includes(q.toLowerCase()))

  return (
    <main className="page admin">
      <h1>الإدارة ⚙️</h1>

      <form className="glass add-form" onSubmit={create}>
        <h3>➕ إضافة موظف</h3>
        <div className="add-grid">
          <input placeholder="الاسم بالكامل" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
          <input dir="ltr" placeholder="username" autoCapitalize="none" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
          <input dir="ltr" placeholder="password (8+)" type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
          <button className="btn primary" disabled={busy}>{busy ? '…' : 'إضافة'}</button>
        </div>
        {err && <p className="err">{err}</p>}
        <p className="muted small">الحساب ده هو نفس حساب Digital Tasks Tracker.</p>
      </form>

      <div className="glass people-card">
        <div className="people-head">
          <h3>👥 الموظفين والصلاحيات</h3>
          <input className="search" placeholder="🔍 بحث…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <ul className="people">
          {list.map(p => (
            <li key={p.id}>
              <div className="who">
                <span className="avatar">{(p.full_name || '?').trim()[0]}</span>
                <div>
                  <b>{p.full_name}</b>
                  <small dir="ltr">@{p.username}</small>
                </div>
                {p.is_admin && <span className="tag">أدمن</span>}
              </div>
              <div className="row-actions">
                {!p.is_admin && (
                  <>
                    <label className="toggle">
                      <input type="checkbox" checked={editors.includes(p.id)} onChange={e => toggle('hodor_editors', p.id, e.target.checked, 'بقى يقدر يعدّل للتيم')} />
                      <span>يعدّل للتيم</span>
                    </label>
                    <label className="toggle">
                      <input type="checkbox" checked={viewers.includes(p.id)} onChange={e => toggle('hodor_report_viewers', p.id, e.target.checked, 'بقى يشوف التقرير الأسبوعي')} />
                      <span>يشوف التقرير</span>
                    </label>
                  </>
                )}
                <BirthdayCell key={`${p.id}-${birthdays[p.id]?.month}-${birthdays[p.id]?.dom}`} person={p} bday={birthdays[p.id]} onChanged={onChanged} flash={flash} />
                {p.id !== me.id && <button className="btn soft small" onClick={() => resetPassword(p)}>🔑 كلمة السر</button>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
