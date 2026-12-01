import { useState } from 'react'
import { supabase, callAdminUsers } from './supabase'

export default function Admin({ me, people, editors, onClose, onChanged, flash }) {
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

  async function toggleEditor(id, on) {
    const res = on
      ? await supabase.from('hodor_editors').insert({ user_id: id })
      : await supabase.from('hodor_editors').delete().eq('user_id', id)
    if (res.error) flash('حصلت مشكلة'); else flash(on ? 'بقى يقدر يعدّل للتيم' : 'اتشالت الصلاحية')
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
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet admin" onClick={e => e.stopPropagation()}>
        <div className="admin-head">
          <h4>الإدارة</h4>
          <button className="btn ghost dark" onClick={onClose}>✕</button>
        </div>

        <form className="add-form" onSubmit={create}>
          <h5>إضافة موظف</h5>
          <input placeholder="الاسم بالكامل" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
          <input dir="ltr" placeholder="username" autoCapitalize="none" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
          <input dir="ltr" placeholder="password (8+)" type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
          {err && <p className="err">{err}</p>}
          <button className="btn primary" disabled={busy}>{busy ? '…' : 'إضافة'}</button>
          <p className="hint dark">الحساب ده هو نفس حساب Digital Tasks Tracker.</p>
        </form>

        <h5>الموظفين وصلاحية التعديل</h5>
        <input className="search" placeholder="بحث…" value={q} onChange={e => setQ(e.target.value)} />
        <ul className="people">
          {list.map(p => {
            const isEd = editors.includes(p.id)
            return (
              <li key={p.id}>
                <div>
                  <b>{p.full_name}</b> <small dir="ltr">@{p.username}</small>
                  {p.is_admin && <span className="tag">أدمن</span>}
                </div>
                <div className="row-actions">
                  {!p.is_admin && (
                    <label className="switch">
                      <input type="checkbox" checked={isEd} onChange={e => toggleEditor(p.id, e.target.checked)} />
                      <span>يعدّل للتيم</span>
                    </label>
                  )}
                  {p.id !== me.id && <button className="btn small" onClick={() => resetPassword(p)}>كلمة السر</button>}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
