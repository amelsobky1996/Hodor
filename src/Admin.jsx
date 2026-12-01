import { useState } from 'react'
import { supabase, callAdminUsers } from './supabase'

export default function Admin({ me, people, editors, viewers, onChanged, flash }) {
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
                {p.id !== me.id && <button className="btn soft small" onClick={() => resetPassword(p)}>🔑 كلمة السر</button>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
